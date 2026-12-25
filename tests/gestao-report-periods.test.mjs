import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

const reportModule = new URL("../src/lib/gestao-report-periods.ts", import.meta.url).href;
const hooks = registerHooks({
  resolve(specifier, context, resolve) {
    return resolve(context.parentURL === reportModule && specifier === "./gestao" ? "./gestao.ts" : specifier, context);
  },
});
const { forecastVsRealized, periodResult, previousReportRange, stockTrend } = await import(reportModule)
  .finally(() => hooks.deregister());

const range = { from: "2026-12-01", to: "2026-12-31" };
const sales = [
  { id: "sale", type: "Venda", date: "2026-12-10", status: "Concluída", amount: 300000, cost: 225000, fee: 9000, courier: 2500 },
  { id: "returned", type: "Venda", date: "2026-12-11", status: "Devolvido", amount: 50000 },
];

test("resultado exclui devoluções integrais e não deduz a taxa da venda duas vezes", () => {
  const rows = [
    ...sales,
    { type: "Lançamento", group: "Taxas", date: "2026-12-10", origin: "sale", direction: -1, amount: 9000, status: "Aberto" },
    { type: "Lançamento", group: "Aluguel", date: "2026-12-15", direction: -1, amount: 10000, status: "Aberto" },
  ];
  assert.deepEqual(periodResult(rows, range), { revenue: 300000, contribution: 63500, result: 53500 });
  assert.equal(periodResult([{ ...sales[0], missingCost: true }], range).result, undefined);
  assert.deepEqual(previousReportRange(range), { from: "2026-10-31", to: "2026-11-30" });
  assert.equal(previousReportRange({ from: "", to: range.to }), undefined);
});

test("previsto e realizado comparam os mesmos títulos e respeitam a data de corte", () => {
  const title = { type: "Lançamento", status: "Aberto", due: "2026-12-20", direction: 1, amount: 10000 };
  const rows = [
    { ...title, payments: [{ amount: 4000, date: "2026-12-10" }, { amount: 6000, date: "2027-01-03" }] },
    { ...title, direction: -1, amount: 3000, payments: [{ amount: 2000, date: "2026-12-12" }] },
    { ...title, due: "2027-01-15", payments: [{ amount: 10000, date: "2026-12-10" }] },
    { ...title, group: "Transferência" },
    { ...title, status: "Cancelado" },
  ];
  assert.deepEqual(forecastVsRealized(rows, range), [
    { forecast: 10000, realized: 4000 }, { forecast: 3000, realized: 2000 },
  ]);
});

test("saldo diário do estoque recompõe entradas, vendas e devoluções pelo histórico", () => {
  const empty = { type: "Estoque", qty: 0, status: "Vendido" };
  const full = { type: "Estoque", qty: 1, status: "Disponível" };
  const history = [
    { at: "2027-01-03T12:00:00Z", changes: [{ before: empty, after: full }] },
    { at: "2026-12-11T12:00:00Z", changes: [{ before: full, after: empty }] },
    { at: "2026-12-10T12:00:00Z", changes: [{ after: full }] },
  ];
  assert.deepEqual(stockTrend([full], history, range), [["2026-12-10", 1], ["2026-12-11", 0]]);
});
