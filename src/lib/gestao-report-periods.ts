import { active, margin, paid, sum, today, type Audit, type Entry } from "./gestao";

export type ReportRange = { from: string; to: string };

export function inReportRange(date: string, { from, to }: ReportRange) {
  return (!from || date >= from) && (!to || date <= to);
}

export function previousReportRange({ from, to }: ReportRange): ReportRange | undefined {
  if (!from || !to || from > to) return;
  const start = Date.parse(from + "T00:00:00Z");
  const end = Date.parse(to + "T00:00:00Z");
  const day = 86_400_000;
  const date = (value: number) => new Date(value).toISOString().slice(0, 10);
  return { from: date(start - (end - start + day)), to: date(start - day) };
}

export function periodResult(rows: Entry[], range: ReportRange) {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const selected = rows.filter((row) => active(row) && inReportRange(row.date, range));
  const sales = selected.filter((row) => row.type === "Venda");
  const ledger = selected.filter((row) => row.type === "Lançamento");
  const overhead = sum(ledger.filter((row) =>
    row.direction === -1 && !byId.has(row.origin ?? "") &&
    !["Transferência", "Estorno", "Saldo inicial"].includes(row.group ?? ""),
  ), (row) => row.status === "Pago" ? paid(row) : row.amount ?? 0);
  const services = sum(ledger.filter((row) => row.group === "Serviço"), (row) =>
    (row.amount ?? 0) - (byId.get(row.origin ?? "")?.cost ?? 0),
  );
  return {
    revenue: sum(sales, (row) => row.amount ?? 0),
    contribution: sum(sales, margin),
    result: sales.some((row) => row.missingCost) ? undefined : sum(sales, margin) + services - overhead,
  };
}

export function forecastVsRealized(rows: Entry[], range: ReportRange) {
  const due = rows.filter((row) => row.type === "Lançamento" && active(row) &&
    !["Transferência", "Saldo inicial", "Estorno"].includes(row.group ?? "") &&
    inReportRange(row.due ?? row.date, range));
  return [1, -1].map((direction) => {
    const titles = due.filter((row) => row.direction === direction);
    return {
      forecast: sum(titles, (row) => row.amount ?? 0),
      realized: sum(titles, (row) => sum((row.payments ?? []).filter((payment) =>
        !range.to || payment.date <= range.to,
      ), (payment) => payment.amount)),
    };
  });
}

const stockQty = (row?: Entry) => row?.type === "Estoque" && row.status !== "Perda" ? row.qty ?? 0 : 0;

export function stockTrend(rows: Entry[], history: Audit[], range: ReportRange) {
  const deltas = new Map<string, number>();
  for (const event of history) {
    const change = sum(event.changes, ({ before, after }) => stockQty(after) - stockQty(before));
    if (!change) continue;
    const day = today(new Date(event.at));
    deltas.set(day, (deltas.get(day) ?? 0) + change);
  }
  let quantity = sum(rows, stockQty);
  const points: [string, number][] = [];
  for (const [day, change] of [...deltas].sort(([a], [b]) => b.localeCompare(a))) {
    if (inReportRange(day, range)) points.push([day, quantity]);
    quantity -= change;
  }
  return points.slice(0, 14).reverse();
}
