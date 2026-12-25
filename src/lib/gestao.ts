// Valores monetários são inteiros em centavos. Este módulo também roda nos testes sem Next.
export const roles = [
  "Proprietário",
  "Gerente",
  "Vendedor",
  "Técnico",
] as const;
export type Role = (typeof roles)[number];
export const permissions = [
  "venda",
  "estoque",
  "compras",
  "financeiro",
  "custos",
  "relatorios",
  "equipe",
  "assistencia",
  "entrega",
  "cancelar",
  "desconto",
  "clientes",
  "todasVendas",
] as const;
export type Permission = (typeof permissions)[number];
export const defaults: Record<Role, Permission[]> = {
  Proprietário: [...permissions],
  Gerente: [
    "venda",
    "estoque",
    "compras",
    "custos",
    "todasVendas",
    "assistencia",
    "entrega",
    "clientes",
    "cancelar",
  ],
  Vendedor: ["venda", "estoque", "entrega", "clientes"],
  Técnico: ["estoque", "assistencia", "clientes"],
};
export type Actor = {
  id: string;
  name: string;
  role: Role;
  grants: Permission[];
};
export const allowed = (a: Actor, p: Permission) =>
  a.role === "Proprietário" || (p !== "desconto" && a.grants.includes(p));
export const statuses = [
  "Disponível",
  "Reservado",
  "Em avaliação",
  "Em manutenção",
  "Aguardando peças",
  "Em garantia",
  "Uso interno",
  "Perda",
];
export const phases = [
  "Recebido",
  "Em diagnóstico",
  "Aguardando aprovação",
  "Aguardando peças",
  "Em manutenção",
  "Em testes",
  "Pronto para retirada",
  "Entregue",
  "Orçamento recusado",
  "Cancelado",
  "Retorno em garantia",
];
export const deliveryStates = [
  "Aguardando coleta",
  "Em transporte",
  "Entregue",
  "Cancelada",
  "Devolvida",
];
export const categories = [
  "Compra",
  "Peças",
  "Manutenção",
  "Aluguel",
  "Condomínio",
  "Energia",
  "Internet",
  "Salários",
  "Contabilidade",
  "Sistemas",
  "Marketing",
  "Comissões",
  "Transporte",
  "Limpeza",
  "Embalagens",
  "Outras",
];
export const methods = [
  "PIX",
  "Dinheiro",
  "Crédito",
  "Débito",
  "Transferência",
  "Boleto",
];
export const accounts = ["Caixa físico", "Banco", "Operadora"];
export const types = [
  "Estoque",
  "Pessoa",
  "Venda",
  "Orçamento",
  "Entrega",
  "Ordem",
  "Lançamento",
  "Custo",
  "Fechamento",
  "Configuração",
  "Usuário",
  "Movimento",
] as const;
export type Kind = (typeof types)[number];
export type Line = {
  id: string;
  name: string;
  qty: number;
  price: number;
  cost?: number;
};
export type Payment = {
  method: string;
  amount: number;
  account: string;
  date: string;
};
export type Entry = {
  saleId?: string;
  missingCost?: boolean;
  importedSlug?: string;
  id: string;
  type: Kind;
  name: string;
  date: string;
  created: string;
  by: string;
  author: string;
  status: string;
  origin?: string;
  person?: string;
  phone?: string;
  address?: string;
  email?: string;
  doc?: string;
  note?: string;
  group?: string;
  subcategory?: string;
  serial?: string;
  brand?: string;
  model?: string;
  specs?: string;
  battery?: string;
  accessories?: string;
  condition?: string;
  warranty?: string;
  warrantyUntil?: string;
  sku?: string;
  price?: number;
  qty?: number;
  original?: number;
  cost?: number;
  minimum?: number;
  amount?: number;
  actual?: number;
  balance?: number;
  direction?: number;
  due?: string;
  payments?: Payment[];
  method?: string;
  account?: string;
  recurrence?: string;
  lines?: Line[];
  trade?: string;
  credit?: number;
  discount?: number;
  fee?: number;
  freight?: number;
  courier?: number;
  technician?: string;
  diagnosis?: string;
  approval?: string;
  labor?: number;
  parts?: number;
  reason?: string;
  assigned?: string;
  role?: Role;
  grants?: Permission[];
  uid?: string;
  file?: string;
  processed?: boolean;
  closed?: string;
  internal?: boolean;
};
export type Audit = {
  id: string;
  at: string;
  actor: string;
  name: string;
  action: string;
  reason: string;
  changes: { before?: Entry; after: Entry }[];
};
export type State = { version: number; rows: Entry[]; history: Audit[] };
export type Fields = Record<string, string>;
export const today = (date = new Date()) =>
  date.toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
export const money = (n = 0) =>
  (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const sum = <T>(list: T[], value: (v: T) => number) =>
  list.reduce((total, v) => total + value(v), 0);
export const paid = (r: Entry) => sum(r.payments ?? [], (x) => x.amount);
export const pending = (r: Entry) =>
  ["Cancelado", "Estornado", "Pago", "Recebido"].includes(r.status)
    ? 0
    : Math.max(0, (r.amount ?? 0) - paid(r));

export function dueNotice(row: Entry, day: string, horizon: string) {
  if (row.type === "Lançamento" && row.due && pending(row) > 0 && row.due <= horizon) {
    if (row.due < day) return "Título vencido";
    return row.direction === 1 ? "Recebimento próximo" : "Pagamento próximo";
  }
  if ((row.type === "Venda" || (row.type === "Ordem" && row.status !== "Orçamento recusado")) &&
    active(row) && row.warrantyUntil && row.warrantyUntil >= day && row.warrantyUntil <= horizon) {
    return "Garantia perto do vencimento";
  }
}
export const margin = (r: Entry) =>
  (r.amount ?? 0) - (r.cost ?? 0) - (r.fee ?? 0) - (r.courier ?? 0);
export function paymentTerms(
  rows: Entry[],
  method: string,
  base: number,
  parts = 1,
  terminal = "",
  pass = false,
) {
  const matching = rows.filter(
    (r) => r.type === "Configuração" && r.group === "Taxa" && r.name === method,
  );
  const specific = matching.find(
    (r) => (r.subcategory ?? "") === terminal && r.qty === parts,
  );
  const general = matching.find((r) => !r.subcategory && !r.qty);
  const rate = (specific ?? (terminal ? undefined : general))?.amount ?? 0;
  const valid = (!terminal || !!specific) && (!pass || rate < 10000);
  const feeFor = (value: number) => Math.round((value * rate) / 10000);
  let total = base;
  if (pass && valid && base > 0 && rate > 0) {
    total = Math.round((base * 10000) / (10000 - rate));
    while (total > base && total - 1 - feeFor(total - 1) >= base) total--;
  }
  const fee = feeFor(total);
  return { total, fee, rate, valid, net: total - fee };
}

export function equipmentSale(rows: Entry[], unit: Entry) {
  if (
    unit.status !== "Vendido" ||
    unit.qty !== 0 ||
    !["Notebook", "Monitor"].includes(unit.group ?? "")
  )
    return;
  return rows.find(
    (r) =>
      r.type === "Venda" &&
      active(r) &&
      r.lines?.some((l) => l.id === unit.id && l.qty === 1),
  );
}
export function equipmentServiceHistory(rows: Entry[], equipment: Entry) {
  if (equipment.type !== "Estoque" && equipment.type !== "Ordem") return [];
  const normalize = (value?: string) => value?.trim().toLowerCase() ?? "";
  const unitId = equipment.type === "Estoque" ? equipment.id : equipment.origin;
  const serial = normalize(equipment.serial);
  const customer = normalize(equipment.type === "Estoque"
    ? equipmentSale(rows, equipment)?.person : equipment.person);
  return rows.filter((row) =>
    row.type === "Ordem" && row.id !== equipment.id &&
    ((unitId && row.origin === unitId) ||
      (!row.origin && serial && customer && customer !== "loja" &&
        normalize(row.serial) === serial && normalize(row.person) === customer)),
  ).sort((a, b) => b.date.localeCompare(a.date) || b.created.localeCompare(a.created));
}
export const active = (r: Entry) =>
  !["Cancelado", "Estornado", "Devolvido"].includes(r.status);
export const accountBalance = (rows: Entry[], account: string, day: string) =>
  sum(
    rows.filter((r) => r.type === "Lançamento"),
    (r) =>
      (r.direction ?? 0) *
      sum(
        (r.payments ?? []).filter(
          (p) => p.date <= day && (!account || p.account === account),
        ),
        (p) => p.amount,
      ),
  );
export const asPrice = (s = "") =>
  Math.round(Number(s.replace(",", ".")) * 100);
export function dateOffset(day: string, months: number) {
  const d = new Date(day + "T12:00:00Z"),
    n = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months + 1);
  d.setUTCDate(0);
  d.setUTCDate(Math.min(n, d.getUTCDate()));
  return d.toISOString().slice(0, 10);
}
export function availability(rows: Entry[]) {
  const out: Record<string, boolean> = {};
  for (const r of rows)
    if (r.type === "Estoque" && r.sku)
      out[r.sku] =
        out[r.sku] === true || (r.status === "Disponível" && !!r.qty);
  return out;
}
export function actorFor(
  rows: Entry[],
  uid: string,
  owner: string,
): Actor | null {
  if (uid && uid === owner)
    return {
      id: uid,
      name: "Proprietário",
      role: "Proprietário",
      grants: defaults.Proprietário,
    };
  const r = rows.find(
    (x) => x.type === "Usuário" && x.uid === uid && x.status === "Ativo",
  );
  return r?.role
    ? {
        id: uid,
        name: r.name,
        role: r.role,
        grants: r.grants ?? defaults[r.role],
      }
    : null;
}
export function visible(state: State, a: Actor): State {
  if (a.role === "Proprietário") return state;
  const can = (p: Permission) => allowed(a, p);
  const rows: Entry[] = [];
  for (const r of state.rows) {
    switch (r.type) {
      case "Usuário":
        if (can("assistencia") && r.status === "Ativo")
          rows.push({
            id: r.id,
            type: r.type,
            uid: r.uid,
            name: r.name,
            by: "",
            author: "",
            date: "",
            created: "",
            status: r.status,
          });
        continue;
      case "Configuração":
        if (
          !["Conta", "Pagamento"].includes(r.group ?? "") &&
          !can("financeiro") &&
          !(r.group === "Taxa" && can("venda"))
        )
          continue;
        break;
      case "Lançamento":
      case "Fechamento":
        if (!can("financeiro")) continue;
        break;
      case "Custo":
      case "Movimento":
        if (!can("custos")) continue;
        break;
      case "Ordem":
        if (
          !can("assistencia") ||
          (a.role === "Técnico" && r.assigned !== a.id)
        )
          continue;
        break;
      case "Pessoa":
        if (!can("clientes") || (r.group === "Fornecedor" && !can("compras")))
          continue;
        break;
      case "Estoque":
        if (!can("estoque")) continue;
        if (!can("custos")) {
          rows.push({
            id: r.id,
            type: r.type,
            name: r.name,
            brand: r.brand,
            model: r.model,
            serial: r.serial,
            group: r.group,
            specs: r.specs,
            price: r.price,
            qty: r.qty,
            status: r.status,
            date: r.date,
            created: r.created,
            author: "",
            by: "",
            sku: r.sku,
            assigned: r.assigned,
          });
          continue;
        }
        break;
      case "Entrega":
        if (!can("entrega") || (!can("todasVendas") && r.by !== a.id)) continue;
        break;
      case "Venda":
      case "Orçamento":
        if (!can("venda") || (!can("todasVendas") && r.by !== a.id)) continue;
        break;
    }
    const row = structuredClone(r);
    if (!can("custos")) {
      delete row.missingCost;
      delete row.cost;
      delete row.fee;
      delete row.minimum;
      delete row.original;
      row.lines?.forEach((l) => delete l.cost);
    }
    rows.push(row);
  }
  return { version: state.version, rows, history: [] };
}
export class BusinessError extends Error {}
export function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new BusinessError(message);
}
export type CatalogUnit = Pick<
  Entry,
  "brand" | "specs" | "battery" | "warranty" | "condition" | "accessories"
> & {
  name: string;
  sku: string;
  price: number;
  group: "Notebook" | "Monitor";
};
export function unlinked(rows: Entry[], slug: string) {
  return !rows.some(
    (r) => r.type === "Estoque" && (r.sku === slug || r.importedSlug === slug),
  );
}
export function operate(
  state: State,
  a: Actor,
  action: string,
  f: Fields,
  request: string,
  now = new Date(),
  catalog: CatalogUnit[] = [],
): State {
  const day = today(now),
    at = now.toISOString();
  const can = (p: Permission) => allowed(a, p);
  const requireRight = (p: Permission) =>
    check(can(p), "Acesso não autorizado.");
  const owner = () =>
    check(
      a.role === "Proprietário",
      "Apenas o proprietário pode executar esta ação.",
    );
  const text = (key: string, required = false) => {
    const v = f[key]?.trim() ?? "";
    check(
      v.length <= 2000 && (!required || v),
      "Confira os campos obrigatórios.",
    );
    return v;
  };
  const choice = (key: string, values: readonly string[]) => {
    const v = text(key, true);
    check(values.includes(v), "Opção inválida.");
    return v;
  };
  const date = (key: string, fallback = day) => {
    const v = text(key) || fallback;
    check(
      /^\d{4}-\d\d-\d\d$/.test(v) &&
        Number.isFinite(Date.parse(v)) &&
        new Date(v).toISOString().startsWith(v),
      "Data inválida.",
    );
    return v;
  };
  const num = (key: string, min = 0, max = 99999999) => {
    const s = text(key) || "0";
    check(
      /^\d{1,8}([.,]\d{1,2})?$/.test(s) &&
        asPrice(s) >= min &&
        asPrice(s) <= max * 100,
      "Confira o valor de " + key + ".",
    );
    return asPrice(s);
  };
  const count = (key: string, max = 1000) => {
    const n = Number(text(key) || 1);
    check(Number.isInteger(n) && n >= 1 && n <= max, "Quantidade inválida.");
    return n;
  };
  const dateOf = date("date"),
    due = date("due", dateOf),
    note = text("note"),
    person = text("person"),
    reason = text("reason");
  const warrantyEnd = (start: string) => {
    if (!text("warrantyUntil")) return undefined;
    const end = date("warrantyUntil");
    check(end >= start, "O vencimento da garantia deve ser igual ou posterior à data do registro.");
    return end;
  };
  const before = state.rows,
    rows = structuredClone(before),
    added: Entry[] = [];
  const find = (id: string, type: Kind) => {
    const r = rows.find((x) => x.id === id && x.type === type);
    check(r, "Registro indisponível.");
    return r;
  };
  const target = (type: Kind) => find(text("id", true), type);
  const put = (
    type: Kind,
    name: string,
    status: string,
    props: Partial<Entry> = {},
  ) => {
    const r: Entry = {
      id: crypto.randomUUID(),
      type,
      name,
      status,
      date: dateOf,
      created: at,
      by: a.id,
      author: a.name,
      ...props,
    };
    rows.push(r);
    added.push(r);
    return r;
  };
  const configured = (base: string[], group: string) => [
    ...base,
    ...rows
      .filter((r) => r.type === "Configuração" && r.group === group)
      .map((r) => r.name),
  ];
  const banks = configured(accounts, "Conta"),
    ways = configured(methods, "Pagamento");
  const account = (k = "account") => choice(k, banks);
  const method = (k = "method") => choice(k, ways);
  function settle(
    r: Entry,
    value: number,
    m: string,
    bank: string,
    when: string,
    finish = false,
  ) {
    check(
      when <= day &&
        value > 0 &&
        pending(r) > 0 &&
        (value <= pending(r) || finish),
      "Confira a data e o saldo pendente.",
    );
    check(
      !rows.some(
        (x) => x.type === "Fechamento" && x.account === bank && x.date >= when,
      ),
      "Caixa fechado para essa data.",
    );
    r.payments = [
      ...(r.payments ?? []),
      { amount: value, method: m, account: bank, date: when },
    ];
    r.actual = paid(r);
    r.status =
      finish || pending(r) === 0
        ? r.direction === 1
          ? "Recebido"
          : "Pago"
        : "Parcial";
    if (finish) r.balance = r.actual - (r.amount ?? 0);
  }
  function post(
    name: string,
    amount: number,
    direction: number,
    group: string,
    origin: string,
    props: Partial<Entry> = {},
  ) {
    check(Number.isSafeInteger(amount) && amount > 0, "Valor inválido.");
    return put("Lançamento", name, "Pendente", {
      amount,
      direction,
      group,
      origin,
      due,
      payments: [],
      person,
      ...props,
    });
  }
  function expense(name: string, value: number, group: string, origin: string) {
    const r = post(name, value, -1, group, origin, {
      account: account(),
      method: method(),
    });
    if (f.paid) settle(r, value, method(), account(), date("paidDate", dateOf));
    return r;
  }
  function stock(
    name: string,
    cost: number,
    qty: number,
    origin = "",
    trade = false,
  ) {
    const key = (field: string) => text(trade ? "trade" + field : field);
    const serial = key("serial");
    check(
      !serial ||
        !rows.some(
          (x) =>
            x.type === "Estoque" &&
            x.serial?.toUpperCase() === serial.toUpperCase() &&
            !["Vendido", "Devolvido"].includes(x.status),
        ),
      "Número de série já cadastrado.",
    );
    const group = trade
      ? "Notebook"
      : choice("group", ["Notebook", "Monitor", "Peça", "Acessório", "Outro"]);
    check(
      qty === 1 || (!serial && group !== "Notebook" && group !== "Monitor"),
      "Cadastre uma unidade por equipamento ou número de série.",
    );
    return put(
      "Estoque",
      name,
      trade ? "Em avaliação" : choice("status", statuses),
      {
        group,
        origin,
        original: cost,
        cost,
        qty,
        serial,
        person,
        brand: key("brand"),
        model: key("model"),
        specs: key("specs"),
        note: key("note"),
        condition: key("condition"),
        battery: key("battery"),
        accessories: key("accessories"),
        warranty: key("warranty"),
        sku: trade ? "" : text("sku"),
        price: trade ? 0 : num("price"),
        minimum: trade ? 0 : num("minimum"),
      },
    );
  }
  function lower(r: Entry, qty: number, origin: string, status = "Vendido") {
    check(
      r.status === "Disponível" && r.qty && r.qty >= qty,
      "Estoque indisponível ou insuficiente.",
    );
    r.qty -= qty;
    if (!r.qty) r.status = status;
    put("Movimento", r.name, status, {
      origin,
      sku: r.id,
      qty,
      amount: (r.cost ?? 0) * qty,
    });
  }
  function reversal(r: Entry) {
    check(active(r) && !r.reason, "Movimentação já revertida.");
    r.status = paid(r) ? "Estornado" : "Cancelado";
    r.reason = reason;
    for (const p of r.payments ?? []) {
      const back = post(
        "Estorno · " + r.name,
        p.amount,
        -r.direction!,
        "Estorno",
        r.id,
        { date: day, due: day, reason },
      );
      settle(back, p.amount, p.method, p.account, day);
    }
  }
  switch (action) {
    case "importar": {
      owner();
      for (const entry of catalog) {
        if (!unlinked(rows, entry.sku)) continue;
        check(
          Number.isSafeInteger(entry.price) && entry.price > 0,
          "Preço inválido no catálogo.",
        );
        const unit = put("Estoque", entry.name, "Disponível", {
          ...entry,
          importedSlug: entry.sku,
          qty: 1,
          missingCost: true,
        });
        put("Movimento", unit.name, "Saldo inicial", {
          origin: unit.id,
          qty: 1,
          note: "Entrada pelo catálogo, sem movimentação de caixa.",
        });
      }
      check(added.length, "Todos os anúncios selecionados já possuem vínculo.");
      break;
    }
    case "aquisicao": {
      requireRight("compras");
      const unit = target("Estoque");
      check(unit.missingCost, "O custo de aquisição já foi informado.");
      const original = num("cost", 1);
      unit.original = original;
      unit.cost = (unit.cost ?? 0) + original;
      unit.person = person;
      unit.missingCost = false;
      put("Movimento", unit.name, "Custo inicial", {
        origin: unit.id,
        amount: original,
        person,
        note,
      });
      for (const sale of rows) {
        if (
          !sale.missingCost ||
          !sale.lines ||
          !["Venda", "Orçamento"].includes(sale.type)
        )
          continue;
        const line = sale.lines.find((l) => l.id === unit.id);
        if (!line) continue;
        line.cost = (line.cost ?? 0) + original;
        sale.cost = (sale.cost ?? 0) + original * line.qty;
        sale.missingCost = sale.lines.some(
          (l) => find(l.id, "Estoque").missingCost,
        );
      }
      break;
    }
    case "pessoa": {
      requireRight("clientes");
      const group = choice("group", ["Cliente", "Fornecedor", "Motoboy"]);
      if (group === "Fornecedor") requireRight("compras");
      const info = {
        name: text("name", true),
        group,
        phone: text("phone"),
        doc: text("doc"),
        address: text("address"),
        email: text("email"),
        note,
      };
      if (f.id) {
        const r = target("Pessoa");
        check(r.group === group, "Mantenha o tipo de cadastro.");
        Object.assign(r, info);
      } else put("Pessoa", info.name, "Ativo", info);
      break;
    }
    case "usuario": {
      owner();
      const uid = text("uid", true),
        role = choice("role", roles.slice(1)) as Role;
      check(
        /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(uid) && uid !== a.id,
        "Informe o UUID de outro usuário do Supabase Auth.",
      );
      const existing = rows.find((r) => r.type === "Usuário" && r.uid === uid);
      check(
        existing ? existing.id === f.id : !f.id,
        "Confira a conta selecionada.",
      );
      const grants = permissions.filter((p) => p !== "desconto" && !!f["allow-" + p]);
      check(
        role === "Gerente" || grants.every((p) => defaults[role].includes(p)),
        "Permissões incompatíveis com a função.",
      );
      check(
        !grants.includes("compras") || grants.includes("custos"),
        "Compras exige acesso aos custos.",
      );
      const item =
        existing ??
        put("Usuário", text("name", true), "Ativo", {
          uid,
          email: text("email"),
        });
      Object.assign(item, {
        name: text("name", true),
        role,
        grants,
        status: choice("status", ["Ativo", "Inativo"]),
      });
      break;
    }
    case "config": {
      owner();
      const group = choice("group", [
        "Conta",
        "Pagamento",
        "Categoria",
        "Empresa",
        "Taxa",
      ]);
      const name = text("name", true);
      const terminal = group === "Taxa" ? text("terminal") : "";
      const installments =
        group === "Taxa" && f.installments
          ? count("installments", 12)
          : undefined;
      check(
        !terminal || installments,
        "Informe o número de parcelas da maquininha.",
      );
      const item =
        rows.find(
          (r) =>
            r.type === "Configuração" &&
            r.group === group &&
            (group === "Empresa" || r.name === name) &&
            (group !== "Taxa" ||
              ((r.subcategory ?? "") === terminal && r.qty === installments)),
        ) ?? put("Configuração", name, "Ativo", { group });
      Object.assign(item, {
        name,
        note,
        phone: text("phone"),
        address: text("address"),
        doc: text("doc"),
        amount: num("rate", 0, 100),
        subcategory: terminal || undefined,
        qty: installments,
      });
      break;
    }
    case "compra": {
      requireRight("compras");
      const qty = count("qty"),
        cost = num("cost");
      check(dateOf <= day && person, "Informe fornecedor e data de aquisição.");
      const existing = f.legacy === "on";
      check(cost > 0 || existing, "Informe o custo da compra.");
      const unit = stock(text("name", true), cost, qty);
      if (!existing)
        expense("Compra · " + unit.name, cost * qty, "Compra", unit.id);
      put("Movimento", unit.name, existing ? "Saldo inicial" : "Compra", {
        origin: unit.id,
        qty,
        amount: cost * qty,
      });
      break;
    }
    case "status": {
      const unit = target("Estoque"),
        status = choice("status", statuses);
      check(
        unit.qty &&
          unit.status !== "Perda" &&
          !rows.some(
            (x) =>
              x.type === "Ordem" &&
              x.internal &&
              x.origin === unit.id &&
              !x.closed,
          ),
        "Unidade indisponível ou com manutenção aberta.",
      );
      if (!can("compras")) {
        requireRight("venda");
        requireRight("estoque");
        check(
          unit.status === "Disponível" && status === "Reservado" && person,
          "Reserva inválida.",
        );
      } else {
        unit.price = num("price");
        unit.minimum = num("minimum");
        unit.sku = text("sku");
      }
      check(
        status !== "Disponível" || unit.price! > 0 || unit.group === "Peça",
        "Informe o preço de venda.",
      );
      unit.status = status;
      unit.assigned = status === "Reservado" ? text("person", true) : "";
      put("Movimento", unit.name, status, { origin: unit.id, person, note });
      break;
    }
    case "custo": {
      requireRight("compras");
      const unit = target("Estoque");
      const sale = equipmentSale(rows, unit);
      if (sale) {
        requireRight("todasVendas");
        check(
          dateOf >= sale.date && dateOf <= day,
          "Use uma data entre a venda e hoje.",
        );
      }
      check(
        sale || (unit.qty === 1 && !["Vendido", "Perda"].includes(unit.status)),
        "Selecione uma unidade em estoque ou um equipamento com venda ativa.",
      );
      const part = f.part ? find(f.part, "Estoque") : null;
      const qty = part ? count("qty") : 1,
        value = part ? (part.cost ?? 0) * qty : num("amount", 1);
      check(
        !part || (part.group === "Peça" && part.id !== unit.id && value > 0),
        "Selecione uma peça com custo cadastrado.",
      );
      const cost = put("Custo", text("name", true), "Incorporado", {
        saleId: sale?.id,
        amount: value,
        origin: unit.id,
        person,
        note,
        sku: part?.id,
        qty,
      });
      if (part) lower(part, qty, cost.id, "Utilizada");
      else expense(unit.name + " · " + cost.name, value, "Manutenção", cost.id);
      unit.cost = (unit.cost ?? 0) + value;
      // The original line keeps its cost at checkout, even after later repairs.
      if (sale) sale.cost = (sale.cost ?? 0) + value;
      break;
    }
    case "lancamento": {
      requireRight("financeiro");
      const direction =
        choice("direction", ["Entrada", "Saída"]) === "Entrada" ? 1 : -1;
      const amount = num("amount", 1),
        repeat = count("repeat", 60);
      const name = text("name", true),
        group = text("group", true);
      for (let i = 0; i < repeat; i++) {
        const r = post(name, amount, direction, group, request, {
          note,
          person,
          subcategory: text("subcategory"),
          account: account(),
          method: method(),
          date: dateOffset(dateOf, i),
          due: dateOffset(due, i),
          recurrence: text("recurrence"),
        });
        if (i === 0 && f.paid)
          settle(
            r,
            num("actual") || amount,
            method(),
            account(),
            date("paidDate", day),
            true,
          );
      }
      break;
    }
    case "baixar": {
      requireRight("financeiro");
      const r = target("Lançamento");
      check(
        !["Pago", "Recebido"].includes(r.status),
        "Lançamento já liquidado.",
      );
      settle(
        r,
        num("amount", 1),
        method(),
        account(),
        dateOf,
        !!f.finish &&
          r.direction === -1 &&
          !["Compra", "Manutenção", "Entrega", "Taxas"].includes(r.group ?? ""),
      );
      break;
    }
    case "transferir": {
      requireRight("financeiro");
      const from = account(),
        to = account("destination"),
        value = num("amount", 1);
      check(from !== to, "Escolha contas diferentes.");
      for (const [bank, dir] of [
        [from, -1],
        [to, 1],
      ] as const) {
        const r = post(
          from + " → " + to,
          value,
          dir,
          "Transferência",
          request,
          { note },
        );
        settle(r, value, "Transferência", bank, dateOf);
      }
      break;
    }
    case "fechar": {
      requireRight("financeiro");
      const bank = account();
      check(
        dateOf <= day &&
          !rows.some(
            (r) =>
              r.type === "Fechamento" && r.account === bank && r.date >= dateOf,
          ),
        "Data já fechada ou futura.",
      );
      const expected = accountBalance(rows, bank, dateOf),
        actual = num("actual");
      check(expected === actual || note, "Justifique a diferença do caixa.");
      const prev = new Date(dateOf + "T12:00:00Z");
      prev.setUTCDate(prev.getUTCDate() - 1);
      put("Fechamento", bank, "Fechado", {
        original: accountBalance(rows, bank, today(prev)),
        account: bank,
        amount: expected,
        actual,
        balance: actual - expected,
        note,
      });
      break;
    }

    case "venda":
    case "orcamento": {
      requireRight("venda");
      requireRight("estoque");
      const quote = action === "orcamento";
      check(person && dateOf <= day, "Informe o cliente e uma data válida.");
      const lines: Line[] = [];
      for (const key of Object.keys(f).filter(
        (k) => k.startsWith("line-") && f[k],
      )) {
        const item = find(key.slice(5), "Estoque"),
          qty = count(key);
        check(
          item.price &&
            item.qty &&
            item.qty >= qty &&
            (item.status === "Disponível" ||
              (item.status === "Reservado" && item.assigned === person)),
          "Confira a disponibilidade e o preço de " + item.name + ".",
        );
        lines.push({
          id: item.id,
          name: item.name,
          qty,
          price: item.price,
          cost: item.cost,
        });
      }
      check(lines.length > 0, "Inclua um produto.");
      const subtotal = sum(lines, (l) => l.price * l.qty),
        discount = num("discount"),
        freight = num("freight"),
        courier = num("courier");
      if (discount) check(can("desconto"), "Só o proprietário pode aplicar descontos.");
      check(
        discount < subtotal &&
          subtotal - discount >=
            sum(lines, (l) => (find(l.id, "Estoque").minimum ?? 0) * l.qty),
        "Desconto abaixo do preço mínimo autorizado.",
      );
      const amount = subtotal - discount + freight,
        credit = f.trade ? num("credit", 1) : 0;
      check(credit <= amount, "Crédito de troca superior ao valor da venda.");
      const sale = put(
        quote ? "Orçamento" : "Venda",
        person,
        quote ? "Aberto" : "Concluída",
        {
          person,
          phone: text("phone"),
          doc: text("doc"),
          lines,
          note,
          amount,
          discount,
          cost: sum(lines, (l) => (l.cost ?? 0) * l.qty),
          missingCost: lines.some((l) => find(l.id, "Estoque").missingCost),
          credit,
          courier,
          freight,
          fee: 0,
          warranty: text("warranty"),
          warrantyUntil: quote ? undefined : warrantyEnd(dateOf),
          due,
        },
      );
      if (quote) break;
      if (f.quote) {
        const q = find(f.quote, "Orçamento");
        check(
          q.status === "Aberto" && (q.by === a.id || can("todasVendas")),
          "Orçamento indisponível.",
        );
        q.status = "Convertido";
        sale.origin = q.id;
      }
      for (const line of lines) {
        const item = find(line.id, "Estoque");
        if (item.status === "Reservado") {
          item.status = "Disponível";
          item.assigned = "";
        }
        lower(item, line.qty, sale.id);
      }
      if (credit)
        sale.trade = stock(
          text("tradeName", true),
          credit,
          1,
          sale.id,
          true,
        ).id;
      const payments: Payment[] = [];
      let principal = 0;
      let surcharge = 0;
      for (let i = 0; i < 6; i++) {
        const base = num("pay" + i);
        if (!base) continue;
        principal += base;
        const m = method("method" + i),
          bank = account("account" + i),
          when = date("due" + i, dateOf),
          n = count("parts" + i, 48);
        const terms = paymentTerms(
          rows,
          m,
          base,
          n,
          text("terminal" + i),
          f["pass" + i] === "on",
        );
        check(
          terms.valid,
          "Confira a taxa cadastrada para esta forma e número de parcelas.",
        );
        const { total: value, fee } = terms;
        check(
          n <= value && Number.isSafeInteger(value) && value <= 9999999900,
          "Valor ou parcelas inválidos.",
        );
        surcharge += value - base;
        sale.fee = (sale.fee ?? 0) + fee;
        for (let k = 0; k < n; k++) {
          const split = (total: number) =>
            Math.floor(total / n) + (k < total % n ? 1 : 0);
          const part = split(value),
            dt = dateOffset(when, k);
          const name =
            "Venda " +
            sale.id.slice(0, 8) +
            " · " +
            person +
            " · " +
            m +
            " " +
            (k + 1) +
            "/" +
            n;
          const r = post(name, part, 1, "Venda", sale.id, {
            due: dt,
            method: m,
            account: bank,
          });
          if (dt <= day) settle(r, part, m, bank, dt);
          if (split(fee)) {
            const t = post("Taxa · " + name, split(fee), -1, "Taxas", sale.id, {
              due: dt,
              method: m,
              account: bank,
            });
            if (dt <= day) settle(t, t.amount!, m, bank, dt);
          }
          payments.push({ amount: part, account: bank, method: m, date: dt });
        }
      }
      check(
        principal + credit === amount,
        "A soma dos pagamentos e da troca deve corresponder ao total.",
      );
      sale.amount = amount + surcharge;
      sale.payments = payments;
      if (courier || freight || f.address) {
        requireRight("entrega");
        const delivery = put(
          "Entrega",
          text("driver", true),
          deliveryStates[0],
          {
            origin: sale.id,
            person,
            address: text("address", true),
            phone: text("driverPhone"),
            amount: courier,
            freight,
            note: text("deliveryNote"),
            due: date("deliveryDate"),
            assigned: text("responsible"),
          },
        );
        if (courier)
          post(
            "Motoboy · " + delivery.name + " · " + person,
            courier,
            -1,
            "Entrega",
            sale.id,
            { person: delivery.name, due: delivery.due },
          );
      }
      break;
    }
    case "entrega": {
      requireRight("entrega");
      const r = target("Entrega");
      check(
        (r.by === a.id || can("todasVendas")) &&
          active(find(r.origin!, "Venda")),
        "Entrega indisponível.",
      );
      r.status = choice("status", deliveryStates);
      r.note = note;
      break;
    }
    case "ordem": {
      requireRight("assistencia");
      const unit = f.unit ? find(f.unit, "Estoque") : null;
      if (unit) {
        requireRight("compras");
        check(
          unit.qty === 1 &&
            !rows.some(
              (x) => x.type === "Ordem" && !x.closed && x.origin === unit.id,
            ),
          "Há uma OS aberta ou equipamento indisponível.",
        );
        unit.status = "Em manutenção";
      }
      const assigned = a.role === "Técnico" ? a.id : text("assigned");
      const r = put("Ordem", unit?.name || text("name", true), phases[0], {
        person: unit ? "Loja" : text("person", true),
        phone: text("phone"),
        origin: unit?.id,
        internal: !!unit,
        serial: unit?.serial || text("serial"),
        condition: text("condition"),
        accessories: text("accessories"),
        assigned,
        note: text("note", true),
        diagnosis: text("diagnosis"),
        due,
        warranty: text("warranty"),
        warrantyUntil: warrantyEnd(dateOf),
        labor: num("labor"),
        parts: num("parts"),
      });
      r.amount = r.labor! + r.parts!;
      break;
    }
    case "etapa": {
      requireRight("assistencia");
      const r = target("Ordem");
      check(
        a.role !== "Técnico" || r.assigned === a.id,
        "Ordem não atribuída.",
      );
      const status = choice("status", phases);
      if (Object.hasOwn(f, "warrantyUntil")) r.warrantyUntil = warrantyEnd(r.date);
      check(
        !r.closed ||
          (status === "Retorno em garantia" && r.status === "Entregue"),
        "Ordem encerrada.",
      );
      if (!r.processed) {
        r.labor = num("labor");
        r.parts = num("parts");
        r.amount = r.labor + r.parts;
      }
      r.approval = text("approval") || r.approval;
      r.diagnosis = text("diagnosis") || r.diagnosis;
      r.status = status;
      r.closed = undefined;
      if (note) r.note += "\n" + day + " · " + a.name + " · " + note;
      if (f.part) {
        const part = find(f.part, "Estoque"),
          qty = count("qty");
        check(
          part.group === "Peça" &&
            !["Cancelado", "Orçamento recusado"].includes(status),
          "Peça ou etapa inválida.",
        );
        const value = (part.cost ?? 0) * qty;
        lower(part, qty, r.id, "Utilizada");
        r.cost = (r.cost ?? 0) + value;
        if (r.internal) {
          const unit = find(r.origin!, "Estoque");
          unit.cost = (unit.cost ?? 0) + value;
          put("Custo", part.name, "Incorporado", {
            origin: unit.id,
            amount: value,
            qty,
            sku: part.id,
            note: "OS " + r.id,
          });
        }
        r.note += "\n" + qty + " × " + part.name;
      }
      if (r.internal) {
        const unit = find(r.origin!, "Estoque");
        check(unit.qty === 1, "Unidade indisponível.");
        unit.status = status === "Aguardando peças" ? status : "Em manutenção";
        if (status === "Entregue") {
          check(
            f.tested === "on" && unit.price,
            "Confirme os testes e o preço antes de liberar.",
          );
          unit.status = "Disponível";
        } else if (["Cancelado", "Orçamento recusado"].includes(status))
          unit.status = "Em avaliação";
      } else if (status === "Entregue" && !r.processed) {
        if (r.amount) {
          check(r.approval, "Registre a aprovação do orçamento.");
          post(
            "OS " + r.id.slice(0, 8) + " · " + r.name,
            r.amount,
            1,
            "Serviço",
            r.id,
            { person: r.person, due: day },
          );
        }
        r.processed = true;
      }
      if (["Entregue", "Cancelado", "Orçamento recusado"].includes(status))
        r.closed = at;
      break;
    }
    case "cancelar": {
      requireRight("cancelar");
      check(reason, "Informe o motivo.");
      const r = rows.find((x) => x.id === f.id);
      check(r && active(r), "Registro já cancelado.");
      if (r.type === "Venda") {
        check(can("todasVendas") || r.by === a.id, "Venda indisponível.");
        if (r.trade) {
          const trade = find(r.trade, "Estoque");
          check(
            trade.qty === 1 &&
              trade.cost === trade.original &&
              !rows.some(
                (x) => x.type === "Ordem" && x.origin === trade.id && !x.closed,
              ),
            "Resolva o destino da troca antes de estornar.",
          );
          trade.status = "Devolvido";
          trade.qty = 0;
        }
        for (const l of r.lines ?? []) {
          const stock = find(l.id, "Estoque");
          stock.qty = (stock.qty ?? 0) + l.qty;
          stock.status = "Disponível";
          put("Movimento", stock.name, "Devolução", {
            origin: r.id,
            qty: l.qty,
            sku: stock.id,
            reason,
          });
        }
        for (const child of [...rows].filter((x) => x.origin === r.id)) {
          if (child.type === "Lançamento") reversal(child);
          if (child.type === "Entrega") child.status = "Cancelada";
        }
        r.status = f.return ? "Devolvido" : "Cancelado";
        r.reason = reason;
      } else if (r.type === "Custo") {
        requireRight("compras");
        const unit = find(r.origin!, "Estoque");
        const sale = equipmentSale(rows, unit);
        if (sale && r.saleId === sale.id) {
          requireRight("todasVendas");
          sale.cost = sale.cost! - r.amount!;
        } else check(unit.qty === 1, "Unidade indisponível.");
        unit.cost = unit.cost! - r.amount!;
        if (r.sku) {
          const part = find(r.sku, "Estoque");
          part.qty! += r.qty!;
          part.status = "Disponível";
        }
        for (const x of rows.filter(
          (x) => x.type === "Lançamento" && x.origin === r.id,
        ))
          reversal(x);
        r.status = "Estornado";
        r.reason = reason;
      } else if (r.type === "Orçamento") {
        check(
          r.status === "Aberto" && (r.by === a.id || can("todasVendas")),
          "Orçamento indisponível.",
        );
        r.status = "Cancelado";
        r.reason = reason;
      } else {
        requireRight("financeiro");
        check(
          r.type === "Lançamento" &&
            !r.reason &&
            !rows.some((x) => x.id === r.origin),
          "Estorne a operação de origem.",
        );
        if (r.group === "Transferência")
          for (const x of rows.filter((x) => x.origin === r.origin))
            reversal(x);
        else reversal(r);
      }
      break;
    }
    default:
      throw new BusinessError("Operação desconhecida.");
  }
  if (f.file) {
    const dest = added[0] ?? rows.find((r) => r.id === f.id);
    check(
      dest && /^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/.test(f.file),
      "Arquivo inválido.",
    );
    dest.file = f.file;
  }
  const originals = new Map(before.map((r) => [r.id, r]));
  const changes = rows
    .filter((r) => JSON.stringify(r) !== JSON.stringify(originals.get(r.id)))
    .map((after) => ({ before: originals.get(after.id), after }));
  check(changes.length, "Nenhuma alteração para salvar.");
  return {
    version: state.version + 1,
    rows,
    history: [
      { id: request, at, actor: a.id, name: a.name, action, reason, changes },
      ...state.history,
    ],
  };
}
