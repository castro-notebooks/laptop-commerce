import "server-only";
import {
  readFile,
  writeFile,
  mkdir,
  rename,
  open,
  unlink,
} from "node:fs/promises";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { availability, check, type State } from "./gestao";
export function localMode() {
  return (
    process.env.NODE_ENV === "development" &&
    !!process.env.CASTRO_LOCAL_KEY &&
    !process.env.SUPABASE_URL
  );
}
export function enabled() {
  return localMode() || process.env.CASTRO_GESTAO === "true";
}
export const localOwner = "11111111-1111-4111-8111-111111111111";
export const ownerId = () =>
  localMode() ? localOwner : (process.env.CATALOG_ADMIN_USER_ID ?? "");
// Local development files must stay outside production bundles.
export const directory = () =>
  resolve(/* turbopackIgnore: true */ process.env.CASTRO_LOCAL_DIR || ".castro-local");
export function backend() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVER_KEY!,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}
export async function load(): Promise<State> {
  if (localMode()) {
    try {
      return JSON.parse(
        await readFile(resolve(directory(), "state.json"), "utf8"),
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT")
        return { version: 0, rows: [], history: [] };
      throw error;
    }
  }
  const client = backend();
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await client.rpc("gestao_cabecalho");
    if (error) throw new Error("Não foi possível consultar a gestão. Verifique a migração.");
    const { version, history } = data as Pick<State, "version" | "history">;
    const rows: State["rows"] = [];
    let after: string | undefined;
    for (;;) {
      const { data: page, error } = await client.rpc("gestao_registros_pagina", {
        esperada: version, ...(after ? { depois: after } : {}),
      });
      if (error) throw new Error("Não foi possível consultar os registros da gestão.");
      if (page === null) break;
      const batch = page as State["rows"];
      rows.push(...batch);
      if (batch.length < 200) return { version, history, rows };
      after = batch.at(-1)!.id;
    }
  }
  throw new Error("Os registros mudaram durante a consulta. Tente novamente.");
}
export async function stockAvailability(): Promise<Record<string, boolean>> {
  if (!enabled()) return {};
  if (localMode()) return availability((await load()).rows);
  const { data, error } = await backend().rpc("gestao_saldos");
  if (error)
    throw new Error("Não foi possível verificar os saldos de estoque.");
  return data;
}
export async function save(next: State) {
  const conflict =
    "Os dados mudaram em outra sessão. Atualize antes de confirmar novamente.";
  if (localMode()) {
    const root = directory();
    await mkdir(root, { recursive: true });
    const lock = resolve(root, "write.lock");
    const handle = await open(lock, "wx");
    try {
      const current = await load();
      if (current.history.some((h) => h.id === next.history[0].id)) return;
      check(current.version === next.version - 1, conflict);
      const tmp = resolve(root, "state.tmp");
      await writeFile(tmp, JSON.stringify(next));
      await rename(tmp, resolve(root, "state.json"));
    } finally {
      await handle.close();
      await unlink(lock);
    }
    return;
  }
  const { data, error } = await backend().rpc("gestao_salvar", {
    esperada: next.version - 1,
    evento: next.history[0],
  });
  if (error) throw new Error("Falha ao gravar.");
  check(data === "ok", conflict);
}
