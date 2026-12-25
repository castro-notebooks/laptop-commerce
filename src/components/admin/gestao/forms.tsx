"use client";
import { useState, type FormEvent } from "react";
import { useOnline } from "./use-online";
import { useDialog } from "./use-dialog";
import { useRouter } from "next/navigation";
import {
  X,
  Plus,
  Trash2,
  ScanLine,
  ShoppingBag,
  ArrowRightLeft,
} from "lucide-react";
import {
  allowed,
  defaults,
  roles,
  permissions,
  phases,
  deliveryStates,
  statuses,
  categories,
  methods,
  accounts,
  asPrice,
  accountBalance,
  paymentTerms,
  money,
  paid,
  pending,
  today,
  sum,
  type Actor,
  type Entry,
  type Role,
  type Permission,
} from "@/lib/gestao";
import { transact, factor } from "@/app/gerenciar/operations";

export const titles: Record<string, string> = {
  pessoa: "Cadastro",
  compra: "Entrada no estoque",
  rapida: "Entrada rápida de notebook",
  importar: "Importar do catálogo",
  aquisicao: "Informar custo de aquisição",
  status: "Atualizar unidade",
  custo: "Adicionar custo",
  lancamento: "Lançamento financeiro",
  transferir: "Transferir entre contas",
  baixar: "Liquidar lançamento",
  fechar: "Fechar caixa",
  venda: "Nova venda",
  orcamento: "Novo orçamento",
  cancelar: "Estornar ou cancelar",
  entrega: "Atualizar entrega",
  ordem: "Abrir ordem de serviço",
  etapa: "Andamento da OS",
  config: "Nova configuração",
  usuario: "Acesso do colaborador",
  mfa: "Verificação em duas etapas",
};
export type Listing = {
  slug: string;
  name: string;
  price: number;
  brand: string;
  hidden: boolean;
  importable: boolean;
};
export type Context = {
  actor: Actor;
  rows: Entry[];
  version: number;
  listings: Listing[];
  local: boolean;
};
export type Edit = { action: string; row?: Entry; group?: string };
type Options = (string | [string, string])[];
export function Input({
  name,
  label,
  options,
  value,
  required = false,
  type = "text",
  list,
  wide = false,
  onChange,
  max,
  min,
  placeholder,
  step,
}: {
  name: string;
  label: string;
  options?: Options;
  value?: string | number;
  required?: boolean;
  type?: string;
  list?: string;
  wide?: boolean;
  onChange?: (s: string) => void;
  max?: string | number;
  min?: string | number;
  placeholder?: string;
  step?: number;
}) {
  const attrs = {
    name,
    required,
    defaultValue: value,
    onChange: (e: { target: { value: string } }) => onChange?.(e.target.value),
  };
  return (
    <label className={wide ? "g-wide" : ""}>
      <span>
        {label}
        {required ? " *" : ""}
      </span>
      {options ? (
        <select {...attrs}>
          {options.map((opt) => {
            const [v, t] = typeof opt === "string" ? [opt, opt] : opt;
            return (
              <option key={v} value={v}>
                {t}
              </option>
            );
          })}
        </select>
      ) : type === "textarea" ? (
        <textarea {...attrs} rows={3} maxLength={2000} />
      ) : (
        <input
          {...attrs}
          type={type}
          min={min}
          max={max}
          step={step}
          list={list}
          placeholder={placeholder}
          inputMode={type === "number" ? "decimal" : undefined}
        />
      )}
    </label>
  );
}
function Check({
  name,
  label,
  checked = false,
  onChange,
}: {
  name: string;
  label: string;
  checked?: boolean;
  onChange?: (v: boolean) => void;
}) {
  return (
    <label className="g-check">
      <input
        type="checkbox"
        name={name}
        defaultChecked={checked}
        onChange={(e) => onChange?.(e.target.checked)}
      />
      {label}
    </label>
  );
}
function Access({ r, local }: { r?: Entry; local: boolean }) {
  const [link, setLink] = useState(false);
  const [role, set] = useState<Role>(r?.role ?? "Vendedor");
  const labels: Record<Permission, string> = {
    venda: "Vender",
    estoque: "Consultar estoque",
    compras: "Compras e custos",
    financeiro: "Fluxo de caixa completo",
    custos: "Custos e margens",
    relatorios: "Relatórios",
    equipe: "Equipe",
    assistencia: "Assistência",
    entrega: "Entregas",
    cancelar: "Cancelar vendas",
    desconto: "Aplicar descontos",
    clientes: "Cadastros",
    todasVendas: "Vendas da equipe",
  };
  return (
    <>
      {r ? (
        <>
          <input name="uid" type="hidden" value={r.uid} />
          <p className="g-wide">
            {r.email || r.uid} · Desativar o acesso bloqueia novas consultas e
            operações.
          </p>
        </>
      ) : (
        <>
          {!local && (
            <Check
              name="link"
              label="Vincular conta já criada no Supabase"
              onChange={setLink}
            />
          )}
          {link ? (
            <Input name="uid" label="UUID do usuário" required wide />
          ) : (
            <>
              <p className="g-wide">
                {local
                  ? "Conta de teste neste computador. Use uma senha exclusiva de pelo menos 12 caracteres."
                  : "O colaborador receberá um convite por e-mail para definir a senha."}
              </p>
              <Input
                name="email"
                type="email"
                label="E-mail do colaborador"
                required
                wide
              />
              {local && (
                <label className="g-wide">
                  Senha de teste
                  <input
                    name="localPassword"
                    type="password"
                    autoComplete="new-password"
                    minLength={12}
                    maxLength={128}
                    required
                  />
                </label>
              )}
            </>
          )}
        </>
      )}
      <Input name="name" label="Nome" value={r?.name} required />
      <Input
        name="status"
        label="Acesso"
        value={r?.status}
        options={["Ativo", "Inativo"]}
      />
      <Input
        name="role"
        label="Função"
        value={role}
        options={roles.slice(1)}
        onChange={(v) => set(v as Role)}
      />
      <div key={role} className="g-wide g-fields">
        {(role === "Gerente" ? permissions : defaults[role])
          .filter((permission) => permission !== "desconto")
          .filter((k) => k !== "equipe")
          .map((k) => (
            <Check
              key={k}
              name={"allow-" + k}
              label={labels[k]}
              checked={(role === r?.role ? r.grants : defaults[role])?.includes(
                k,
              )}
            />
          ))}
      </div>
    </>
  );
}
function Security() {
  const [key, setKey] = useState<{ id: string; secret: string }>(),
    [message, setMessage] = useState(""),
    [code, setCode] = useState("");
  async function run() {
    try {
      const result = await factor(key?.id, code);
      if (!result) throw Error();
      setKey(result);
      setMessage(
        result.id
          ? ""
          : "Autenticador ativado. Guarde seu acesso com segurança.",
      );
    } catch {
      setMessage("Não foi possível confirmar. Confira o código e a conta.");
    }
  }
  return (
    <div className="g-wide">
      <p>
        Use um aplicativo autenticador para gerar um código de acesso a cada
        login.
      </p>
      {key?.secret && (
        <>
          <p>Cadastre a chave manualmente no autenticador.</p>
          <code>{key.secret}</code>
          <Input name="otp" label="Código de seis dígitos" onChange={setCode} />
        </>
      )}
      {key?.id !== "" && (
        <button type="button" className="g-primary" onClick={run}>
          {key ? "Validar código" : "Configurar autenticador"}
        </button>
      )}
      <p role="status">{message}</p>
    </div>
  );
}
async function compress(file: File) {
  if (!file.type.startsWith("image/")) return file;
  const bitmap = await createImageBitmap(file),
    canvas = document.createElement("canvas"),
    ratio = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  canvas.width = bitmap.width * ratio;
  canvas.height = bitmap.height * ratio;
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.78),
  );
  return blob ? new File([blob], "foto.jpg", { type: blob.type }) : file;
}
function Scanner({ onRead }: { onRead: (v: string) => void }) {
  const [message, set] = useState("");
  async function scan(file?: File) {
    if (!file) return;
    try {
      const Reader = (
        window as unknown as {
          BarcodeDetector: new () => {
            detect: (b: ImageBitmap) => Promise<{ rawValue: string }[]>;
          };
        }
      ).BarcodeDetector;
      if (!Reader) throw Error();
      const img = await createImageBitmap(file);
      const [code] = await new Reader().detect(img);
      img.close();
      if (!code) throw Error();
      onRead(code.rawValue);
      set("");
    } catch {
      set("Leitura indisponível. Digite o código.");
    }
  }
  return (
    <label className="g-scan">
      <ScanLine size={18} /> Ler código
      <input
        type="file"
        hidden
        capture="environment"
        accept="image/*"
        onChange={(e) => scan(e.target.files?.[0])}
      />
      {message}
    </label>
  );
}
const cents = (n?: number) => (n === undefined ? "" : (n / 100).toFixed(2));
export function Editor({
  ctx,
  edit,
  close: onDismiss,
}: {
  ctx: Context;
  edit: Edit;
  close: () => void;
}) {
  const { actor, rows, version, listings } = ctx,
    { action, row: r } = edit;
  const can = (p: Permission) => allowed(actor, p);
  const { ref: dialog, close } = useDialog(onDismiss);
  const router = useRouter();
  const online = useOnline();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [request] = useState(() => crypto.randomUUID());
  const [values, setValues] = useState<Record<string, string>>({
    person: r?.person ?? "",
    discount: cents(r?.discount),
    courier: cents(r?.courier),
    freight: cents(r?.freight),
  });
  const watch = (name: string) => (s: string | boolean) =>
    setValues((prev) => ({
      ...prev,
      [name]: s === true ? "on" : s === false ? "" : s,
    }));
  const [lines, setLines] = useState<Record<string, number>>(() =>
    Object.fromEntries(r?.lines?.map((l) => [l.id, l.qty]) ?? []),
  );
  const [search, setSearch] = useState(""),
    [payments, setPayments] = useState(1);
  const [kind, setKind] = useState(edit.group ?? "Cliente");
  const [repair, setRepair] = useState("");
  const choices = (base: string[], group: string) =>
    Array.from(
      new Set([
        ...base,
        ...rows
          .filter((x) => x.type === "Configuração" && x.group === group)
          .map((x) => x.name),
      ]),
    );
  const banks = choices(accounts, "Conta"),
    ways = choices(methods, "Pagamento");
  const stock = rows.filter((x) => x.type === "Estoque" && x.qty);
  const parts = stock.filter(
    (x) => x.group === "Peça" && x.status === "Disponível",
  );
  const day = today(),
    isSale = action === "venda",
    isQuote = action === "orcamento";
  const listingOptions: Options = [
    ["", "Somente estoque interno"],
    ...listings.map((l): [string, string] => [
      l.slug,
      (l.hidden ? "Oculto · " : "") + l.name,
    ]),
  ];
  const selected = listings.find((l) => l.slug === values.sku);
  const val = (k: string) => asPrice(values[k] || "0");
  const cart = stock.filter((i) => lines[i.id]);
  const subtotal = sum(cart, (i) => i.price! * lines[i.id]);
  const amount = subtotal - val("discount") + val("freight");
  const rest = amount - (values.trade ? val("credit") : 0);
  const lastAmount =
    rest -
    Array.from({ length: payments - 1 }, (_, i) => val("pay" + i)).reduce(
      (a, b) => a + b,
      0,
    );
  const terminals = Array.from(
    new Set(
      rows
        .filter((r) => r.group === "Taxa" && r.subcategory)
        .map((r) => r.subcategory!),
    ),
  );
  const baseFor = (i: number) =>
    i === payments - 1 ? lastAmount : val("pay" + i);
  const termsFor = (i: number, parts = Number(values["parts" + i] || 1)) =>
    paymentTerms(
      rows,
      values["method" + i] || ways[0],
      baseFor(i),
      parts,
      values["terminal" + i],
      !!values["pass" + i],
    );
  const surcharge = sum(
    Array.from({ length: payments }, (_, i) => i),
    (i) => termsFor(i).total - baseFor(i),
  );
  const fees = sum(
    Array.from({ length: payments }, (_, i) => i),
    (i) => termsFor(i).fee,
  );
  const purchaseCost = sum(cart, (x) => (x.cost ?? 0) * lines[x.id]);
  const contribution =
    amount + surcharge - purchaseCost - fees - val("courier");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || dialog.current?.inert || action === "mfa") return;
    if (!navigator.onLine) {
      setError("Sem conexão. Aguarde para confirmar.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const form = new FormData(e.currentTarget);
      const file = form.get("file");
      if (file instanceof File && file.size)
        form.set("file", await compress(file));
      const result = await transact(
        action === "rapida" ? "compra" : action,
        version,
        request,
        form,
      );
      if (!result.ok) {
        setError(result.message ?? "Confira os dados.");
        return;
      }
      router.refresh();
      close();
    } catch {
      setError(
        "Não foi possível confirmar. Confira o histórico antes de reenviar.",
      );
    } finally {
      setBusy(false);
    }
  }
  const input = (
    name: string,
    label: string,
    value?: string,
    required = false,
    list?: string,
  ) => (
    <Input {...{ name, label, value, required, list }} onChange={watch(name)} />
  );
  const price = (
    name: string,
    label: string,
    value?: number,
    required = false,
  ) => (
    <Input
      {...{ name, label, required }}
      value={cents(value)}
      type="number"
      min={0}
      max={99999999}
      step={0.01}
      onChange={watch(name)}
    />
  );
  const date = (name: string, label: string, value = day) => (
    <Input
      {...{ name, label, value }}
      type="date"
      required
      onChange={watch(name)}
    />
  );
  const quantity = (name = "qty", label = "Quantidade", max = 1000) => (
    <Input
      {...{ name, label, max }}
      type="number"
      min={1}
      step={1}
      value={1}
      onChange={watch(name)}
      required
    />
  );
  const comment = (
    name = "note",
    label = "Observações",
    value = "",
    required = false,
  ) => <Input {...{ name, label, value, required }} type="textarea" wide />;
  const payment = (n = "") => (
    <>
      <Input
        name={"method" + n}
        label="Forma de pagamento"
        options={ways}
        value={r?.method}
        onChange={watch("method" + n)}
      />
      <Input
        name={"account" + n}
        label="Conta"
        options={banks}
        value={r?.account ?? "Banco"}
        onChange={watch("account" + n)}
      />
    </>
  );
  const receipt = (
    <>
      {payment()}
      {date("due", "Vencimento")}
      <Check name="paid" label="Já liquidado" onChange={watch("paid")} />
      {values.paid && date("paidDate", "Data efetiva")}
    </>
  );
  const unitFields = (prefix = "") => (
    <>
      {input(prefix + "brand", "Marca", prefix ? "" : selected?.brand)}
      {input(prefix + "model", "Modelo")}
      {input(prefix + "serial", "Nº de série")}
      {input(prefix + "condition", "Conservação")}
      {input(prefix + "battery", "Bateria")}
      {input(prefix + "accessories", "Acessórios")}
      {input(prefix + "warranty", "Garantia")}
      {comment(prefix + "specs", "Especificações")}
    </>
  );
  const partPicker = (
    <>
      <Input
        name="part"
        label="Peça do estoque"
        options={[
          ["", "Sem baixa de peça"],
          ...parts.map((p): [string, string] => [
            p.id,
            p.name + " · " + p.qty + " disponíveis",
          ]),
        ]}
        onChange={watch("part")}
      />
      {values.part && quantity()}
    </>
  );
  return (
    <dialog
      ref={dialog}
      className="g-dialog"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit}>
        <header>
          <div>
            <small>CASTRO GESTÃO</small>
            <h2>{titles[action]}</h2>
          </div>
          <button
            type="button"
            aria-label="Fechar"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        </header>
        <div className="g-fields g-body">
          {r && (
            <>
              <input type="hidden" name="id" value={r.id} />
              <p className="g-wide g-info">
                {r.name} · #{r.id.slice(0, 8)}
              </p>
            </>
          )}
          {["Cliente", "Fornecedor", "Motoboy"].map((g) => (
            <datalist id={g} key={g}>
              {rows
                .filter((x) => x.type === "Pessoa" && x.group === g)
                .map((x) => (
                  <option value={x.name} key={x.id}>
                    {x.phone}
                  </option>
                ))}
            </datalist>
          ))}
          {action === "importar" && (
            <>
              <p className="g-wide g-info">
                Confirme uma unidade por anúncio selecionado. O estoque inicial
                não altera o caixa. Você poderá informar o custo de compra
                depois.
              </p>
              {listings
                .filter((l) => l.importable)
                .map((l) => (
                  <label className="g-wide g-check" key={l.slug}>
                    <input
                      type="checkbox"
                      name="listing"
                      defaultChecked
                      value={l.slug}
                    />
                    {l.name} · {money(l.price)}
                  </label>
                ))}
            </>
          )}
          {action === "aquisicao" && (
            <>
              <p className="g-wide g-info">
                Informe apenas o preço original de compra. As peças já lançadas
                serão somadas automaticamente. Este registro não gera saída no
                caixa.
              </p>
              {price("cost", "Custo original (R$)", undefined, true)}
              {input("person", "Fornecedor", undefined, false, "Fornecedor")}
              {comment()}
            </>
          )}
          {action === "usuario" && <Access r={r} local={ctx.local} />}
          {action === "mfa" && <Security />}
          {action === "config" && (
            <>
              <Input
                name="group"
                label="Configuração"
                options={["Conta", "Pagamento", "Categoria", "Empresa", "Taxa"]}
                onChange={watch("group")}
              />
              {values.group === "Taxa" ? (
                <>
                  <Input
                    name="name"
                    label="Forma de pagamento"
                    options={ways}
                  />
                  {input("terminal", "Maquininha (opcional)")}
                  <Input
                    name="installments"
                    label="Número de parcelas (opcional)"
                    type="number"
                    min={1}
                    max={12}
                    step={1}
                  />
                  <Input
                    name="rate"
                    label="Taxa (%)"
                    type="number"
                    step={0.01}
                    min={0}
                    max={100}
                    required
                  />
                </>
              ) : (
                input("name", "Nome", undefined, true)
              )}
              {values.group === "Empresa" && (
                <>
                  {input("doc", "CNPJ")}
                  {input("phone", "Telefone")}
                  {input("address", "Endereço")}
                </>
              )}
              {comment()}
            </>
          )}
          {action === "pessoa" && (
            <>
              <Input
                name="group"
                label="Tipo"
                options={
                  r
                    ? [r.group!]
                    : can("compras")
                      ? ["Cliente", "Fornecedor", "Motoboy"]
                      : ["Cliente", "Motoboy"]
                }
                value={r?.group ?? kind}
                onChange={setKind}
              />
              {input("name", "Nome", r?.name, true)}
              {input("phone", "Telefone", r?.phone)}
              {input("doc", "CPF ou CNPJ", r?.doc)}
              {input("email", "E-mail", r?.email)}
              {input("address", "Endereço", r?.address)}
              {comment("note", "Observações", r?.note)}
            </>
          )}
          {action === "rapida" && (
            <>
              <input type="hidden" name="group" value="Notebook" />
              <input type="hidden" name="status" value="Disponível" />
              <Input
                name="name"
                label="Marca e modelo"
                placeholder="Ex. Dell Inspiron 15 3520"
                required
                wide
              />
              <Input
                name="specs"
                label="Configuração"
                placeholder="Ex. i5 12ª geração, 16 GB, SSD 512 GB"
                wide
              />
              {price("cost", "Custo de compra (R$)", undefined, true)}
              {price("price", "Preço de venda (R$)", undefined, true)}
              {input(
                "person",
                "Fornecedor ou vendedor",
                undefined,
                true,
                "Fornecedor",
              )}
              <Input
                name="condition"
                label="Conservação"
                options={["Seminovo", "Novo", "Usado", "Recondicionado"]}
              />
              {payment()}
              <Check
                name="paid"
                label="Compra já paga"
                onChange={watch("paid")}
              />
              {!values.paid && date("due", "Vencimento")}
              <details className="g-wide g-more">
                <summary>Série, garantia e outros dados</summary>
                <div className="g-fields">
                  {input("serial", "Nº de série")}
                  {input("warranty", "Garantia")}
                  {input("battery", "Bateria")}
                  {input("accessories", "Acessórios")}
                  {price("minimum", "Preço mínimo (R$)")}
                  {comment()}
                </div>
              </details>
              <p className="g-wide g-info">
                Uma unidade ficará disponível no PDV.{" "}
                {values.paid
                  ? "O valor sairá da conta selecionada hoje."
                  : "A compra ficará em contas a pagar."}{" "}
                Para registrar uma troca, use Nova venda.
              </p>
            </>
          )}
          {action === "compra" && (
            <>
              <Input
                name="sku"
                label="Vincular anúncio da loja"
                options={listingOptions}
                onChange={watch("sku")}
                wide
              />
              <div className="g-wide g-fields" key={values.sku}>
                {input("name", "Equipamento ou produto", selected?.name, true)}
                <Input
                  name="group"
                  label="Tipo"
                  options={[
                    "Notebook",
                    "Monitor",
                    "Peça",
                    "Acessório",
                    "Outro",
                  ]}
                  onChange={watch("group")}
                />
                {date("date", "Data da aquisição")}
                {input("person", "Fornecedor", undefined, true, "Fornecedor")}
                {quantity()}
                {price("cost", "Custo unitário (R$)", undefined, true)}
                {price("price", "Preço de venda (R$)", selected?.price, true)}
                {price("minimum", "Preço mínimo (R$)")}
                <Input name="status" label="Situação" options={statuses} />
                {unitFields()}
                {comment()}
              </div>
              <Check
                name="legacy"
                label="Saldo inicial, sem nova saída no caixa"
                onChange={watch("legacy")}
              />
              {!values.legacy && receipt}
            </>
          )}
          {action === "status" && (
            <>
              <Input
                name="status"
                label="Situação"
                options={can("compras") ? statuses : ["Reservado"]}
                value={can("compras") ? r?.status : "Reservado"}
              />
              {input(
                "person",
                "Cliente da reserva",
                r?.assigned,
                false,
                "Cliente",
              )}
              {can("compras") && (
                <>
                  {price("price", "Preço de venda", r?.price, true)}
                  {price("minimum", "Preço mínimo", r?.minimum)}
                  <Input
                    name="sku"
                    label="Anúncio vinculado"
                    options={listingOptions}
                    value={r?.sku}
                  />
                </>
              )}
              {comment()}
            </>
          )}
          {action === "custo" && (
            <>
              {r?.status === "Vendido" && (
                <p className="g-wide g-info">
                  Equipamento vendido. O custo será descontado do resultado da
                  venda original, sem alterar o preço cobrado do cliente.
                </p>
              )}
              <div
                className="g-wide g-tabs g-repairs"
                role="group"
                aria-label="Atalhos de reparo"
              >
                {[
                  "Bateria",
                  "SSD",
                  "Memória",
                  "Tela",
                  "Teclado",
                  "Carregador",
                  "Placa-mãe",
                  "Limpeza e revisão",
                  "Mão de obra",
                  "Outro",
                ].map((label) => (
                  <button
                    type="button"
                    key={label}
                    className={label === repair ? "selected" : ""}
                    onClick={() => setRepair(label === "Outro" ? "" : label)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <label>
                Descrição do custo *
                <input
                  name="name"
                  value={repair}
                  onChange={(e) => setRepair(e.target.value)}
                  required
                  maxLength={2000}
                />
              </label>
              {date("date", "Competência")}
              {partPicker}
              {!values.part && (
                <>
                  {price("amount", "Valor (R$)", undefined, true)}
                  {input(
                    "person",
                    "Fornecedor",
                    undefined,
                    false,
                    "Fornecedor",
                  )}
                  {receipt}
                </>
              )}
              {comment()}
              <p className="g-wide g-info">
                {values.part
                  ? "O custo da peça será incorporado sem nova saída no caixa."
                  : "O valor será incorporado ao custo e lançado uma única vez no financeiro."}
              </p>
            </>
          )}
          {action === "lancamento" && (
            <>
              <Input
                name="direction"
                label="Movimento"
                options={["Saída", "Entrada"]}
                value={edit.group}
              />
              {input("name", "Descrição individual", undefined, true)}
              {price("amount", "Valor previsto (R$)", undefined, true)}
              {input(
                "person",
                "Cliente ou fornecedor",
                undefined,
                false,
                "Fornecedor",
              )}
              <Input
                name="group"
                label="Categoria"
                options={choices(
                  [...categories, "Receita", "Serviços", "Saldo inicial"],
                  "Categoria",
                )}
              />
              {input("subcategory", "Subcategoria")}
              <Input
                name="recurrence"
                label="Natureza"
                options={["Variável", "Fixa", "Eventual"]}
              />
              {quantity("repeat", "Meses a gerar", 60)}
              {date("date", "Competência")}
              {receipt}
              {values.paid && price("actual", "Valor realizado da 1ª parcela")}
              {comment()}
            </>
          )}
          {action === "transferir" && (
            <>
              <Input name="account" label="Origem" options={banks} />
              <Input
                name="destination"
                label="Destino"
                options={banks}
                value="Banco"
              />
              {price("amount", "Valor (R$)", undefined, true)}
              {date("date", "Data")}
              {comment()}
            </>
          )}
          {action === "fechar" && (
            <>
              <Input
                name="account"
                label="Conta"
                options={banks}
                onChange={watch("account")}
              />
              {date("date", "Data do fechamento")}
              {price("actual", "Saldo conferido (R$)", undefined, true)}
              <p>
                Esperado{" "}
                <strong>
                  {money(
                    accountBalance(
                      rows,
                      values.account || banks[0],
                      values.date || day,
                    ),
                  )}
                </strong>
              </p>
              {comment("note", "Justificativa de divergência")}
            </>
          )}
          {action === "baixar" && r && (
            <>
              {price("amount", "Valor realizado", pending(r), true)}
              {date("date", "Data efetiva")}
              {payment()}
              {r.direction === -1 && (
                <Check
                  name="finish"
                  label="Encerrar mesmo com diferença (despesa avulsa)"
                />
              )}
              <p className="g-wide">
                Já liquidado {money(paid(r))} · Pendente {money(pending(r))}
              </p>
            </>
          )}
          {action === "cancelar" && (
            <>
              {comment("reason", "Motivo do estorno ou cancelamento", "", true)}
              {r?.type === "Venda" && (
                <>
                  <Check name="return" label="Devolução integral" />
                  <p className="g-wide">
                    Os itens voltarão ao estoque e os pagamentos serão
                    estornados. Se houver troca, confirme que o equipamento será
                    devolvido ao cliente.
                  </p>
                </>
              )}
            </>
          )}
          {action === "entrega" && (
            <>
              <Input
                name="status"
                label="Etapa"
                options={deliveryStates}
                value={r?.status}
              />
              {comment("note", "Observações", r?.note)}
            </>
          )}
          {action === "ordem" && (
            <>
              {can("compras") && (
                <Input
                  name="unit"
                  label="Origem"
                  wide
                  options={[
                    ["", "Equipamento do cliente"],
                    ...stock
                      .filter((s) => s.qty === 1)
                      .map((s): [string, string] => [
                        s.id,
                        "Loja · " + s.name + " · " + s.id.slice(0, 8),
                      ]),
                  ]}
                  onChange={watch("unit")}
                />
              )}
              {!values.unit && (
                <>
                  {input("person", "Cliente", undefined, true, "Cliente")}
                  {input("phone", "Telefone")}
                  {input("name", "Marca e modelo", undefined, true)}
                  {input("serial", "Nº de série")}
                </>
              )}
              {input("condition", "Estado de entrada")}
              {input("accessories", "Acessórios")}
              {actor.role !== "Técnico" && (
                <Input
                  name="assigned"
                  label="Responsável"
                  options={[
                    ["", "Sem atribuição"],
                    [actor.id, actor.name],
                    ...rows
                      .filter(
                        (x) =>
                          x.type === "Usuário" &&
                          x.uid !== actor.id &&
                          x.status === "Ativo",
                      )
                      .map((x): [string, string] => [x.uid!, x.name]),
                  ]}
                />
              )}
              {date("due", "Previsão de entrega")}
              {input("warranty", "Garantia do serviço")}
              <Input name="warrantyUntil" label="Vencimento da garantia" type="date" />
              {comment("note", "Defeito relatado", "", true)}
            </>
          )}
          {action === "etapa" && (
            <>
              <Input name="warrantyUntil" label="Vencimento da garantia" type="date" value={r?.warrantyUntil} />
              <Input
                name="status"
                label="Etapa"
                options={
                  r?.closed
                    ? ["Retorno em garantia"]
                    : phases.filter((v) => v !== "Retorno em garantia")
                }
                value={r?.closed ? "Retorno em garantia" : r?.status}
              />
              {input("approval", "Aprovação do cliente", r?.approval)}
              {partPicker}
              {comment("note", "Atualização do serviço")}
              {r?.internal && (
                <Check
                  name="tested"
                  label="Testes concluídos para liberar a venda"
                />
              )}
            </>
          )}
          {["ordem", "etapa"].includes(action) && (
            <>
              {comment("diagnosis", "Diagnóstico", r?.diagnosis)}
              {!values.unit && !r?.internal && !r?.processed && (
                <>
                  {price("labor", "Mão de obra (R$)", r?.labor)}
                  {price("parts", "Peças cobradas (R$)", r?.parts)}
                </>
              )}
            </>
          )}

          {(isSale || isQuote) && (
            <>
              {r && <input type="hidden" name="quote" value={r.id} />}
              {input("person", "Cliente", r?.person, true, "Cliente")}
              {input("phone", "WhatsApp", r?.phone)}
              {isSale && (
                <label className="g-wide">
                  RG, CPF ou CNPJ para o recibo (opcional)
                  <input name="doc" maxLength={40} defaultValue={r?.doc} />
                </label>
              )}
              {date("date", "Data da venda")}
              {isQuote
                ? date("due", "Validade")
                : input("warranty", "Garantia", r?.warranty)}
              {isSale && <Input name="warrantyUntil" label="Vencimento da garantia" type="date" />}
              <section className="g-wide g-cart">
                <h3>
                  <ShoppingBag size={17} /> Itens da venda
                </h3>
                <div className="g-actions">
                  <input
                    aria-label="Buscar item"
                    placeholder="Modelo, código ou série"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  <Scanner onRead={setSearch} />
                </div>
                <div className="g-pick">
                  {stock
                    .filter(
                      (x) =>
                        (x.status === "Disponível" ||
                          (x.status === "Reservado" &&
                            x.assigned === values.person)) &&
                        x.price &&
                        !lines[x.id] &&
                        [x.name, x.serial, x.id]
                          .join(" ")
                          .toLowerCase()
                          .includes(search.toLowerCase()),
                    )
                    .map((x) => (
                      <button
                        key={x.id}
                        type="button"
                        onClick={() => {
                          setLines({ ...lines, [x.id]: 1 });
                          setSearch("");
                        }}
                      >
                        <Plus size={16} />
                        <span>
                          {x.name}
                          <small>{x.serial || x.id.slice(0, 8)}</small>
                        </span>
                        <b>{money(x.price)}</b>
                      </button>
                    ))}
                </div>
                {!cart.length && (
                  <p>
                    Selecione uma unidade disponível. Para uma reserva, informe
                    o nome do cliente.
                  </p>
                )}
                {cart.map((x) => (
                  <div key={x.id} className="g-line">
                    <span>{x.name}</span>
                    <input
                      name={"line-" + x.id}
                      aria-label={"Quantidade de " + x.name}
                      type="number"
                      min={1}
                      max={x.qty}
                      value={lines[x.id]}
                      onChange={(e) =>
                        setLines({ ...lines, [x.id]: Number(e.target.value) })
                      }
                    />
                    <b>{money(x.price! * lines[x.id])}</b>
                    <button
                      type="button"
                      aria-label="Remover item"
                      onClick={() => setLines({ ...lines, [x.id]: 0 })}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </section>
              {can("desconto") &&
                price("discount", "Desconto (R$)", r?.discount)}
              {can("entrega") && (
                <>
                  {price("freight", "Frete cobrado (R$)", r?.freight)}
                  {price("courier", "Custo do motoboy (R$)", r?.courier)}
                  {isSale && (
                    <Check
                      name="delivery"
                      label="Registrar entrega"
                      onChange={watch("delivery")}
                    />
                  )}
                  {isSale &&
                    (values.delivery ||
                      val("freight") > 0 ||
                      val("courier") > 0) && (
                      <>
                        {input("driver", "Motoboy", undefined, true, "Motoboy")}
                        {input("driverPhone", "Telefone do motoboy")}
                        {input(
                          "address",
                          "Endereço da entrega",
                          undefined,
                          true,
                        )}
                        {date("deliveryDate", "Data prevista")}
                        {input("responsible", "Quem paga o motoboy?")}
                        {input("deliveryNote", "Horário e instruções")}
                      </>
                    )}
                </>
              )}
              {isSale && (
                <>
                  <section className="g-wide g-cart">
                    <h3>
                      <ArrowRightLeft size={18} /> Troca
                    </h3>
                    <Check
                      name="trade"
                      label="Receber equipamento como parte do pagamento"
                      onChange={watch("trade")}
                    />
                    {values.trade && (
                      <div className="g-fields">
                        {input(
                          "tradeName",
                          "Equipamento recebido",
                          undefined,
                          true,
                        )}
                        {price(
                          "credit",
                          "Crédito da avaliação (R$)",
                          undefined,
                          true,
                        )}
                        {unitFields("trade")}
                        {comment("tradenote", "Laudo de avaliação")}
                      </div>
                    )}
                  </section>
                </>
              )}
              <div className="g-wide g-summary">
                <span>Total {money(amount)}</span>
                <span>Troca − {money(amount - rest)}</span>
                <strong>A pagar {money(rest + surcharge)}</strong>
              </div>
              {isSale && rest > 0 && (
                <>
                  {Array.from({ length: payments }, (_, i) => (
                    <section className="g-wide g-cart" key={i}>
                      <h3>Pagamento {i + 1}</h3>
                      <div className="g-fields">
                        {payment(String(i))}
                        {quantity(
                          "parts" + i,
                          "Parcelas mensais",
                          values["terminal" + i] ? 12 : 48,
                        )}
                        {date("due" + i, "Primeiro recebimento")}
                        {i === payments - 1 ? (
                          <label>
                            Saldo (R$)
                            <input
                              name={"pay" + i}
                              readOnly
                              value={cents(lastAmount)}
                            />
                          </label>
                        ) : (
                          price("pay" + i, "Valor base (R$)", undefined, true)
                        )}
                        {!!terminals.length && (
                          <Input
                            name={"terminal" + i}
                            label="Maquininha"
                            options={[["", "Taxa padrão"], ...terminals]}
                            onChange={watch("terminal" + i)}
                          />
                        )}
                        <Check
                          name={"pass" + i}
                          label="Repassar taxa ao cliente"
                          onChange={watch("pass" + i)}
                        />
                        {!termsFor(i).valid && (
                          <p className="g-wide">
                            Confira a taxa desta modalidade e quantidade de
                            parcelas.
                          </p>
                        )}
                        {baseFor(i) > 0 && (
                          <details className="g-wide">
                            <summary>Simular parcelamento de 1x a 12x</summary>
                            {Array.from({ length: 12 }, (_, p) => {
                              const n = p + 1;
                              const t = termsFor(i, n);
                              const installment = Math.floor(t.total / n);
                              const extra = t.total % n;
                              return (
                                <p key={n}>
                                  {n}x ·{" "}
                                  {t.valid
                                    ? `${extra ? `${extra} × ${money(installment + 1)} + ${n - extra} × ` : `${n} × `}${money(installment)} · Total ${money(t.total)} · Taxa ${t.rate / 100}% (${money(t.fee)}) · Líquido ${money(t.net)}`
                                    : "Taxa indisponível"}
                                </p>
                              );
                            })}
                          </details>
                        )}
                        {termsFor(i).valid && baseFor(i) > 0 && (
                          <p className="g-wide">
                            Cobrar {money(termsFor(i).total)} · Taxa{" "}
                            {money(termsFor(i).fee)} · Líquido{" "}
                            {money(termsFor(i).net)}
                          </p>
                        )}
                      </div>
                    </section>
                  ))}
                  <div className="g-wide g-actions">
                    {payments < 6 && (
                      <button
                        type="button"
                        onClick={() => setPayments(payments + 1)}
                      >
                        + Dividir pagamento
                      </button>
                    )}
                    {payments > 1 && (
                      <button
                        type="button"
                        onClick={() => setPayments(payments - 1)}
                      >
                        Remover último
                      </button>
                    )}
                  </div>
                </>
              )}
              {isSale &&
                can("custos") &&
                can("financeiro") &&
                cart.length > 0 && (
                  <section className="g-wide g-cart">
                    <h3>Resultado estimado da venda</h3>
                    {lastAmount < 0 || rest < 0 ? (
                      <p>Confira os pagamentos e o valor da troca.</p>
                    ) : cart.some((x) => x.missingCost) ? (
                      <p>
                        Informe os custos de aquisição pendentes para calcular a
                        margem.
                      </p>
                    ) : (
                      <>
                        <div className="g-stat">
                          Custo dos itens <b>{money(purchaseCost)}</b>
                        </div>
                        <div className="g-stat">
                          Taxas cadastradas <b>{money(fees)}</b>
                        </div>
                        <div className="g-stat">
                          Motoboy <b>{money(val("courier"))}</b>
                        </div>
                        <div className="g-stat">
                          Resultado{" "}
                          <b>
                            {money(contribution)}
                            {amount > 0 &&
                              " · " +
                                ((100 * contribution) / amount)
                                  .toFixed(2)
                                  .replace(".", ",") +
                                "%"}
                          </b>
                        </div>
                      </>
                    )}
                  </section>
                )}
              {comment("note", "Observações", r?.note)}
            </>
          )}
          {[
            "venda",
            "ordem",
            "etapa",
            "custo",
            "lancamento",
            "baixar",
            "compra",
            "entrega",
          ].includes(action) && (
            <label className="g-wide">
              Foto ou comprovante privado (até 900 KB após compressão)
              <input
                type="file"
                name="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
              />
            </label>
          )}
        </div>
        {error && (
          <p className="g-error" role="alert">
            {error}
          </p>
        )}
        <footer>
          <button type="button" disabled={busy} onClick={close}>
            Fechar
          </button>
          {action !== "mfa" && (
            <button className="g-primary" disabled={busy || !online} type="submit">
              {busy
                ? "Salvando…"
                : !online
                  ? "Aguardando conexão"
                  : isSale
                    ? "Finalizar venda"
                    : action === "cancelar"
                      ? "Confirmar estorno"
                      : "Salvar"}
            </button>
          )}
        </footer>
      </form>
    </dialog>
  );
}
