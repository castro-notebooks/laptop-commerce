import { useState } from "react";
import {
  Download,
  Printer,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  ShoppingBag,
  Package,
  ReceiptText,
} from "lucide-react";
import {
  money,
  active,
  allowed,
  sum,
  paid,
  pending,
  accountBalance,
  margin,
  today,
  type Entry,
  type Actor,
  type Audit,
} from "@/lib/gestao";
import {
  forecastVsRealized, inReportRange, periodResult, previousReportRange, stockTrend,
} from "@/lib/gestao-report-periods";

export function dateLabel(s = "") {
  return s.slice(0, 10).split("-").reverse().join("/");
}
export function reportRows(items: Entry[]) {
  return items.map((r) => ({
    Data: dateLabel(r.date),
    Tipo: r.type,
    Descrição: r.name,
    Código: r.id,
    Situação: r.status,
    Categoria: r.group ?? "",
    Subcategoria: r.subcategory ?? "",
    Pessoa: r.person ?? "",
    Responsável: r.author,
    Conta: r.account ?? "",
    Forma: r.method ?? "",
    Vencimento: dateLabel(r.due),
    Valor: r.amount === undefined ? "" : money(r.amount * (r.direction ?? 1)),
    Realizado: r.type === "Lançamento" ? money(paid(r)) : "",
    Pendente: r.type === "Lançamento" ? money(pending(r)) : "",
    Quantidade: r.qty ?? "",
    Preço: r.price === undefined ? "" : money(r.price),
    Custo: r.missingCost
      ? "Pendente"
      : r.cost === undefined
        ? ""
        : money(r.cost),
    Margem:
      !r.missingCost && r.type === "Venda" && r.cost !== undefined
        ? money(margin(r))
        : "",
    Desconto: r.discount === undefined ? "" : money(r.discount),
    Taxa: r.fee === undefined ? "" : money(r.fee),
    Troca: r.credit === undefined ? "" : money(r.credit),
    Motoboy: r.courier === undefined ? "" : money(r.courier),
    Origem: r.origin ?? "",
    Liquidações:
      r.payments
        ?.map((p) =>
          [dateLabel(p.date), p.method, p.account, money(p.amount)].join(" "),
        )
        .join(" | ") ?? "",
  }));
}
export function download(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime })),
    link = document.createElement("a");
  link.download = name;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
export function Export({ items }: { items: Entry[] }) {
  function save(excel: boolean) {
    const data = reportRows(items);
    if (!data.length) return;
    const rows = [
      Object.keys(data[0]),
      ...data.map((row) => Object.values(row).map(String)),
    ];
    const escape = (s: string) =>
      s
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
    const content = excel
      ? '<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Castro"><Table>' +
        rows
          .map(
            (row) =>
              "<Row>" +
              row
                .map(
                  (s) =>
                    '<Cell><Data ss:Type="String">' +
                    escape(s) +
                    "</Data></Cell>",
                )
                .join("") +
              "</Row>",
          )
          .join("") +
        "</Table></Worksheet></Workbook>"
      : "\uFEFF" +
        rows
          .map((row) =>
            row
              .map(
                (s) =>
                  '"' +
                  (/^[\s]*[=+@-]/.test(s) ? "'" : "") +
                  s.replaceAll('"', '""') +
                  '"',
              )
              .join(";"),
          )
          .join("\r\n");
    download(
      "castro-" + today() + (excel ? ".xml" : ".csv"),
      content,
      excel ? "application/vnd.ms-excel" : "text/csv;charset=utf-8",
    );
  }
  return (
    <div className="g-actions g-no-print">
      <button disabled={!items.length} onClick={() => save(false)}>
        <Download size={15} /> CSV
      </button>
      <button disabled={!items.length} onClick={() => save(true)}>
        Excel
      </button>
      <button onClick={() => window.print()}>
        <Printer size={15} /> PDF
      </button>
    </div>
  );
}
type Range = { from: string; to: string };
export function Period({
  range,
  set,
}: {
  range: Range;
  set: (r: Range) => void;
}) {
  function select(key: string) {
    const day = today(),
      date = new Date(day + "T12:00:00Z");
    let from = day,
      to = day;
    if (key === "Ontem" || key === "7 dias") {
      date.setUTCDate(date.getUTCDate() - (key === "Ontem" ? 1 : 6));
      from = today(date);
      if (key === "Ontem") to = from;
    }
    if (key === "Mês atual") from = day.slice(0, 7) + "-01";
    if (key === "Mês anterior") {
      date.setUTCDate(0);
      to = today(date);
      from = to.slice(0, 7) + "-01";
    }
    if (key === "Ano") from = day.slice(0, 4) + "-01-01";
    if (key === "Tudo") from = to = "";
    if (key) set({ from, to });
  }
  return (
    <div className="g-actions g-period">
      <select
        aria-label="Período"
        value=""
        onChange={(e) => select(e.target.value)}
      >
        <option value="">Período</option>
        {[
          "Hoje",
          "Ontem",
          "7 dias",
          "Mês atual",
          "Mês anterior",
          "Ano",
          "Tudo",
        ].map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      <input
        aria-label="De"
        type="date"
        value={range.from}
        onChange={(e) => set({ ...range, from: e.target.value })}
      />
      <span>até</span>
      <input
        aria-label="Até"
        type="date"
        value={range.to}
        onChange={(e) => set({ ...range, to: e.target.value })}
      />
    </div>
  );
}
export function inRange(s: string, r: Range) {
  return inReportRange(s, r);
}
function groupBy(items: [string, number][]) {
  const groups = new Map<string, number>();
  for (const [k, v] of items) groups.set(k, (groups.get(k) ?? 0) + v);
  return [...groups].sort((a, b) => b[1] - a[1]);
}
function Bars({
  data,
  units = false,
}: {
  data: [string, number][];
  units?: boolean;
}) {
  const max = Math.max(1, ...data.map(([, v]) => Math.abs(v)));
  return (
    <div className="g-bars">
      {!data.length && <p>Sem registros no período.</p>}
      {data.map(([k, v]) => (
        <div key={k}>
          <span>{k}</span>
          <strong>{units ? v : money(v)}</strong>
          <div>
            <i style={{ width: (Math.abs(v) / max) * 100 + "%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}
export function Dashboard({
  rows,
  actor,
  range,
  full,
  history,
}: {
  rows: Entry[];
  actor: Actor;
  range: Range;
  full: boolean;
  history: Audit[];
}) {
  const [metric, setMetric] = useState(
    allowed(actor, "financeiro") ? "Caixa" : "Vendas",
  );
  const finance = allowed(actor, "financeiro"),
    costs = allowed(actor, "custos"),
    canSell = allowed(actor, "venda");
  const selected = rows.filter((r) => inRange(r.date, range) && active(r));
  const sales = selected.filter((r) => r.type === "Venda");
  const units = rows.filter(
    (x) => x.type === "Estoque" && x.qty && x.status !== "Perda",
  );
  const orders = rows.filter((x) => x.type === "Ordem" && !x.closed);
  const entries = rows.filter((x) => x.type === "Lançamento");
  const paidItems = entries.flatMap((r) =>
    (r.payments ?? [])
      .filter((p) => inRange(p.date, range))
      .map((p) => ({ ...p, direction: r.direction!, group: r.group })),
  );
  const flow = paidItems.filter((p) => p.group !== "Transferência");
  const revenue = sum(sales, (r) => r.amount!),
    gross = revenue - sum(sales, (r) => r.cost ?? 0);
  const total = (dir: number) =>
    sum(
      flow.filter((p) => p.direction === dir),
      (p) => p.amount,
    );
  const debts = (dir: number) =>
    sum(
      entries.filter((r) => r.direction === dir),
      pending,
    );
  const pendingUnits = units.filter((r) => r.missingCost).length;
  const incomplete = sales.some((r) => r.missingCost);
  const investment = sum(units, (r) => r.qty! * (r.cost ?? 0));
  const cash = accountBalance(rows, "", range.to || today());
  const current = periodResult(rows, range);
  const net = current.contribution;
  const previousRange = full && previousReportRange(range);
  const previous = previousRange ? periodResult(rows, previousRange) : undefined;
  const forecast = full && finance ? forecastVsRealized(rows, range) : [];
  const stock = full && actor.role === "Proprietário" ? stockTrend(rows, history, range) : [];
  const profitDates = full && costs && canSell && finance
    ? [...new Set(selected.filter((row) => row.type === "Venda" || row.type === "Lançamento").map((row) => row.date))].sort().slice(-14)
    : [];
  const profit = profitDates.map((date) => ({
    date, result: periodResult(rows, { from: date, to: date }).result,
  }));
  const overdue = entries.filter((r) => pending(r) && r.due! < today());
  const dates = Array.from(
    new Set([...(metric === "Caixa" ? flow : sales).map((x) => x.date)]),
  )
    .sort()
    .slice(-14);
  const data = dates.map((date) => ({
    date,
    income:
      metric === "Caixa"
        ? sum(
            flow.filter((p) => p.date === date && p.direction === 1),
            (p) => p.amount,
          )
        : sum(
            sales.filter((s) => s.date === date),
            (s) => (metric === "Vendas" ? s.amount! : margin(s)),
          ),
    out:
      metric === "Caixa"
        ? sum(
            flow.filter((p) => p.date === date && p.direction === -1),
            (p) => p.amount,
          )
        : 0,
  }));
  const max = Math.max(1, ...data.flatMap((d) => [Math.abs(d.income), d.out]));
  const count = (group: string) =>
    sum(
      units.filter((x) => x.status === group),
      (x) => x.qty!,
    );
  const tile = (
    label: string,
    value: string | number,
    Icon: typeof Wallet,
    info: string,
  ) => (
    <article className="g-tile">
      <div>
        <span>{label}</span>
        <Icon size={18} />
      </div>
      <strong>{value}</strong>
      <small>{info}</small>
    </article>
  );
  return (
    <>
      <div className="g-metrics">
        {finance &&
          tile(
            "Saldo em contas",
            money(cash),
            Wallet,
            "Até " + dateLabel(range.to || today()),
          )}
        {canSell &&
          tile(
            "Faturamento",
            money(revenue),
            TrendingUp,
            sales.length + " vendas no período",
          )}
        {finance &&
          tile(
            "Entradas",
            money(total(1)),
            ArrowDownLeft,
            "Recebimentos efetivos",
          )}
        {finance &&
          tile("Saídas", money(total(-1)), ArrowUpRight, "Pagamentos efetivos")}
        {!finance &&
          tile(
            "Em estoque",
            count("Disponível"),
            Package,
            "Unidades disponíveis",
          )}
        {canSell &&
          !finance &&
          tile(
            "Ticket médio",
            money(sales.length ? revenue / sales.length : 0),
            ReceiptText,
            "Por venda",
          )}
        {allowed(actor, "assistencia") &&
          !finance &&
          tile(
            "OS abertas",
            orders.length,
            ReceiptText,
            "Acompanhamento técnico",
          )}
      </div>
      <div className="g-columns">
        {(finance || canSell) && (
          <section className="g-panel">
            <div className="g-between">
              <h2>Evolução diária</h2>
              <select
                aria-label="Indicador"
                value={finance ? metric : "Vendas"}
                onChange={(e) => setMetric(e.target.value)}
              >
                {finance && <option>Caixa</option>}
                {canSell && <option>Vendas</option>}
                {canSell && costs && finance && <option>Margem</option>}
              </select>
            </div>
            <div className="g-chart">
              {metric === "Margem" && incomplete ? (
                <p>Há vendas com custo de aquisição pendente.</p>
              ) : data.length === 0 ? (
                <div className="g-placeholder">
                  <TrendingUp />
                  <b>Sem movimentações neste período</b>
                  <small>O gráfico aparece após o primeiro lançamento.</small>
                </div>
              ) : (
                data.map((d) => (
                  <div
                    key={d.date}
                    tabIndex={0}
                    aria-label={
                      dateLabel(d.date) +
                      " " +
                      money(d.income) +
                      " " +
                      money(d.out)
                    }
                  >
                    <i
                      className={d.income < 0 ? "negative" : ""}
                      style={{ height: (Math.abs(d.income) / max) * 85 + "%" }}
                    />
                    <i
                      className="negative"
                      style={{ height: (d.out / max) * 85 + "%" }}
                    />
                    <small>{dateLabel(d.date).slice(0, 5)}</small>
                    <aside>
                      {dateLabel(d.date)} · {money(d.income)}
                      {d.out ? " / " + money(d.out) : ""}
                    </aside>
                  </div>
                ))
              )}
            </div>
            <small>
              {metric === "Caixa" && finance
                ? "🟢 Entradas   🟠 Saídas"
                : "Por competência"}{" "}
              · Até 14 dias com movimento
            </small>
          </section>
        )}
        <section className="g-panel">
          <h2>Operação agora</h2>
          {[
            ["Unidades disponíveis", count("Disponível")],
            ["Reservadas", count("Reservado")],
            [
              "Em manutenção",
              count("Em manutenção") + count("Aguardando peças"),
            ],
            ["Ordens abertas", orders.length],
            [
              "Entregas pendentes",
              rows.filter(
                (x) =>
                  x.type === "Entrega" &&
                  ["Aguardando coleta", "Em transporte"].includes(x.status),
              ).length,
            ],
          ].map(([l, v]) => (
            <div className="g-stat" key={l}>
              <span>{l}</span>
              <b>{v}</b>
            </div>
          ))}
        </section>
      </div>
      {finance && (
        <div className="g-metrics">
          {tile("A receber", money(debts(1)), ArrowDownLeft, "Total em aberto")}
          {tile(
            "A pagar",
            money(debts(-1)),
            ArrowUpRight,
            overdue.length + " títulos vencidos",
          )}
          {canSell &&
            tile(
              "Ticket médio",
              money(sales.length ? revenue / sales.length : 0),
              ShoppingBag,
              "Por venda válida",
            )}
          {costs &&
            tile(
              "Capital em estoque",
              money(investment),
              Package,
              pendingUnits
                ? `Parcial · ${pendingUnits} com custo pendente`
                : "Custo atualizado",
            )}
        </div>
      )}
      {full && (
        <>
          {costs && canSell && (
            <div className="g-metrics">
              {tile(
                "Lucro bruto",
                incomplete ? "Pendente" : money(gross),
                TrendingUp,
                "Receita menos custo dos itens",
              )}
              {tile(
                "Contribuição",
                incomplete ? "Pendente" : money(net),
                TrendingUp,
                incomplete
                  ? "Informe os custos de aquisição"
                  : revenue
                    ? ((100 * net) / revenue).toFixed(2) + "% da receita"
                    : "Sem vendas",
              )}
              {finance &&
                tile(
                  "Resultado gerencial",
                  current.result === undefined ? "Pendente" : money(current.result),
                  Wallet,
                  "Contribuição + serviços − despesas avulsas",
                )}
              {tile(
                "Em troca",
                money(sum(sales, (s) => s.credit ?? 0)),
                Package,
                "Crédito não monetário",
              )}
            </div>
          )}
          <div className="g-columns">
            {costs && canSell && finance && (
              <section className="g-panel">
                <h2>Evolução do resultado gerencial</h2>
                <Bars data={profit.flatMap(({ date, result }) =>
                  result === undefined ? [] : [[dateLabel(date), result]],
                )} />
                {profit.some(({ result }) => result === undefined) && <small>Dias com custo de aquisição pendente não entram no gráfico.</small>}
              </section>
            )}
            {actor.role === "Proprietário" && (
              <section className="g-panel">
                <h2>Evolução do estoque</h2>
                <Bars units data={stock.map(([date, quantity]) => [dateLabel(date), quantity])} />
                <small>Unidades ao fim de cada dia com alteração registrada na auditoria disponível.</small>
              </section>
            )}
            {previousRange && previous && canSell && (
              <section className="g-panel">
                <h2>Comparativo entre períodos</h2>
                <small>Período anterior de mesma duração · {dateLabel(previousRange.from)} a {dateLabel(previousRange.to)}</small>
                <h3>Faturamento</h3>
                <Bars data={[["Período selecionado", current.revenue], ["Período anterior", previous.revenue]]} />
                {costs && finance && (
                  <>
                    <h3>Resultado gerencial</h3>
                    <Bars data={[
                      ...(current.result === undefined ? [] : [["Período selecionado", current.result] as [string, number]]),
                      ...(previous.result === undefined ? [] : [["Período anterior", previous.result] as [string, number]]),
                    ]} />
                    {(current.result === undefined || previous.result === undefined) && <small>Há períodos com custo de aquisição pendente.</small>}
                  </>
                )}
              </section>
            )}
            {canSell && (
              <>
                <section className="g-panel">
                  <h2>Vendas por colaborador</h2>
                  <Bars
                    data={groupBy(sales.map((s) => [s.author, s.amount!]))}
                  />
                </section>
                <section className="g-panel">
                  <h2>Produtos vendidos</h2>
                  <Bars
                    units
                    data={groupBy(
                      sales
                        .flatMap((s) => s.lines ?? [])
                        .map((l) => [l.name, l.qty]),
                    )}
                  />
                </section>
                <section className="g-panel">
                  <h2>Unidades vendidas por marca</h2>
                  <Bars
                    units
                    data={groupBy(
                      sales
                        .flatMap((s) => s.lines ?? [])
                        .map((l) => [
                          rows.find((x) => x.id === l.id)?.brand || "Outras",
                          l.qty,
                        ]),
                    )}
                  />
                </section>
              </>
            )}
            {finance && (
              <>
                <section className="g-panel">
                  <h2>Saídas por categoria</h2>
                  <Bars
                    data={groupBy(
                      flow
                        .filter((p) => p.direction === -1)
                        .map((p) => [p.group!, p.amount]),
                    )}
                  />
                </section>
                <section className="g-panel">
                  <h2>Recebimentos por forma</h2>
                  <Bars
                    data={groupBy(
                      flow
                        .filter((p) => p.direction === 1)
                        .map((p) => [p.method, p.amount]),
                    )}
                  />
                </section>
                {forecast.map(({ forecast: expected, realized }, index) => (
                  <section className="g-panel" key={index}>
                    <h2>{index === 0 ? "Recebimentos" : "Pagamentos"} previstos e realizados</h2>
                    <Bars data={[["Previsto", expected], ["Realizado", realized]]} />
                    <small>Títulos com vencimento no período e baixas até a data final.</small>
                  </section>
                ))}
              </>
            )}
            <section className="g-panel">
              <h2>Tempo em estoque · dias</h2>
              <Bars
                units
                data={units
                  .map((u): [string, number] => [
                    u.name + " · " + u.id.slice(0, 6),
                    Math.floor(
                      (Date.parse(today()) - Date.parse(u.date)) / 86400000,
                    ),
                  ])
                  .sort((a, b) => b[1] - a[1])}
              />
            </section>
          </div>
        </>
      )}
    </>
  );
}
