import { spawn } from "node:child_process";
import { copyFile, mkdir, mkdtemp, open, readFile, readdir, realpath, rename, rm, stat, unlink, writeFile } from "node:fs/promises";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { createClient } from "@supabase/supabase-js";

const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
const period = (day) => day.slice(0, 7) + (Number(day.slice(8)) < 15 ? "/1" : "/2");
const local = process.argv.slice(2).includes("--local");
if (process.argv.slice(2).some(arg => arg !== "--local")) throw new Error("Uso: node scripts/gestao-backup.mjs [--local]");
const destination = process.env.CASTRO_BACKUP_DIR;
if (!destination || !isAbsolute(destination)) throw new Error("Informe um caminho absoluto em CASTRO_BACKUP_DIR.");
const rootPath = resolve(destination, local ? "castro-local" : "castro-supabase");
const source = resolve(process.env.CASTRO_LOCAL_DIR || ".castro-local");
const inside = (parent, child) => {
  const subpath = relative(parent, child);
  return !isAbsolute(subpath) && subpath !== ".." && !subpath.startsWith(".." + sep);
};
function assertExternal(path, excluded) {
  if (excluded.some(dir => inside(dir, path))) throw new Error("Configure um destino fora do projeto e da pasta de dados.");
}
assertExternal(rootPath, [process.cwd(), source]);
await mkdir(rootPath, { recursive: true, mode: 0o700 });
const root = await realpath(rootPath);
assertExternal(root, [await realpath(process.cwd()), await realpath(source).catch(() => source)]);
async function removeBackupFolder(folder) {
  const verified = await realpath(folder).catch(error => {
    if (error.code === "ENOENT") return;
    throw error;
  });
  if (!verified) return;
  if (verified !== folder || verified === root || !inside(root, verified)) {
    throw new Error("O caminho da cópia não pertence ao destino autorizado.");
  }
  await rm(verified, { recursive: true });
}

function dump(file) {
  return new Promise((accept, reject) => {
    const process = spawn("pg_dump", ["--format=custom", "--no-owner", "--no-acl", "--no-password", "--file", file], {
      stdio: ["ignore", "ignore", "inherit"], windowsHide: true,
    });
    process.once("error", reject);
    process.once("close", code => code === 0 ? accept() : reject(new Error(`pg_dump falhou (${code}).`)));
  });
}

async function backupBucket(client, bucket, output, prefix = "") {
  let files = 0;
  const storage = client.storage.from(bucket);
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await storage.list(prefix, { offset, limit: 100, sortBy: { column: "name", order: "asc" } });
    if (error) throw error;
    for (const { id, name } of data) {
      if (!/^[a-z0-9][a-z0-9._-]*$/i.test(name) || name.endsWith(".")) {
        throw new Error("Nome de objeto incompatível com o backup.");
      }
      const key = prefix ? `${prefix}/${name}` : name;
      if (!id) {
        files += await backupBucket(client, bucket, output, key);
      } else {
        await mkdir(join(output, prefix), { recursive: true, mode: 0o700 });
        const { data: blob, error: failure } = await storage.download(key);
        if (failure) throw failure;
        await writeFile(join(output, key), Buffer.from(await blob.arrayBuffer()), { mode: 0o600, flag: "wx" });
        files++;
      }
    }
    if (data.length < 100) return files;
  }
}

async function backupLocal(staging) {
  const state = JSON.parse(await readFile(join(source, "state.json"), "utf8"));
  await writeFile(join(staging, "state.json"), JSON.stringify(state), { mode: 0o600 });
  for (const name of ["catalog.json"]) {
    await copyFile(join(source, name), join(staging, name)).catch(error => {
      if (error.code !== "ENOENT") throw error;
    });
  }
  for (const row of state.rows) {
    if (row.type !== "Usuário" || !/^[a-f0-9-]{36}$/.test(row.uid ?? "")) continue;
    const name = row.uid + ".hash";
    await copyFile(join(source, name), join(staging, name)).catch(error => {
      if (error.code !== "ENOENT") throw error;
    });
  }
  const attachments = new Set(state.rows.map(row => row.file).filter(Boolean));
  for (const name of attachments) {
    if (!/^[a-f0-9-]{36}\.(jpg|png|webp|pdf)$/.test(name)) throw new Error("Nome de anexo inválido.");
    await copyFile(join(source, name), join(staging, name));
  }
  return { attachments: attachments.size };
}

async function completeBackups() {
  const dates = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^\d{4}-\d{2}-\d{2}$/.test(entry.name) || entry.name > date) continue;
    const manifest = await readFile(join(root, entry.name, "manifest.json"), "utf8").then(JSON.parse).catch(() => null);
    if (manifest?.format === 1 && manifest.date === entry.name) dates.push(entry.name);
  }
  return dates.sort().reverse();
}

async function createBackup() {
  const staging = await mkdtemp(join(root, ".incompleto-"));
  try {
    let counts;
    if (local) {
      counts = await backupLocal(staging);
    } else {
      const { SUPABASE_URL, SUPABASE_SERVER_KEY, PGHOST, PGUSER, PGDATABASE } = process.env;
      if (!SUPABASE_URL || !SUPABASE_SERVER_KEY || !PGHOST || !PGUSER || !PGDATABASE) {
        throw new Error("Configure o acesso ao Supabase Storage e ao PostgreSQL (PGHOST, PGUSER e PGDATABASE).");
      }
      const db = join(staging, "banco.dump");
      await dump(db);
      if (!(await stat(db)).size) throw new Error("O dump do banco está vazio.");
      const client = createClient(SUPABASE_URL, SUPABASE_SERVER_KEY, { auth: { persistSession: false } });
      counts = {};
      for (const bucket of ["gestao", "catalog-photos"]) {
        counts[bucket] = await backupBucket(client, bucket, join(staging, "storage", bucket));
      }
    }
    await writeFile(join(staging, "manifest.json"), JSON.stringify({ format: 1, date, counts }), { mode: 0o600 });
    await rename(staging, join(root, date));
  } finally {
    await removeBackupFolder(staging);
  }
}

const lockPath = join(root, ".backup.lock");
const lock = await open(lockPath, "wx", 0o600);
try {
  let [latest, ...older] = await completeBackups();
  if (!latest || period(latest) !== period(date)) {
    await createBackup();
    if (latest) older.unshift(latest);
    latest = date;
  }

  for (const previous of older) {
    await removeBackupFolder(join(root, previous));
  }
  console.log(`Backup de ${latest} completo. Mantida apenas a cópia mais recente.`);
} finally {
  await lock.close();
  await unlink(lockPath);
}
