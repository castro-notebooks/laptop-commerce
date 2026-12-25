"use server";
import { cookies } from "next/headers";
import { createLocalPassword } from "@/lib/gestao-local-auth";
import { revalidatePath, updateTag } from "next/cache";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import {
  actorFor,
  visible,
  operate,
  BusinessError,
  check,
  type Audit,
  type Fields,
} from "@/lib/gestao";
import {
  authenticatedId,
  adminCookie,
  publicCatalogTag,
  readCatalog,
  supabaseRequest,
} from "@/lib/catalog-server";
import { getProductSlug } from "@/data/products";
import { catalogUnit } from "@/lib/gestao-import";
import { receiptDocx } from "@/lib/recibo";
import { allowedPushEndpoint } from "@/lib/gestao-push-endpoint";
import {
  load,
  save,
  enabled,
  localMode,
  backend,
  directory,
  ownerId,
} from "@/lib/gestao-store";

async function session() {
  const id = await authenticatedId();
  check(enabled() && id, "Sessão expirada. Entre novamente.");
  const state = await load(),
    actor = actorFor(state.rows, id, ownerId());
  check(actor, "Acesso desativado.");
  return { actor, state };
}

export async function savePushSubscription(endpoint: string, keys?: { p256dh?: string; auth?: string }) {
  const id = await authenticatedId();
  if (!enabled() || localMode() || !id || id !== ownerId() || !allowedPushEndpoint(endpoint)) {
    return false;
  }
  const subscriptions = backend().from("gestao_push");
  if (!keys) {
    const { error } = await subscriptions.delete().eq("owner_id", id).eq("endpoint", endpoint);
    return !error;
  }
  const { p256dh, auth } = keys;
  if (typeof p256dh !== "string" || typeof auth !== "string" ||
    !/^[\w-]{87}$/.test(p256dh) || !/^[\w-]{22}$/.test(auth)) return false;
  const { error } = await subscriptions.upsert({
    endpoint, owner_id: id, subscription: { endpoint, keys: { p256dh, auth } },
  }, { onConflict: "endpoint" });
  return !error;
}

export async function olderAuditEvents(before: number) {
  const uid = await authenticatedId();
  if (!enabled() || !uid || uid !== ownerId()) {
    return { error: "Acesso restrito ao proprietário." } as const;
  }
  if (!Number.isSafeInteger(before) || before <= 1) {
    return { error: "Posição inválida no histórico." } as const;
  }
  try {
    if (localMode()) {
      const state = await load();
      const start = Math.max(0, state.version - before + 1);
      const events = state.history.slice(start, start + 50);
      return { events, before: Math.max(1, state.version - start - events.length + 1) };
    }
    const { data, error } = await backend().rpc("gestao_auditoria_anterior", { antes: before });
    if (error) throw error;
    const records = data as { versao: number; evento: Audit }[];
    return { events: records.map(({ evento }) => evento), before: records.at(-1)?.versao ?? 1 };
  } catch {
    return { error: "Não foi possível carregar os eventos anteriores. Tente novamente." } as const;
  }
}
const mime: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};
export async function transact(
  action: string,
  version: number,
  request: string,
  form: FormData,
) {
  try {
    const { actor, state } = await session();
    check(
      typeof request === "string" && /^[a-f0-9-]{36}$/.test(request),
      "Identificador inválido.",
    );
    if (state.history.some((h) => h.id === request && h.actor === actor.id))
      return { ok: true };
    check(
      state.version === version,
      "Há atualizações em outra sessão. Recarregue a página e confira os dados.",
    );
    const f: Fields = Object.create(null);
    for (const [key, value] of form.entries())
      if (
        typeof value === "string" &&
        key !== "file" &&
        key !== "localPassword"
      )
        f[key] = value;
    if (f.sku) {
      const { products, hiddenProducts } = await readCatalog();
      check(
        [...products, ...hiddenProducts].some(
          (p) => getProductSlug(p) === f.sku,
        ),
        "Anúncio inexistente.",
      );
    }
    const file = form.get("file");
    if (file instanceof File && file.size) {
      check(
        file.size <= 900000 && Object.hasOwn(mime, file.type),
        "Use uma foto ou PDF de até 900 KB.",
      );
      f.file = crypto.randomUUID() + "." + mime[file.type];
    }
    if (action === "usuario" && !f.id) {
      check(actor.role === "Proprietário", "Acesso restrito ao proprietário.");
      if (f.uid) {
        check(!localMode(), "Use um e-mail de teste.");
        check(/^[a-f0-9-]{36}$/.test(f.uid), "UUID inválido.");
        const result = await backend().auth.admin.getUserById(f.uid);
        check(result.data.user?.email, "Conta não encontrada.");
        f.email = result.data.user.email;
      } else {
        const email = f.email?.trim().toLowerCase();
        check(
          email &&
            email.length <= 254 &&
            /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) &&
            email !== "admin@castro.local",
          "Informe um e-mail válido.",
        );
        check(
          !state.rows.some((r) => r.type === "Usuário" && r.email === email),
          "Este e-mail já faz parte da equipe.",
        );
        f.email = email;
        f.uid = crypto.randomUUID();
        // Validate permissions before creating credentials or sending an invitation.
        operate(state, actor, action, f, request);
        if (localMode()) {
          await createLocalPassword(
            f.uid,
            String(form.get("localPassword") ?? ""),
          );
        } else {
          const result = await backend().auth.admin.inviteUserByEmail(email);
          check(
            !result.error && result.data.user,
            "Falha no convite. Se a conta já existe, vincule pelo UUID.",
          );
          f.uid = result.data.user.id;
        }
      }
    }
    if (action === "importar") {
      check(actor.role === "Proprietário", "Acesso restrito ao proprietário.");
      const selected = new Set(form.getAll("listing"));
      const catalog = (await readCatalog()).products.filter(
        (p) =>
          p.metaListing?.availability !== "out of stock" &&
          selected.has(getProductSlug(p)),
      );
      check(
        catalog.length && selected.size === catalog.length,
        "Selecione anúncios disponíveis e atualize o catálogo.",
      );
      await save(
        operate(
          state,
          actor,
          action,
          {},
          request,
          new Date(),
          catalog.map(catalogUnit),
        ),
      );
      updateTag(publicCatalogTag);
      revalidatePath("/", "layout");
      return { ok: true };
    }
    const next = operate(state, actor, action, f, request);
    if (file instanceof File && f.file) {
      if (localMode()) {
        await mkdir(directory(), { recursive: true });
        await writeFile(
          resolve(directory(), f.file),
          new Uint8Array(await file.arrayBuffer()),
        );
      } else {
        const { error } = await backend()
          .storage.from("gestao")
          .upload(f.file, file, { contentType: file.type });
        check(!error, "O anexo não foi armazenado.");
      }
    }
    await save(next);
    updateTag(publicCatalogTag);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      message:
        e instanceof BusinessError
          ? e.message
          : "Não foi possível confirmar. Atualize e confira o histórico antes de tentar novamente.",
    };
  }
}
export async function saleReceipt(
  id: string,
  checks: string[],
  document: string,
) {
  const { state, actor } = await session();
  const rows = visible(state, actor).rows;
  const sale = rows.find(
    (r) => r.type === "Venda" && r.id === id && r.status === "Concluída",
  );
  check(sale, "Venda indisponível.");
  check(
    Array.isArray(checks) &&
      checks.length === 8 &&
      checks.every((value) => ["", "sim", "nao"].includes(value)),
    "Confira os testes.",
  );
  check(
    typeof document === "string" && document.length <= 40,
    "Confira o documento.",
  );
  return receiptDocx(sale, rows, checks, document.trim());
}
export async function attachment(id: string) {
  const { state, actor } = await session();
  const row = visible(state, actor).rows.find((r) => r.id === id);
  if (!row?.file || !/^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/.test(row.file))
    return null;
  if (localMode()) {
    const ext = row.file.split(".").pop();
    return (
      "data:" +
      Object.keys(mime).find((k) => mime[k] === ext) +
      ";base64," +
      (await readFile(resolve(directory(), row.file))).toString("base64")
    );
  }
  return (
    (
      await backend()
        .storage.from("gestao")
        .createSignedUrl(row.file, 60, { download: true })
    ).data?.signedUrl ?? null
  );
}
export async function recovery(
  email: string,
  code: string,
  password: string,
  invite = false,
) {
  if (
    !enabled() ||
    localMode() ||
    typeof email !== "string" ||
    email.length > 254
  )
    return "Recuperação indisponível.";
  const post = (path: string, data: object, token?: string) =>
    supabaseRequest("/auth/v1/" + path, process.env.SUPABASE_PUBLISHABLE_KEY!, {
      method: token ? "PUT" : "POST",
      headers: token ? { Authorization: "Bearer " + token } : {},
      body: JSON.stringify(data),
    });
  if (invite && !code) return "Informe o código do convite.";
  if (!code) {
    await post("recover", { email });
    return "Se houver uma conta, confira o código no e-mail.";
  }
  if (
    typeof password !== "string" ||
    password.length < 12 ||
    password.length > 128
  )
    return "Use de 12 a 128 caracteres.";
  const verified = await post("verify", {
    email,
    token: code,
    type: invite ? "invite" : "recovery",
  });
  if (!verified.ok) return "Código inválido ou expirado.";
  const token = (await verified.json()).access_token;
  return token && (await post("user", { password }, token)).ok
    ? "Senha atualizada. Entre novamente."
    : "Não foi possível atualizar a senha.";
}
export async function factor(id?: string, code?: string) {
  const { actor } = await session();
  check(actor.role === "Proprietário" && !localMode(), "Indisponível.");
  const jar = await cookies(),
    token = jar.get(adminCookie)!.value;
  const post = (path: string, data: object) =>
    supabaseRequest(
      "/auth/v1/factors" + path,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body: JSON.stringify(data),
      },
    );
  if (!id) {
    const res = await post("", {
      factor_type: "totp",
      friendly_name: "Castro " + Date.now(),
    });
    if (!res.ok) return null;
    const result = await res.json();
    return { id: String(result.id), secret: String(result.totp.secret) };
  }
  check(
    /^[0-9a-f-]{36}$/.test(id) && code && /^\d{6}$/.test(code),
    "Código inválido.",
  );
  const c = await post("/" + id + "/challenge", {});
  if (!c.ok) return null;
  const verified = await post("/" + id + "/verify", {
    challenge_id: (await c.json()).id,
    code,
  });
  if (!verified.ok) return null;
  const result = await verified.json();
  jar.set(adminCookie, result.access_token, {
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: result.expires_in,
  });
  return { id: "", secret: "" };
}
