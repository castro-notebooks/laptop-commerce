import { createClient } from "@supabase/supabase-js";
import webPush from "web-push";
import { dueNotice, today } from "../src/lib/gestao.ts";
import { allowedPushEndpoint } from "../src/lib/gestao-push-endpoint.ts";

const { SUPABASE_URL, SUPABASE_SERVER_KEY } = process.env;
const [command] = process.argv.slice(2);
if (!["consumo", "push"].includes(command) || process.argv.length !== 3) {
  throw new Error("Uso: node scripts/gestao-operacao.mjs consumo|push");
}
if (!SUPABASE_URL || !SUPABASE_SERVER_KEY) throw new Error("Configure as credenciais do Supabase.");
const client = createClient(SUPABASE_URL, SUPABASE_SERVER_KEY, { auth: { persistSession: false } });
const day = today();

const number = (value) => {
  const n = Number(value);
  if (value == null || value === "" || !Number.isFinite(n) || n < 0) return null;
  return n;
};

if (command === "consumo") {
  const { data, error } = await client.rpc("gestao_consumo");
  if (error) throw error;
  const { CASTRO_USAGE_TOKEN, CASTRO_USAGE_ORGANIZATION, CASTRO_USAGE_CYCLE_START } = process.env;
  async function meter(name, variant) {
    const url = new URL(`/v2/organizations/${encodeURIComponent(CASTRO_USAGE_ORGANIZATION)}/usage/meters/${name}`, "https://api.supabase.com");
    url.searchParams.set("start_at", CASTRO_USAGE_CYCLE_START);
    url.searchParams.set("end_at", new Date().toISOString());
    if (variant) url.searchParams.set("variants", variant);
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${CASTRO_USAGE_TOKEN}` },
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Métrica ${name} indisponível (HTTP ${response.status}).`);
    const result = await response.json();
    const usage = number(result.data?.attributes?.summary?.quantity);
    if (usage === null) throw new Error(`Métrica ${name} retornou um valor inválido.`);
    return usage;
  }
  const useApi = Boolean(CASTRO_USAGE_TOKEN && CASTRO_USAGE_ORGANIZATION && CASTRO_USAGE_CYCLE_START);
  if (!useApi && (CASTRO_USAGE_TOKEN || CASTRO_USAGE_ORGANIZATION || CASTRO_USAGE_CYCLE_START)) {
    throw new Error("Configure organização, token e início do ciclo para ler as métricas oficiais.");
  }
  const [egress, cachedEgress, compute] = useApi
    ? await Promise.all([meter("egress", "uncached"), meter("egress", "cached"), meter("compute_hours")])
    : [number(process.env.CASTRO_EGRESS_USED_BYTES), number(process.env.CASTRO_CACHED_EGRESS_USED_BYTES), number(process.env.CASTRO_COMPUTE_USED_HOURS)];
  const metrics = [
    ["Banco (bytes)", number(data.databaseBytes), number(process.env.CASTRO_DATABASE_LIMIT_BYTES)],
    ["Storage (bytes)", Object.values(data.storage).reduce((sum, bytes) => sum + Number(bytes), 0), number(process.env.CASTRO_STORAGE_LIMIT_BYTES)],
    ["Transferência sem cache do ciclo (bytes)", egress, number(process.env.CASTRO_EGRESS_LIMIT_BYTES)],
    ["Transferência com cache do ciclo (bytes)", cachedEgress, number(process.env.CASTRO_CACHED_EGRESS_LIMIT_BYTES)],
    ["Processamento do ciclo (horas)", compute, number(process.env.CASTRO_COMPUTE_LIMIT_HOURS)],
  ].map(([metric, usage, limit]) => ({
    metric, usage, limit, percentage: usage !== null && limit > 0 ? +(100 * usage / limit).toFixed(1) : null,
  }));
  console.log(JSON.stringify({ date: day, buckets: data.storage, metrics }, null, 2));
  if (metrics.some(metric => metric.percentage >= 80)) {
    console.error("Uma ou mais métricas atingiram 80% do limite configurado.");
    process.exitCode = 2;
  }
} else {
  const { CATALOG_ADMIN_USER_ID, CASTRO_PUSH_PUBLIC_KEY, CASTRO_PUSH_PRIVATE_KEY, CASTRO_PUSH_CONTACT } = process.env;
  if (!CATALOG_ADMIN_USER_ID || !CASTRO_PUSH_PUBLIC_KEY || !CASTRO_PUSH_PRIVATE_KEY || !CASTRO_PUSH_CONTACT) {
    throw new Error("Configure o proprietário, as chaves VAPID e o contato do Web Push.");
  }
  webPush.setVapidDetails(CASTRO_PUSH_CONTACT, CASTRO_PUSH_PUBLIC_KEY, CASTRO_PUSH_PRIVATE_KEY);
  const horizon = today(new Date(Date.parse(day + "T12:00:00Z") + 7 * 86_400_000));
  const { data: header, error } = await client.rpc("gestao_cabecalho");
  if (error) throw error;
  let pending = false;
  let after;
  do {
    const { data, error } = await client.rpc("gestao_registros_pagina", {
      esperada: header.version, ...(after ? { depois: after } : {}),
    });
    if (error) throw error;
    if (!data) throw new Error("Os registros mudaram durante a leitura. Execute novamente.");
    pending = data.some(row => dueNotice(row, day, horizon));
    after = data.length === 200 ? data.at(-1).id : undefined;
  } while (!pending && after);

  if (pending) {
    let sent = 0;
    let cursor;
    for (;;) {
      const query = client.from("gestao_push").select("endpoint,subscription")
        .eq("owner_id", CATALOG_ADMIN_USER_ID).or(`last_sent.is.null,last_sent.lt.${day}`)
        .order("endpoint").limit(100);
      if (cursor) query.gt("endpoint", cursor);
      const { data, error } = await query;
      if (error) throw error;
      for (const { endpoint, subscription } of data) {
        if (!allowedPushEndpoint(endpoint) || subscription?.endpoint !== endpoint) continue;
        try {
          await webPush.sendNotification(subscription, undefined, { TTL: 3600, timeout: 10000 });
        } catch (error) {
          if ([404, 410].includes(error.statusCode)) {
            const { error: expired } = await client.from("gestao_push").delete()
              .eq("owner_id", CATALOG_ADMIN_USER_ID).eq("endpoint", endpoint);
            if (expired) throw expired;
          } else {
            console.error("Uma notificação não foi entregue.");
            process.exitCode = 1;
          }
          continue;
        }
        const { error: save } = await client.from("gestao_push").update({ last_sent: day })
          .eq("owner_id", CATALOG_ADMIN_USER_ID).eq("endpoint", endpoint);
        if (save) throw save;
        sent++;
      }
      if (data.length < 100) break;
      cursor = data.at(-1).endpoint;
    }
    console.log(`${sent} notificações enviadas hoje.`);
  }
}
