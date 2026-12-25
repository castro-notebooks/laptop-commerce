import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
const key = randomBytes(16).toString("hex");
console.log(
  "Castro Gestão local — entre com admin@castro.local e a senha temporária",
  key,
);
console.log(
  "O modo local só funciona sem credenciais Supabase. Use apenas dados de teste.",
);
const child = spawn(
  process.execPath,
  [
    "node_modules/next/dist/bin/next",
    "dev",
    "-H",
    "127.0.0.1",
    ...process.argv.slice(2),
  ],
  { stdio: "inherit", env: { ...process.env, CASTRO_LOCAL_KEY: key } },
);
child.on("exit", (code) => (process.exitCode = code ?? 1));
