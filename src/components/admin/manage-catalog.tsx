"use client";

import Image from "next/image";
import {Laptop, Images, Plus} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { getProductSlug, type MetaListing, type Product, type ProductCategory, type ProductGalleryImage } from "@/data/products";
import { changeCatalogVisibility, saveCatalogProduct, logoutCatalog, moveCatalogProduct } from "@/app/gerenciar/actions";
import { matchesCatalogSearch, normalizeSearch, replaceCatalogQuery } from "@/lib/catalog-search";
import { compareCatalogOrder } from "@/lib/catalog-order";
import { useOnline } from "./gestao/use-online";
import { catalogPhotoCount, catalogPhotoDataLength, catalogPhotoSize } from "@/lib/catalog-photo-limits";

const profiles: { value: ProductCategory; label: string }[] = [
  { value: "estudo", label: "Estudo" },
  { value: "trabalho", label: "Trabalho" },
  { value: "gamer", label: "Jogos" },
];

function priceInput(price?: string) {
  return price ? (Number(price.replace(/\D/g, "")) / 100).toFixed(2) : "";
}

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

async function preparePhoto(file: File): Promise<ProductGalleryImage> {
  if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) {
    throw new Error("Escolha fotos JPG, PNG, WebP ou AVIF.");
  }

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error(`Não foi possível abrir a foto ${file.name}.`);
  });
  try {
    const scale = Math.min(1, catalogPhotoSize / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível preparar a foto.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.85, 0.75, 0.65, 0.55]) {
      const src = canvas.toDataURL("image/webp", quality);
      if (!src.startsWith("data:image/webp;")) {
        throw new Error("Este navegador não consegue salvar fotos em WebP. Atualize o navegador e tente novamente.");
      }
      if (src.length <= catalogPhotoDataLength) {
        return { src, width: canvas.width, height: canvas.height };
      }
    }
    throw new Error(`A foto ${file.name} excede o limite mesmo após a compressão. Selecione uma versão menor.`);
  } finally {
    bitmap.close();
  }
}

function Cover({product}:{product:Product}){
  return <div className="catalog-cover"><Image unoptimized src={product.image} alt="" width={72} height={58}/><div>{product.name.toLowerCase().includes(product.brand.toLowerCase()) ? product.name : product.brand+" "+product.name}<strong>{product.price}</strong></div></div>
}
export function ManageCatalog({ products, hiddenProducts, initialQuery, embedded=false, allowPositioning=false }: { embedded?:boolean; products: Product[]; hiddenProducts: Product[]; initialQuery: string; allowPositioning?: boolean }) {
  const online = useOnline();
  const [query, setQuery] = useState(initialQuery);
  const search = normalizeSearch(query.trim());
  const orderedProducts = allowPositioning ? [...products].sort(compareCatalogOrder) : products;
  const visibleProducts = orderedProducts
    .map((product, index) => ({ product, position: index + 1 }))
    .filter(({ product }) => matchesCatalogSearch(product, search));
  const visibleHiddenProducts = hiddenProducts.filter((product) => matchesCatalogSearch(product, search));
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const editing = products.find((product) => getProductSlug(product) === editingSlug);
  const [photos,setPhotos]=useState<string[]>([]);
  useEffect(()=>()=>photos.forEach(url=>URL.revokeObjectURL(url)),[photos]);
  const Root=embedded?"div":"main";
  const formPanel = useRef<HTMLElement>(null);
  const [publishToMeta, setPublishToMeta] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<string | null>(null);
  const [movingSlug, setMovingSlug] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function selectProduct(product?: Product) {
    formPanel.current?.querySelector("form")?.reset();
    setPhotos([]);
    setEditingSlug(product ? getProductSlug(product) : null);
    setPublishToMeta(Boolean(product?.metaListing));
    setPendingRemoval(null);
    setMessage("");
    setError("");
    if (product) formPanel.current?.scrollIntoView({ block: "start" });
  }

  async function submitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!navigator.onLine) {
      setError("Sem conexão. Aguarde para salvar o anúncio.");
      return;
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    const read = (field: string) => String(data.get(field) ?? "").trim();
    const lines = (field: string) => [...new Set(read(field).split("\n").map((line) => line.trim()).filter(Boolean))];

    setSaving(true);
    setMessage("");
    setError("");
    try {
      const brand = read("brand");
      const name = read("name");
      const description = read("description");
      const category = profiles.map(({ value }) => value).filter((value) => data.getAll("category").includes(value));
      if (!brand || !name || !description || !getProductSlug({ brand, name })) {
        throw new Error("Preencha marca, modelo e descrição.");
      }
      if (!category.length) throw new Error("Selecione pelo menos um tipo de uso.");

      const files = data.getAll("photos").filter((file): file is File => file instanceof File && file.size > 0);
      if ((!editing && !files.length) || files.length > catalogPhotoCount) throw new Error("Selecione de uma a seis fotos.");
      const photos: ProductGalleryImage[] = [];
      for (const file of files) photos.push(await preparePhoto(file));

      const failure = await saveCatalogProduct({
        brand: products.find((item) => item.brand.toLowerCase() === brand.toLowerCase())?.brand ?? brand,
        name,
        description,
        category,
        price: currency.format(Number(read("price"))),
        previousPrice: read("previousPrice") ? currency.format(Number(read("previousPrice"))) : "",
        tag: read("tag") || "Notebook",
        specs: editing
          ? lines("specifications")
          : ["processor", "ram", "storage", "screen", "graphics"].map(read).filter(Boolean),
        gallery: photos.length ? photos : undefined,
        metaListing: data.has("publishToMeta") ? {
          condition: read("metaCondition") as MetaListing["condition"],
          availability: read("metaAvailability") as MetaListing["availability"],
        } : undefined,
        homepageHighlight: data.has("homepageHighlight") ? { until: read("highlightUntil") } : undefined,
        details: {
          condition: read("condition"),
          battery: read("battery"),
          warranty: read("warranty"),
          note: read("note"),
          includedItems: lines("included"),
          installedSoftware: lines("software"),
          extraSpecs: lines("extraSpecs"),
        },
      }, editing ? getProductSlug(editing) : undefined);
      if (failure) throw new Error(failure);
      form.reset();
      setPhotos([]);
      setPublishToMeta(false);
      setEditingSlug(null);
      setMessage(editing ? `${name} atualizado no catálogo.` : `${name} publicado no catálogo.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível salvar o produto.");
    } finally {
      setSaving(false);
    }
  }

  async function changeVisibility(slug: string, restore: boolean, permanently = false) {
    if (!navigator.onLine) {
      setError("Sem conexão. Aguarde para alterar a publicação.");
      return;
    }
    setMessage("");
    setError("");
    try {
      const failure = await changeCatalogVisibility(slug, restore, permanently);
      if (failure) throw new Error(failure);
      if (editingSlug === slug) selectProduct();
      setPendingRemoval(null);
      setMessage(restore ? "Produto restaurado." : "Produto removido do catálogo.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível atualizar o catálogo.");
    }
  }

  async function submitPosition(event: FormEvent<HTMLFormElement>, slug: string) {
    event.preventDefault();
    if (!navigator.onLine) {
      setError("Sem conexão. Aguarde para mudar a posição.");
      return;
    }
    const position = Number(new FormData(event.currentTarget).get("position"));
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const failure = await moveCatalogProduct(slug, position);
      if (failure) throw new Error(failure);
      setMovingSlug(null);
      setMessage(`Produto movido para a posição ${position}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível mudar a posição.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Root className={embedded?"catalog-admin shop-editor":"catalog-admin product-detail-page"}>
      <div className="product-detail-shell">
        {!embedded && <Link className="product-detail-back" href="/#catalogo">← Voltar ao catálogo</Link>}
        <div className="admin-heading">
          <div>
            <h1>Catálogo de produtos</h1>
            <p>Cadastre um produto ou edite os anúncios da loja.</p>
          </div>
          {!embedded && <form action={logoutCatalog}>
            <button className="button admin-cancel-edit" type="submit">Sair da conta</button>
          </form>}
        </div>
        <div className="admin-feedback" role="status">{message}</div>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <div className="admin-grid">
          <section className="product-detail-panel admin-editor" ref={formPanel}>
            <h2><Laptop size={22}/>{editing ? "Editar notebook" : "Novo notebook"}</h2>
            <form key={editingSlug ?? "new"} className="admin-form" onSubmit={submitProduct}>
              {embedded && !editing && <small>Ao publicar um anúncio disponível, uma unidade entra no estoque sem alterar o caixa. Informe o custo de aquisição em Estoque.</small>}
              <label className="catalog-upload"><span><Images size={17}/> Fotos do produto</span>
                <small>{editing?"Escolha novas fotos para substituir as atuais. ":""}Até 6 imagens. A primeira será a capa.</small>
                <div className="catalog-preview">{(photos.length?photos:editing?.gallery?.map(p=>p.src)??[]).map((src,i)=><Image key={i} unoptimized src={src} width={69} height={54} alt={i?"Foto "+(i+1):"Capa"}/>)}</div>
                <input name="photos" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple required={!editing} disabled={saving} onChange={(event) => {
                  const files = Array.from(event.target.files ?? []);
                  event.target.setCustomValidity(files.length > catalogPhotoCount ? `Selecione até ${catalogPhotoCount} fotos.` : "");
                  setPhotos(files.slice(0, catalogPhotoCount).map((file) => URL.createObjectURL(file)));
                }} />
              </label>
              <fieldset disabled={saving}>
                <legend>Dados do produto</legend>
                <div className="admin-fields">
                  <label>Marca<input name="brand" placeholder="Ex. Lenovo" defaultValue={editing?.brand} required maxLength={40} /></label>
                  <label>Modelo<input name="name" placeholder="Ex. IdeaPad 3i" defaultValue={editing?.name} required maxLength={80} /></label>
                  <label>Preço em reais<input name="price" defaultValue={priceInput(editing?.price)} type="number" min="0.01" max="999999" step="0.01" required /></label>
                  <label>Preço anterior (opcional)<input name="previousPrice" defaultValue={priceInput(editing?.previousPrice)} type="number" min="0.01" max="999999" step="0.01" /></label>
                  <label>Destaque (opcional)<input name="tag" defaultValue={editing?.tag} placeholder="Ex. Ryzen 5" maxLength={80} /></label>
                  <label className="admin-wide">Descrição<textarea name="description" placeholder="Resuma a configuração e o estado do notebook para a loja." defaultValue={editing?.description} required rows={3} maxLength={700} /></label>
                </div>
              </fieldset>
              <fieldset className="admin-profiles" disabled={saving}>
                <legend>Tipo de uso</legend>
                {profiles.map(({ value, label }) => (
                  <label key={value}><input name="category" type="checkbox" value={value} defaultChecked={editing?.category.includes(value)} /> {label}</label>
                ))}
              </fieldset>
              <fieldset disabled={saving}>
                <legend>Especificações</legend>
                <div className="admin-fields">
                  {editing ? (
                    <label className="admin-wide">Especificações principais (uma por linha)
                      <textarea name="specifications" defaultValue={editing.specs.join("\n")} rows={5} required maxLength={1200} />
                    </label>
                  ) : (
                    <>
                      <label>Processador<input name="processor" required maxLength={100} /></label>
                      <label>Memória RAM<input name="ram" required maxLength={100} /></label>
                      <label>Armazenamento<input name="storage" required maxLength={100} /></label>
                      <label>Tela<input name="screen" maxLength={100} /></label>
                      <label>Placa de vídeo<input name="graphics" maxLength={100} /></label>
                    </>
                  )}
                  <label>Condição<input name="condition" defaultValue={editing?.details?.condition} maxLength={150} /></label>
                  <label>Bateria<input name="battery" defaultValue={editing?.details?.battery} maxLength={150} /></label>
                  <label>Garantia<input name="warranty" defaultValue={editing?.details?.warranty} maxLength={150} /></label>
                  <label>Observação<input name="note" defaultValue={editing?.details?.note} maxLength={350} /></label>
                  <label>Itens inclusos<textarea name="included" defaultValue={editing?.details?.includedItems?.join("\n")} placeholder="Um por linha" maxLength={350} /></label>
                  <label>Programas instalados<textarea name="software" defaultValue={editing?.details?.installedSoftware?.join("\n")} placeholder="Um por linha" maxLength={350} /></label>
                  <label className="admin-wide">Outras especificações<textarea name="extraSpecs" defaultValue={editing?.details?.extraSpecs?.join("\n")} placeholder="Uma por linha" maxLength={600} /></label>
                </div>
              </fieldset>

              <fieldset disabled={saving}>
                <legend>Catálogo do WhatsApp</legend>
                <label className="admin-meta-toggle">
                  <input name="publishToMeta" type="checkbox" checked={publishToMeta} onChange={(event) => setPublishToMeta(event.target.checked)} />
                  Incluir produto no feed da Meta
                </label>
                {publishToMeta && (
                  <div className="admin-fields">
                    <label>Condição
                      <select name="metaCondition" required defaultValue={editing?.metaListing?.condition ?? ""}>
                        <option value="" disabled>Selecione</option>
                        <option value="new">Novo</option>
                        <option value="used">Usado</option>
                        <option value="refurbished">Recondicionado</option>
                      </select>
                    </label>
                    <label>Disponibilidade
                      <select name="metaAvailability" required defaultValue={editing?.metaListing?.availability ?? ""}>
                        <option value="" disabled>Selecione</option>
                        <option value="in stock">Disponível</option>
                        <option value="out of stock">Indisponível</option>
                      </select>
                    </label>
                  </div>
                )}
              </fieldset>
              <fieldset disabled={saving}>
                <legend>Destaque na capa</legend>
                <label className="admin-meta-toggle">
                  <input name="homepageHighlight" type="checkbox" defaultChecked={Boolean(editing?.homepageHighlight)} aria-describedby="highlight-help" />
                  Destacar este produto
                </label>
                <label>Data final em horário de Brasília
                  <input type="date" name="highlightUntil" defaultValue={editing?.homepageHighlight?.until} aria-describedby="highlight-help" />
                </label>
                <p className="admin-results" id="highlight-help">
                  Com data, o destaque tem prioridade até o fim do dia escolhido. Sem data, ele aparece quando não houver produto com desconto.
                </p>
              </fieldset>
              <div className="admin-form-actions">
                <button type="submit" className="button button-dark" disabled={saving || !online}>
                  {saving ? "Salvando…" : editing ? "Salvar alterações" : "Adicionar produto"}
                </button>
                {editing && <button type="button" className="button admin-cancel-edit" disabled={saving} onClick={() => selectProduct()}>Cancelar edição</button>}
              </div>
            </form>
          </section>

          <section className="product-detail-panel admin-products">
            <div className="admin-products-heading">
              <h2>Produtos do catálogo</h2>
              <button className="button admin-cancel-edit" type="button" disabled={saving} onClick={() => {
                selectProduct();
                formPanel.current?.scrollIntoView({ block: "start" });
              }}><Plus size={16}/> Novo notebook</button>
            </div>
            <label className="admin-search">
              <span>Buscar produtos</span>
              <input type="search" value={query} placeholder="Modelo, marca ou especificação" onChange={(event) => {
                const value = event.target.value;
                setQuery(value);
                replaceCatalogQuery(value);
              }} />
            </label>
            <p className="admin-results" role="status">
              {search ? `${visibleProducts.length} de ${products.length} produtos no catálogo` : `${products.length} produtos no catálogo`}
            </p>
            {!visibleProducts.length && <p className="admin-empty">{search ? "Nenhum produto encontrado." : "O catálogo está vazio."}</p>}
            <ul className="admin-list">
              {visibleProducts.map(({ product, position }) => {
                const slug = getProductSlug(product);
                return (
                  <li key={slug}>
                    <Link href={`/produtos/${slug}`}><Cover product={product}/></Link>
                    {movingSlug === slug ? (
                      <form className="admin-actions admin-position" onSubmit={(event) => submitPosition(event, slug)}>
                        <label>Posição <input type="number" name="position" min={1} max={products.length} step={1} defaultValue={position} required disabled={saving} /></label>
                        <button type="submit" disabled={saving || !online}>Mover</button>
                        <button type="button" disabled={saving} onClick={() => setMovingSlug(null)}>Cancelar</button>
                      </form>
                    ) : pendingRemoval === slug ? (
                      <div className="admin-actions">
                        <button type="button" disabled={!online} onClick={() => changeVisibility(slug, false)}>Confirmar remoção</button>
                        <button type="button" onClick={() => setPendingRemoval(null)}>Cancelar</button>
                      </div>
                    ) : (
                      <div className="admin-actions">
                        {allowPositioning && <button type="button" disabled={saving} onClick={() => setMovingSlug(slug)} aria-label={`Mudar posição de ${product.name}`}>Posição {position}</button>}
                        <button type="button" disabled={saving} onClick={() => selectProduct(product)} aria-label={`Editar ${product.name}`}>Editar</button>
                        <button type="button" disabled={saving} onClick={() => setPendingRemoval(slug)} aria-label={`Remover ${product.name}`}>Remover</button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            {visibleHiddenProducts.length > 0 && (
              <>
                <h2>Produtos ocultos</h2>
                <ul className="admin-list">
                  {visibleHiddenProducts.map((product) => {
                    const slug = getProductSlug(product);
                    return (
                      <li key={slug}>
                        <Cover product={product}/>
                        {pendingRemoval === slug ? (
                          <div className="admin-actions">
                            <button type="button" disabled={!online} onClick={() => changeVisibility(slug, false, true)}>Confirmar remoção definitiva</button>
                            <button type="button" onClick={() => setPendingRemoval(null)}>Cancelar</button>
                          </div>
                        ) : (
                          <div className="admin-actions">
                            <button type="button" disabled={!online} onClick={() => changeVisibility(slug, true)}>Restaurar</button>
                            <button type="button" onClick={() => setPendingRemoval(slug)}>Remover de vez</button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </section>
        </div>
      </div>
    </Root>
  );
}
