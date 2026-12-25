"use client";
import { useState } from "react";
import { useOnline } from "./use-online";
import { useDialog } from "./use-dialog";
import { WarrantyReceipt } from "./recibo";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  LayoutDashboard,
  ShoppingCart,
  Wallet,
  Package,
  ClipboardList,
  Truck,
  Users,
  Store,
  ChartNoAxesCombined,
  Settings,
  ShieldCheck,
  LogOut,
  Menu,
  Search,
  Plus,
  ChevronRight,
  ArrowRight,
  ArrowLeft,
  Printer,
  MessageCircle,
  FileDown,
  Bell,
  X,
  PanelLeft,
  ReceiptText,
} from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { logoutCatalog } from "@/app/gerenciar/actions";
import { attachment, olderAuditEvents } from "@/app/gerenciar/operations";
import {
  allowed,
  active,
  pending,
  dueNotice,
  money,
  today,
  margin,
  equipmentSale,
  equipmentServiceHistory,
  sum,
  type Entry,
  type Permission,
  type Audit,
} from "@/lib/gestao";
import { Editor, type Context, type Edit, titles } from "./forms";
import {
  Dashboard,
  Period,
  Export,
  inRange,
  dateLabel,
  download,
  reportRows,
} from "./reports";
import { Install, PushAlerts, RegisterManagementWorker } from "./install";

function AuditTrail({ history, version, query }: { history: Audit[]; version: number; query: string }) {
  const [events, setEvents] = useState(() => history.slice(0, 100));
  const [before, setBefore] = useState(() => version - Math.min(history.length, 100) + 1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const matches = events.filter((event) => keyOf(JSON.stringify(event)).includes(keyOf(query)));

  async function loadOlder() {
    setLoading(true);
    setError("");
    try {
      const result = await olderAuditEvents(before);
      if ("error" in result && result.error) {
        setError(result.error);
      } else if (result.events) {
        setEvents([...events, ...result.events]);
        setBefore(result.before);
      }
    } catch {
      setError("Não foi possível carregar os eventos anteriores. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="g-panel">
      <h2>Últimas operações</h2>
      {matches.map((event) => (
        <details key={event.id}>
          <summary>
            {new Date(event.at).toLocaleString("pt-BR")} · {event.name} ·{" "}
            {titles[event.action] ?? event.action} · {event.changes.length}{" "}
            registros
          </summary>
          <pre>{JSON.stringify(event.changes, null, 2)}</pre>
        </details>
      ))}
      {!matches.length && <p>{query ? "Nenhum resultado nos eventos carregados." : "Nenhum evento registrado."}</p>}
      {before > 1 && (
        <button type="button" disabled={loading} onClick={loadOlder}>
          {loading ? "Carregando…" : "Carregar eventos anteriores"}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

type Module = {
  name: string;
  icon: typeof Wallet;
  right?: Permission | "owner";
  types: string[];
  create?: string;
  label?: string;
};
const modules: Module[] = [
  {
    name: "Visão geral",
    icon: LayoutDashboard,
    types: ["Venda", "Lançamento", "Ordem", "Estoque", "Entrega"],
  },
  {
    name: "Vendas",
    icon: ShoppingCart,
    right: "venda",
    types: ["Venda", "Orçamento"],
    create: "venda",
  },
  {
    name: "Financeiro",
    icon: Wallet,
    right: "financeiro",
    types: ["Lançamento", "Fechamento"],
    create: "lancamento",
  },
  {
    name: "Estoque",
    icon: Package,
    right: "estoque",
    types: ["Estoque", "Custo", "Movimento"],
    create: "compra",
    label: "Nova entrada",
  },
  {
    name: "Assistência",
    icon: ClipboardList,
    right: "assistencia",
    types: ["Ordem"],
    create: "ordem",
    label: "Nova OS",
  },
  { name: "Entregas", icon: Truck, right: "entrega", types: ["Entrega"] },
  {
    name: "Cadastros",
    icon: Users,
    right: "clientes",
    types: ["Pessoa"],
    create: "pessoa",
    label: "Novo cadastro",
  },
  {
    name: "Relatórios",
    icon: ChartNoAxesCombined,
    right: "relatorios",
    types: [
      "Venda",
      "Lançamento",
      "Estoque",
      "Entrega",
      "Custo",
      "Ordem",
      "Movimento",
    ],
  },
  {
    name: "Usuários e acessos",
    icon: ShieldCheck,
    right: "owner",
    types: ["Usuário"],
    create: "usuario",
    label: "Novo usuário",
  },
  {
    name: "Configurações",
    icon: Settings,
    right: "owner",
    types: ["Configuração"],
    create: "config",
  },
  { name: "Auditoria", icon: ReceiptText, right: "owner", types: [] },
];
const labels: Record<string, string> = {
  id: "Código",
  name: "Descrição",
  date: "Competência",
  due: "Vencimento ou prazo",
  created: "Registro",
  author: "Responsável",
  status: "Situação",
  origin: "Origem",
  person: "Cliente / fornecedor",
  address: "Endereço",
  phone: "Telefone",
  email: "E-mail",
  doc: "Documento",
  note: "Observações",
  group: "Categoria",
  subcategory: "Subcategoria",
  serial: "Série",
  brand: "Marca",
  model: "Modelo",
  specs: "Especificações",
  battery: "Bateria",
  condition: "Conservação",
  accessories: "Acessórios",
  warranty: "Garantia",
  sku: "Vínculo",
  price: "Preço",
  qty: "Quantidade",
  original: "Valor original",
  cost: "Custo atualizado",
  minimum: "Preço mínimo",
  amount: "Valor",
  actual: "Realizado",
  balance: "Diferença",
  method: "Forma",
  account: "Conta",
  recurrence: "Natureza",
  trade: "Unidade recebida",
  credit: "Crédito da troca",
  discount: "Desconto",
  fee: "Taxa",
  freight: "Frete cobrado",
  courier: "Motoboy",
  diagnosis: "Diagnóstico",
  approval: "Aprovação",
  labor: "Mão de obra",
  parts: "Peças",
  reason: "Justificativa",
  assigned: "Atribuído a",
  role: "Função",
  uid: "Usuário",
  closed: "Encerramento",
};
function display(key: string, v: string | number, r: Entry) {
  if (key === "amount" && r.group === "Taxa") return Number(v) / 100 + "%";
  if (typeof v === "number" && key !== "qty") return money(v);
  if (["created", "closed"].includes(key))
    return new Date(v).toLocaleString("pt-BR", {
      timeZone: "America/Sao_Paulo",
    });
  if (["date", "due"].includes(key)) return dateLabel(String(v));
  return String(v);
}
const keyOf = (s: string) =>
  s
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const expired = (r: Entry) =>
  r.type === "Lançamento" && pending(r) > 0 && r.due! < today();
function Row({ r, open, notice }: { r: Entry; open: (r: Entry) => void; notice?: string }) {
  const value = r.type === "Estoque" ? r.price : r.amount;
  return (
    <button className="g-row" onClick={() => open(r)}>
      <span className="g-row-icon">
        {r.type === "Estoque" ? (
          <Package />
        ) : r.type === "Venda" ? (
          <ShoppingCart />
        ) : (
          <ReceiptText />
        )}
      </span>
      <span className="g-row-main">
        <strong>{r.name}</strong>
        <small>
          {r.missingCost && "Custo pendente · "}
          {r.type} · {r.group || r.person || r.author} · #{r.id.slice(0, 8)}
        </small>
        {notice && (
          <small>{notice}{r.warrantyUntil && " · " + dateLabel(r.warrantyUntil)}</small>
        )}
      </span>
      <span className="g-date">
        {dateLabel(r.date)}
        {r.due && <small>Prazo {dateLabel(r.due)}</small>}
      </span>
      <span
        className={
          "g-badge " +
          (expired(r) || !active(r)
            ? "g-red"
            : pending(r) > 0 || r.status === "Reservado"
              ? "g-yellow"
              : "")
        }
      >
        {expired(r) ? "Vencido" : r.status}
      </span>
      <span className="g-value">
        {value !== undefined &&
          display("amount", value * (r.direction ?? 1), r)}
        {r.type === "Estoque" && <small>{r.qty} un.</small>}
        {r.type === "Lançamento" && <small>Aberto {money(pending(r))}</small>}
      </span>
      <ChevronRight size={16} />
    </button>
  );
}
function Details({
  ctx,
  r,
  close: onDismiss,
  open,
  edit,
}: {
  ctx: Context;
  r: Entry;
  close: () => void;
  open: (r: Entry) => void;
  edit: (v: Edit) => void;
}) {
  const can = (p: Permission) => allowed(ctx.actor, p);
  const { ref, close } = useDialog(onDismiss);
  const action = (key: string, label?: string) => (
    <button onClick={() => edit({ action: key, row: r })}>
      {label ?? titles[key]}
    </button>
  );
  const related = ctx.rows.filter(
    (x) =>
      x.saleId === r.id ||
      x.id === r.saleId ||
      x.origin === r.id ||
      x.sku === r.id ||
      x.id === r.origin ||
      x.lines?.some((l) => l.id === r.id),
  );
  const company = ctx.rows.find(
    (x) => x.type === "Configuração" && x.group === "Empresa",
  );
  const receipt = [
    company?.name ?? "Castro Informática",
    company?.doc,
    company?.phone,
    r.type + " #" + r.id.slice(0, 8),
    dateLabel(r.date),
    r.name,
    ...(r.lines ?? []).map(
      (l) => l.qty + " × " + l.name + " " + money(l.price * l.qty),
    ),
    r.note,
    r.diagnosis,
    r.warranty ? "Garantia " + r.warranty : "",
    r.amount !== undefined ? "Total " + money(r.amount) : "",
    r.credit ? "Troca " + money(r.credit) : "",
    r.credit ? "Diferença " + money(r.amount! - r.credit) : "",
    r.status,
  ]
    .filter(Boolean)
    .join("\n");
  const [failure, setFailure] = useState("");
  const printable = ["Venda", "Orçamento", "Ordem"].includes(r.type);
  const sold = r.type === "Estoque" ? equipmentSale(ctx.rows, r) : undefined;
  const warrantyUntil = sold?.warrantyUntil ??
    ((r.type === "Ordem" || (r.type === "Venda" && active(r))) ? r.warrantyUntil : undefined);
  const serviceHistory = can("assistencia") ? equipmentServiceHistory(ctx.rows, r) : [];
  const repairs = related.filter((x) => x.type === "Custo" && active(x));
  const [client, setClient] = useState(printable);
  return (
    <dialog
      className="g-dialog"
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header>
        <div>
          <small>
            {r.type} · #{r.id.slice(0, 8)}
          </small>
          <h2>{r.name}</h2>
        </div>
        <button onClick={close} aria-label="Fechar">
          <X />
        </button>
      </header>
      <div className="g-body">
        <div className="g-actions g-no-print">
          {printable && (
            <button onClick={() => setClient(!client)}>
              {client ? "Dados internos" : "Recibo do cliente"}
            </button>
          )}
          {sold &&
            can("compras") &&
            can("todasVendas") &&
            action("custo", "Custo após a venda")}
          {r.type === "Estoque" &&
            r.missingCost &&
            can("compras") &&
            action("aquisicao")}
          {r.type === "Estoque" && !!r.qty && (
            <>
              {(can("compras") ||
                (can("venda") && r.status === "Disponível")) &&
                action(
                  "status",
                  can("compras") ? "Preço e situação" : "Reservar",
                )}
              {can("compras") && r.qty === 1 && action("custo")}
            </>
          )}
          {r.type === "Pessoa" && action("pessoa", "Editar")}
          {r.type === "Usuário" && action("usuario", "Permissões")}
          {r.type === "Lançamento" &&
            pending(r) > 0 &&
            action("baixar", r.direction === 1 ? "Receber" : "Pagar")}
          {r.type === "Ordem" &&
            (!r.closed || r.status === "Entregue") &&
            action("etapa")}
          {r.type === "Orçamento" &&
            r.status === "Aberto" &&
            action("venda", "Converter em venda")}
          {r.type === "Entrega" && active(r) && action("entrega")}
          {active(r) &&
            can("cancelar") &&
            (["Venda", "Custo"].includes(r.type) ||
              (r.type === "Orçamento" && r.status === "Aberto") ||
              (r.type === "Lançamento" &&
                !related.some((x) => x.id === r.origin) &&
                !r.reason)) &&
            action("cancelar")}
          {r.file && (
            <button
              onClick={async () => {
                try {
                  const url = await attachment(r.id);
                  if (!url) throw Error();
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = r.file!;
                  a.click();
                } catch {
                  setFailure("Não foi possível acessar o anexo.");
                }
              }}
            >
              <FileDown size={15} /> Anexo
            </button>
          )}
        </div>
        {failure && <p role="alert">{failure}</p>}
        {warrantyUntil && (
          <p>Garantia {warrantyUntil < today() ? "vencida em" : "até"} {dateLabel(warrantyUntil)}.</p>
        )}
        {client && r.type === "Venda" && r.status === "Concluída" && (
          <WarrantyReceipt key={r.id} sale={r} />
        )}
        {client ? (
          <pre className="g-receipt">
            {receipt}
            {r.payments?.map((p, i) => (
              <div key={i}>
                {p.method} · {money(p.amount)} · {dateLabel(p.date)}
              </div>
            ))}
          </pre>
        ) : (
          <>
            <dl className="g-facts">
              {Object.entries(r)
                .filter(
                  ([k, v]) =>
                    labels[k] &&
                    v !== undefined &&
                    v !== "" &&
                    !(r.missingCost && k === "cost"),
                )
                .map(([k, v]) => (
                  <div key={k}>
                    <dt>{labels[k]}</dt>
                    <dd>
                      {display(k, typeof v === "number" ? v : String(v), r)}
                    </dd>
                  </div>
                ))}
              {r.missingCost && (
                <div>
                  <dt>Custo de aquisição</dt>
                  <dd>Pendente</dd>
                </div>
              )}
              {r.type === "Venda" && !r.missingCost && r.cost !== undefined && (
                <div>
                  <dt>Resultado da venda</dt>
                  <dd>
                    {money(margin(r))} ·{" "}
                    {((margin(r) / r.amount!) * 100).toFixed(2)}%
                  </dd>
                </div>
              )}
              {can("custos") && repairs.length > 0 && (
                <div>
                  <dt>Custos adicionais registrados</dt>
                  <dd>{money(sum(repairs, (x) => x.amount ?? 0))}</dd>
                </div>
              )}
              {sold && (
                <div>
                  <dt>Venda · {dateLabel(sold.date)}</dt>
                  <dd>{sold.name}</dd>
                </div>
              )}
              {sold && can("custos") && !sold.missingCost && (
                <div>
                  <dt>Resultado da venda completa</dt>
                  <dd>{money(margin(sold))}</dd>
                </div>
              )}
              {r.type === "Estoque" &&
                !!r.qty &&
                !r.missingCost &&
                r.cost !== undefined && (
                  <div>
                    <dt>Margem prevista por unidade</dt>
                    <dd>{money((r.price ?? 0) - r.cost)}</dd>
                  </div>
                )}
            </dl>
            {r.lines?.map((l) => (
              <p key={l.id}>
                {l.name} · {l.qty} × {money(l.price)}
              </p>
            ))}
            {r.payments?.map((p, i) => (
              <p key={i}>
                {dateLabel(p.date)} · {p.method} · {p.account} ·{" "}
                {money(p.amount)}
              </p>
            ))}
            {related.some((item) => !serviceHistory.includes(item)) && (
              <>
                <h3>Histórico e vínculos</h3>
                {related.filter((item) => !serviceHistory.includes(item)).map((v) => (
                  <Row key={v.id} r={v} open={open} />
                ))}
              </>
            )}
          </>
        )}
        {serviceHistory.length > 0 && (
          <section className="g-no-print">
            <h3>Histórico de atendimentos</h3>
            {serviceHistory.map((order) => <Row key={order.id} r={order} open={open} />)}
          </section>
        )}
      </div>
      <footer>
        {client && (
          <a
            target="_blank"
            rel="noopener noreferrer"
            href={
              "https://wa.me/" +
              (r.phone
                ? "55" +
                  r.phone.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "")
                : "") +
              "?text=" +
              encodeURIComponent(receipt)
            }
          >
            <MessageCircle size={16} /> WhatsApp
          </a>
        )}
        {!(client && r.type === "Venda" && r.status === "Concluída") && (
          <button onClick={() => window.print()}>
            <Printer size={16} /> Imprimir / PDF
          </button>
        )}
      </footer>
    </dialog>
  );
}

export function Painel({
  ctx,
  history,
  pushKey,
  children,
}: {
  ctx: Context;
  history: Audit[];
  pushKey?: string;
  children: React.ReactNode;
}) {
  const params = useSearchParams();
  const shop =
    Boolean(children) &&
    (params.get("catalogo") === "1" || params.has("query"));
  const { actor, rows } = ctx;
  const can = (p: Permission) => allowed(actor, p),
    owner = actor.role === "Proprietário";
  const menu = modules.filter(
    (m) => !m.right || (m.right === "owner" ? owner : can(m.right)),
  );
  const [section, setSection] = useState("Visão geral"),
    [query, setQuery] = useState(""),
    [tab, setTab] = useState(""),
    [status, setStatus] = useState(""),
    [group, setGroup] = useState(""),
    [method, setMethod] = useState(""),
    [account, setAccount] = useState(""),
    [person, setPerson] = useState(""),
    [basis, setBasis] = useState("Competência");
  const [page, setPage] = useState(0),
    [mobile, setMobile] = useState(false),
    [compact, setCompact] = useState(false);
  const [editing, setEditing] = useState<Edit>(),
    [detail, setDetail] = useState<Entry>();
  const online = useOnline();
  const day = today();
  const [range, setRange] = useState({
    from: day.slice(0, 7) + "-01",
    to: day,
  });
  const mod = menu.find((m) => m.name === section) ?? menu[0];
  const home = mod.name === "Visão geral",
    reports = mod.name === "Relatórios",
    finance = mod.name === "Financeiro",
    log = mod.name === "Auditoria";
  const noticeHorizon = today(new Date(Date.parse(day + "T12:00:00Z") + 7 * 86_400_000));
  const noticeReasons = new Map(rows.map((row) => [row.id, dueNotice(row, day, noticeHorizon)]));
  const alerts = rows.filter(
    (r) =>
      noticeReasons.get(r.id) ||
      (r.type === "Ordem" && !r.closed && r.due! <= day) ||
      (r.type === "Entrega" &&
        r.due! <= day &&
        ["Aguardando coleta", "Em transporte"].includes(r.status)),
  );
  const [notices, setNotices] = useState(false);
  function go(s: string) {
    if (shop) {
      window.history.replaceState(null, "", "/gerenciar");
    }
    setSection(s);
    setQuery("");
    setPage(0);
    setTab(s === "Estoque" ? "Estoque" : "");
    setStatus("");
    setGroup("");
    setMethod("");
    setAccount("");
    setBasis("Competência");
    setPerson("");
    setNotices(false);
    setMobile(false);
    setRange(
      ["Visão geral", "Relatórios"].includes(s)
        ? { from: day.slice(0, 7) + "-01", to: day }
        : { from: "", to: "" },
    );
    window.scrollTo(0, 0);
  }
  function edit(v: Edit) {
    setDetail(undefined);
    setEditing(v);
    setMobile(false);
  }
  const nav = (m: Module) => (
    <button
      key={m.name}
      title={m.name}
      className={!shop && section === m.name ? "current" : ""}
      onClick={() => go(m.name)}
    >
      <m.icon size={19} />
      <span>{m.name}</span>
    </button>
  );
  const base = notices
    ? alerts
    : rows.filter((r) => (home && query) || mod.types.includes(r.type));
  // Only search customers from sales this account can view.
  const buyers = new Map<string, string>();
  if (section === "Estoque" && query) {
    for (const sale of rows) {
      if (sale.type !== "Venda" || !active(sale)) continue;
      for (const line of sale.lines ?? []) {
        buyers.set(line.id, [buyers.get(line.id), sale.person].join(" "));
      }
    }
  }
  const items = base
    .filter((r) => {
      if (
        query &&
        !keyOf(
          [
            r.name,
            r.id,
            r.serial,
            r.brand,
            r.note,
            r.person,
            r.group,
            r.specs,
            r.phone,
            r.author,
            buyers.get(r.id),
          ].join(" "),
        ).includes(keyOf(query))
      )
        return false;
      if (!notices && !(home && query)) {
        if (
          basis === "Liquidação"
            ? !(r.payments ?? []).some((p) => inRange(p.date, range))
            : !inRange(basis === "Vencimento" ? (r.due ?? "") : r.date, range)
        )
          return false;
        if (
          tab &&
          !(
            r.type === tab ||
            r.recurrence === tab ||
            (tab === "Entradas" && r.direction === 1) ||
            (tab === "Saídas" && r.direction === -1) ||
            (tab === "A pagar" && r.direction === -1 && pending(r)) ||
            (tab === "A receber" && r.direction === 1 && pending(r)) ||
            (tab === "Vencidos" && expired(r)) ||
            (tab === "Trocas" && r.trade) ||
            (tab === "Internas" && r.internal) ||
            (tab === "Vendidos" &&
              r.type === "Estoque" &&
              r.status === "Vendido") ||
            (tab === "Disponíveis" &&
              r.type === "Estoque" &&
              r.status === "Disponível" &&
              !!r.qty) ||
            (tab === "Em manutenção" &&
              r.type === "Estoque" &&
              ["Em manutenção", "Aguardando peças"].includes(r.status)) ||
            (tab === "Custo pendente" &&
              r.type === "Estoque" &&
              r.missingCost) ||
            (tab === "Reservas" && r.status === "Reservado")
          )
        )
          return false;
        if (
          (status && r.status !== status) ||
          (group && r.group !== group) ||
          (method &&
            r.method !== method &&
            !r.payments?.some((p) => p.method === method)) ||
          (account &&
            r.account !== account &&
            !r.payments?.some((p) => p.account === account)) ||
          (person && r.author !== person)
        )
          return false;
      }
      return true;
    })
    .sort((a, b) => b.created.localeCompare(a.created));
  const sales =
    section === "Vendas"
      ? items.filter((x) => x.type === "Venda" && active(x))
      : [];
  const revenue = sum(sales, (x) => x.amount ?? 0);
  const tabs = finance
    ? [
        "Entradas",
        "Saídas",
        "A pagar",
        "A receber",
        "Vencidos",
        "Fixa",
        "Variável",
        "Fechamento",
      ]
    : mod.name === "Vendas"
      ? ["Venda", "Orçamento", "Trocas"]
      : section === "Estoque"
        ? [
            "Estoque",
            "Disponíveis",
            "Reservas",
            "Em manutenção",
            "Vendidos",
            ...(can("custos") ? ["Custo pendente", "Custo", "Movimento"] : []),
          ]
        : section === "Assistência"
          ? ["Internas"]
          : mod.types.length > 1
            ? mod.types
            : [];
  const current = editing?.row;
  const create = (key: string, label?: string, cls = "") => (
    <button className={cls} onClick={() => edit({ action: key })}>
      <Plus size={17} />
      {label ?? titles[key]}
    </button>
  );
  const filter = (
    name: string,
    value: string,
    set: (s: string) => void,
    options: (string | undefined)[],
  ) => (
    <select
      aria-label={name}
      value={value}
      onChange={(e) => {
        set(e.target.value);
        setPage(0);
      }}
    >
      <option value="">{name}</option>
      {Array.from(new Set(options.filter(Boolean))).map((v) => (
        <option key={v}>{v}</option>
      ))}
    </select>
  );
  const size = home && !query ? 6 : 12,
    start = page * size;
  return (
    <div
      className={
        "gestao " + (mobile ? "menu-open " : "") + (compact ? "compact" : "")
      }
    >
      <button
        className="g-mask"
        aria-label="Fechar menu"
        disabled={!mobile}
        onClick={() => setMobile(false)}
      />
      <aside className="g-side">
        <div className="g-brand">
          <span>
            <Image
              src="/images/castro-notebooks-symbol.png"
              alt="Castro Informática"
              width={40}
              height={21}
            />
          </span>
          <b>
            Castro <em>Gestão</em>
          </b>
        </div>
        <nav>
          {menu.map(nav)}
          {owner && (
            <Link
              className={shop ? "current" : ""}
              onClick={() => setMobile(false)}
              href="/gerenciar?catalogo=1"
              title="Loja virtual"
            >
              <Store size={19} />
              <span>Loja virtual</span>
            </Link>
          )}
        </nav>
        <div className="g-side-footer">
          <Link href="/">
            <ArrowLeft size={16} />
            <span>Ver loja</span>
          </Link>
          <form action={logoutCatalog}>
            <button title="Sair">
              <LogOut size={18} />
              <span>Sair da conta</span>
            </button>
          </form>
        </div>
      </aside>
      <main className="g-main">
        <header className="g-top">
          <button
            className="g-menu"
            aria-label="Abrir menu"
            onClick={() => setMobile(true)}
          >
            <Menu />
          </button>
          <button
            className="g-collapse"
            aria-label="Recolher menu"
            onClick={() => setCompact(!compact)}
          >
            <PanelLeft size={19} />
          </button>
          {shop ? (
            <strong style={{ flex: 1 }}>Loja virtual</strong>
          ) : (
            <label className="g-search">
              <Search size={18} />
              <input
                type="search"
                aria-label="Pesquisar registros"
                placeholder={
                  home
                    ? "Buscar cliente, produto, venda…"
                    : section === "Estoque"
                      ? "Modelo, série ou cliente…"
                      : "Pesquisar nesta área…"
                }
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
              />
            </label>
          )}
          <ThemeToggle />
          <button
            title="Pendências"
            className="g-bell"
            onClick={() => {
              go("Visão geral");
              setNotices(!notices);
            }}
          >
            <Bell size={19} />
            {alerts.length > 0 && <b>{alerts.length}</b>}
          </button>
          <div className="g-user">
            <span>{actor.name.slice(0, 1)}</span>
            <div>
              {actor.name}
              <small>{actor.role}</small>
            </div>
          </div>
        </header>
        <RegisterManagementWorker />
        <div
          className="g-content"
          key={shop ? "loja" : notices ? "avisos" : section}
        >
          {!online && (
            <p role="alert" className="g-error">
              Sem conexão. Você pode consultar os dados já carregados. Aguarde a conexão voltar para salvar alterações.
            </p>
          )}
          {shop ? (
            children
          ) : (
            <>
              <div className="g-heading">
                <div>
                  <small>
                    {ctx.local ? "AMBIENTE LOCAL" : "CASTRO INFORMÁTICA"} /{" "}
                    {dateLabel(day)}
                  </small>
                  <h1>{notices ? "Pendências" : section}</h1>
                </div>
                <div className="g-actions">
                  {home &&
                    can("financeiro") &&
                    create("lancamento", "Lançamento")}
                  {home &&
                    can("venda") &&
                    create("venda", "Nova venda", "g-primary")}
                  {finance && (
                    <>
                      {create("fechar")}
                      {create("transferir", "Transferência")}
                    </>
                  )}
                  {section === "Vendas" &&
                    can("compras") &&
                    create("rapida", "Entrada rápida")}
                  {section === "Vendas" && create("orcamento", "Orçamento")}
                  {section === "Configurações" &&
                    !ctx.local &&
                    create("mfa", "Autenticador")}
                  {section === "Estoque" &&
                    owner &&
                    ctx.listings.some((l) => l.importable) &&
                    create("importar")}
                  {mod.create &&
                    (mod.create !== "compra" || can("compras")) &&
                    create(mod.create, mod.label, "g-primary")}
                </div>
              </div>
              {section === "Configurações" && (
                <div className="g-panel">
                  <h2>Castro Gestão</h2>
                  <Install />
                  {pushKey && <PushAlerts publicKey={pushKey} />}
                  <p>
                    Baixe uma cópia dos registros para conferência. Guarde-a em
                    um local privado.
                  </p>
                  <button
                    onClick={() =>
                      download(
                        "castro-" + day + ".json",
                        JSON.stringify({ rows, version: ctx.version, history }),
                        "application/json",
                      )
                    }
                  >
                    Exportar registros e auditoria recente
                  </button>
                </div>
              )}
              {!log && !notices && (
                <Period
                  range={range}
                  set={(v) => {
                    setRange(v);
                    setPage(0);
                  }}
                />
              )}
              {(home || reports) && !notices && !query && (
                <Dashboard
                  rows={rows}
                  actor={actor}
                  range={range}
                  full={reports}
                  history={history}
                />
              )}
              {section === "Vendas" && (!tab || tab === "Venda") && (
                <div className="g-metrics">
                  <article className="g-tile">
                    <div>Total vendido</div>
                    <strong>{money(revenue)}</strong>
                    <small>Com os filtros aplicados</small>
                  </article>
                  <article className="g-tile">
                    <div>Vendas válidas</div>
                    <strong>{sales.length}</strong>
                    <small>Sem cancelamentos e devoluções</small>
                  </article>
                  <article className="g-tile">
                    <div>Ticket médio</div>
                    <strong>
                      {money(sales.length ? revenue / sales.length : 0)}
                    </strong>
                    <small>Por venda</small>
                  </article>
                  {can("custos") && (
                    <article className="g-tile">
                      <div>Resultado das vendas</div>
                      <strong>
                        {sales.some((x) => x.missingCost)
                          ? "Pendente"
                          : money(sum(sales, margin))}
                      </strong>
                      <small>
                        {sales.some((x) => x.missingCost)
                          ? "Há custos de aquisição pendentes"
                          : "Após custos, taxas e motoboy"}
                      </small>
                    </article>
                  )}
                </div>
              )}
              {log ? (
                <AuditTrail key={ctx.version} history={history} version={ctx.version} query={query} />
              ) : (
                <section className="g-panel g-list">
                  <div className="g-between">
                    <h2>
                      {home && !notices && !query
                        ? "Atividade recente"
                        : items.length + " registros"}
                    </h2>
                    {(!home || query) && <Export items={items} />}
                    {home && !query && !notices && (
                      <button
                        onClick={() =>
                          go(
                            can("venda")
                              ? "Vendas"
                              : can("assistencia")
                                ? "Assistência"
                                : "Estoque",
                          )
                        }
                      >
                        Ver histórico <ArrowRight size={14} />
                      </button>
                    )}
                  </div>
                  {!home && (
                    <>
                      <div className="g-tabs">
                        {tabs.length > 0 &&
                          ["", ...tabs].map((t) => (
                            <button
                              key={t}
                              className={t === tab ? "selected" : ""}
                              onClick={() => {
                                setTab(t);
                                setPage(0);
                              }}
                            >
                              {t || "Todos"}
                            </button>
                          ))}
                      </div>
                      <div className="g-filters">
                        {filter(
                          "Situação",
                          status,
                          setStatus,
                          base.map((x) => x.status),
                        )}
                        {base.some((x) => x.group) &&
                          filter(
                            "Categoria",
                            group,
                            setGroup,
                            base.map((x) => x.group),
                          )}
                        {(finance || reports || section === "Vendas") && (
                          <>
                            {filter(
                              "Pagamento",
                              method,
                              setMethod,
                              base.flatMap((r) => [
                                r.method,
                                ...(r.payments ?? []).map((x) => x.method),
                              ]),
                            )}
                            {filter(
                              "Conta",
                              account,
                              setAccount,
                              base.flatMap((r) => [
                                r.account,
                                ...(r.payments ?? []).map((x) => x.account),
                              ]),
                            )}
                          </>
                        )}
                        {filter(
                          "Responsável",
                          person,
                          setPerson,
                          base.map((x) => x.author),
                        )}
                        {finance && (
                          <select
                            aria-label="Data de referência"
                            value={basis}
                            onChange={(e) => {
                              setBasis(e.target.value);
                              setPage(0);
                            }}
                          >
                            <option>Competência</option>
                            <option>Vencimento</option>
                            <option>Liquidação</option>
                          </select>
                        )}
                        <button onClick={() => go(section)}>
                          Limpar filtros
                        </button>
                      </div>
                    </>
                  )}
                  {!items.length && (
                    <div className="g-placeholder">
                      <mod.icon />
                      <b>
                        {notices
                          ? "Sem pendências"
                          : "Nenhum registro encontrado"}
                      </b>
                      <small>
                        {query
                          ? "Tente outro termo."
                          : "Os registros desta área aparecerão aqui."}
                      </small>
                    </div>
                  )}
                  {items.slice(start, start + size).map((r) => (
                    <Row key={r.id} r={r} open={setDetail} notice={notices ? noticeReasons.get(r.id) : undefined} />
                  ))}
                  {items.length > size && (
                    <div className="g-between g-no-print">
                      <button
                        disabled={!page}
                        onClick={() => setPage(page - 1)}
                      >
                        Anterior
                      </button>
                      <small>
                        {page + 1} / {Math.ceil(items.length / size)}
                      </small>
                      <button
                        disabled={start + size >= items.length}
                        onClick={() => setPage(page + 1)}
                      >
                        Próxima
                      </button>
                    </div>
                  )}
                  {reports && (
                    <table className="g-print">
                      <tbody>
                        {reportRows(items).map((x) => (
                          <tr key={x.Código}>
                            <td>{x.Data}</td>
                            <td>{x.Tipo}</td>
                            <td>{x.Descrição}</td>
                            <td>{x.Situação}</td>
                            <td>{x.Valor}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </main>
      <nav className="g-bottom">
        {menu.slice(0, 4).map(nav)}
        <button onClick={() => setMobile(true)}>
          <Menu size={19} />
          Mais
        </button>
      </nav>
      {editing && (
        <Editor
          key={editing.action + current?.id}
          ctx={ctx}
          edit={editing}
          close={() => setEditing(undefined)}
        />
      )}
      {detail && (
        <Details
          ctx={ctx}
          r={detail}
          open={setDetail}
          close={() => setDetail(undefined)}
          edit={edit}
        />
      )}
    </div>
  );
}
