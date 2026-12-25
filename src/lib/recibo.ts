import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import type { Entry } from "./gestao";

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});
const currency = (value: number) => brl.format(value / 100);

function xmlText(value: string) {
  return value
    .replace(/[^\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, " ")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export async function receiptDocx(
  sale: Entry,
  rows: Entry[],
  checks: string[],
  document: string,
) {
  const items = (sale.lines ?? []).map((line) => ({
    line,
    unit: rows.find((row) => row.type === "Estoque" && row.id === line.id),
  }));
  const paidBy = new Map<string, number>();
  for (const p of sale.payments ?? []) {
    paidBy.set(p.method, (paidBy.get(p.method) ?? 0) + p.amount);
  }
  const methods = Array.from(
    paidBy,
    ([method, value]) => method + " " + currency(value),
  );
  if (sale.credit) methods.push("Troca " + currency(sale.credit));
  const fields: Record<string, string> = {
    cliente: sale.person || sale.name,
    documento: sale.doc || document,
    contato: sale.phone || "",
    data: sale.date.split("-").reverse().join("/"),
    produto: items
      .map(({ line, unit }) =>
        [
          line.qty > 1 ? line.qty + " ×" : "",
          unit?.group || "Equipamento",
          unit?.serial && "· Série " + unit.serial,
        ]
          .filter(Boolean)
          .join(" "),
      )
      .join(" / "),
    modelo: items.map(({ line, unit }) => unit?.model || line.name).join(" / "),
    marca: items
      .map(({ unit }) => unit?.brand)
      .filter(Boolean)
      .join(" / "),
    pagamento: "Pagamento: " + methods.join(" + "),
    total: currency(sale.amount!),
  };
  for (let i = 0; i < 8; i++) {
    fields["sim" + i] = checks[i] === "sim" ? "X" : "   ";
    fields["nao" + i] = checks[i] === "nao" ? "X" : "   ";
  }
  const template = await readFile(
    join(process.cwd(), "src/data/recibo-castro-2026.docx"),
  );
  const files = unzipSync(template);
  for (const part of ["word/document.xml", "word/footer2.xml"]) {
    const xml = strFromU8(files[part]).replace(
      /\{\{(\w+)\}\}/g,
      (_, key: string) => xmlText(fields[key]),
    );
    files[part] = strToU8(xml);
  }
  return zipSync(files, { level: 1 });
}
