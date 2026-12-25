import "server-only";
import { createHmac, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { check } from "./gestao";
import { directory, load, localMode } from "./gestao-store";

const derive = promisify(scrypt);
const hash = async (password: string, id: string) =>
  (await derive(password, id, 64)) as Buffer;
function path(id: string) {
  check(localMode() && /^[a-f0-9-]{36}$/.test(id), "Conta local inválida.");
  return join(directory(), id + ".hash");
}
export async function createLocalPassword(id: string, password: string) {
  check(
    password?.length >= 12 && password.length <= 128,
    "Use de 12 a 128 caracteres.",
  );
  const file = path(id);
  await mkdir(directory(), { recursive: true });
  await writeFile(file, await hash(password, id), { flag: "wx", mode: 0o600 });
}
function sign(data: string) {
  return createHmac("sha256", process.env.CASTRO_LOCAL_KEY!)
    .update(data)
    .digest("hex");
}
export function localSession(token: string) {
  const [id, expires, signature] = token.split(".");
  if (
    !localMode() ||
    !/^[a-f0-9-]{36}$/.test(id) ||
    !(Number(expires) > Date.now())
  )
    return null;
  return sign(id + "." + expires) === signature ? id : null;
}
export async function localLogin(email: string, password: string) {
  if (!localMode() || password.length > 128) return null;
  const id = (await load()).rows.find(
    (r) =>
      r.type === "Usuário" &&
      r.status === "Ativo" &&
      r.email === email.trim().toLowerCase(),
  )?.uid;
  if (!id) return null;
  const saved = await readFile(path(id)).catch(() => null);
  if (
    !saved ||
    saved.length !== 64 ||
    !timingSafeEqual(saved, await hash(password, id))
  )
    return null;
  const data = id + "." + (Date.now() + 8 * 3600000);
  return data + "." + sign(data);
}
