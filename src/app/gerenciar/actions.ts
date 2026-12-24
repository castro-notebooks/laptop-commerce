"use server";

import { revalidatePath, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getProductSlug, products, type Product } from "@/data/products";
import { adminCookie, archivedSlugs, catalogConfigured, catalogRequest, isCatalogAdmin, publicCatalogTag, readCatalog, supabaseRequest } from "@/lib/catalog-server";

export async function loginCatalog(_previous: string, form: FormData) {
  if (!catalogConfigured()) return "O acesso ao painel ainda não foi configurado.";
  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || typeof password !== "string" || email.length > 254 || password.length > 128) {
    return "Informe o e-mail e a senha.";
  }

  try {
    const response = await supabaseRequest("/auth/v1/token?grant_type=password", process.env.SUPABASE_PUBLISHABLE_KEY ?? "", {
      method: "POST",
      body: JSON.stringify({ email: email.trim(), password }),
    });
    if (response.status === 429) return "Muitas tentativas. Aguarde antes de tentar novamente.";
    if (!response.ok) return "E-mail ou senha inválidos.";
    const session = await response.json() as { access_token?: string; expires_in?: number; user?: { id: string } };
    if (!session.access_token || !session.expires_in || session.user?.id !== process.env.CATALOG_ADMIN_USER_ID) {
      return "E-mail ou senha inválidos.";
    }
    (await cookies()).set(adminCookie, session.access_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: session.expires_in,
    });
  } catch {
    return "Não foi possível entrar agora. Tente novamente.";
  }
  redirect("/gerenciar");
}

export async function logoutCatalog() {
  (await cookies()).delete(adminCookie);
  redirect("/gerenciar");
}

function validText(value: unknown, limit: number, required = false): value is string {
  return typeof value === "string" && value.length <= limit && (!required || value.trim().length > 0);
}

function validList(value: unknown, limit: number, min = 0): value is string[] {
  return Array.isArray(value) && value.length >= min && value.length <= 35 &&
    value.every((item) => validText(item, limit, true));
}

function validPrice(value: unknown): value is string {
  return typeof value === "string" && /^R\$\s(?:[1-9]\d{0,2}(?:\.\d{3}){1,2}|\d{1,3}),\d{2}$/.test(value) &&
    Number(value.replace(/\D/g, "")) > 0;
}

type ProductDraft = Omit<Product, "catalogSlug" | "catalogPublishedAt" | "image" | "imageAlt" | "imageDimensions" | "gallery" | "homepageHighlight"> &
  Partial<Pick<Product, "gallery">> & { homepageHighlight?: { until: string } };

export async function saveCatalogProduct(draft: ProductDraft, editSlug?: string) {
  if (!await isCatalogAdmin()) return "Sessão expirada. Entre novamente para salvar o produto.";
  if (!draft || !validText(draft.brand, 40, true) || !validText(draft.name, 80, true) ||
    !validText(draft.description, 700, true) || !validText(draft.tag, 80, true) ||
    !validPrice(draft.price) || (draft.previousPrice !== "" && !validPrice(draft.previousPrice)) ||
    !Array.isArray(draft.category) || !draft.category.length || draft.category.length > 3 ||
    !draft.category.every((item) => ["estudo", "trabalho", "gamer"].includes(item)) ||
    !validList(draft.specs, 100, 3)) return "Confira os dados e as especificações do produto.";

  const metaListing = draft.metaListing;
  if (metaListing !== undefined && (
    !metaListing ||
    !["new", "used", "refurbished"].includes(metaListing.condition) ||
    !["in stock", "out of stock"].includes(metaListing.availability)
  )) return "Informe a condição e a disponibilidade para o catálogo do WhatsApp.";

  const highlight = draft.homepageHighlight;
  if (highlight !== undefined) {
    const until = highlight?.until;
    if (typeof until !== "string" || (until !== "" && (
      !/^\d{4}-\d{2}-\d{2}$/.test(until) ||
      !Number.isFinite(Date.parse(until)) ||
      new Date(until).toISOString().slice(0, 10) !== until
    ))) return "Informe uma data válida para o destaque.";
  }

  const details = draft.details;
  if (!details || !validText(details.condition, 150) || !validText(details.battery, 150) ||
    !validText(details.warranty, 150) || !validText(details.note, 350) || !validList(details.includedItems, 350) ||
    !validList(details.installedSoftware, 350) || !validList(details.extraSpecs, 600)) {
    return "Confira as informações adicionais do produto.";
  }

  if ((draft.gallery !== undefined || editSlug === undefined) && (!Array.isArray(draft.gallery) || !draft.gallery.length || draft.gallery.length > 6 ||
    !draft.gallery.every((photo) => photo && typeof photo.src === "string" &&
      /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(photo.src) &&
      [photo.width, photo.height].every((size) => Number.isInteger(size) && size > 0 && size <= 1000)) ||
    draft.gallery.reduce((total, photo) => total + photo.src.length, 0) > 450_000)) {
    return "As fotos excederam o limite. Tente usar menos imagens.";
  }

  if (editSlug !== undefined && !validSlug(editSlug)) return "Produto inválido.";
  const nameSlug = getProductSlug({ brand: draft.brand, name: draft.name });
  if (!nameSlug) return "Informe uma marca e um modelo válidos.";
  const slug = editSlug ?? nameSlug;

  let current: Product | undefined;
  try {
    const catalog = await readCatalog();
    current = editSlug === undefined ? undefined : catalog.products.find((item) => getProductSlug(item) === editSlug);
    if (editSlug !== undefined && !current) return "Produto removido ou indisponível para edição.";
    if ([...catalog.products, ...catalog.hiddenProducts].some((item) =>
      getProductSlug(item) !== editSlug &&
      (getProductSlug(item) === nameSlug || getProductSlug({ brand: item.brand, name: item.name }) === nameSlug),
    )) return "Já existe um produto com esta marca e este modelo.";
  } catch {
    return "Não foi possível consultar o catálogo. Tente novamente.";
  }

  const cover = draft.gallery?.[0];
  const gallery = draft.gallery?.map(({ src, width, height }) => ({ src, width, height })) ?? current?.gallery;
  const image = cover?.src ?? current?.image;
  const imageDimensions = cover ? { width: cover.width, height: cover.height } : current?.imageDimensions;
  if (!image || !imageDimensions || !gallery?.length) return "Selecione pelo menos uma foto.";

  const product: Product = {
    kind: current?.kind,
    catalogPublishedAt: current ? current.catalogPublishedAt : new Date().toISOString(),
    republished: archivedSlugs.has(slug) || undefined,
    brand: draft.brand,
    name: draft.name,
    description: draft.description,
    tag: draft.tag,
    category: draft.category,
    price: draft.price,
    cardPayment: current?.cardPayment,
    previousPrice: draft.previousPrice,
    specs: draft.specs,
    details: {
      condition: details.condition, battery: details.battery, warranty: details.warranty, note: details.note,
      includedItems: details.includedItems, installedSoftware: details.installedSoftware, extraSpecs: details.extraSpecs,
    },
    metaListing: metaListing && { condition: metaListing.condition, availability: metaListing.availability },
    homepageHighlight: highlight && { until: highlight.until, selectedAt: new Date().toISOString() },
    gallery,
    image,
    imageAlt: `${draft.brand} ${draft.name}`,
    imageDimensions,
  };

  try {
    const response = current?.catalogSlug
      ? await catalogRequest(`?slug=eq.${slug}&hidden=eq.false`, {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ product }),
        })
      : await catalogRequest("", { method: "POST", body: JSON.stringify({ slug, product }) });
    if (response.status === 409) return "Já existe um cadastro com esse identificador. Atualize a página e tente novamente.";
    if (!response.ok) return "Não foi possível salvar o produto.";
    if (current?.catalogSlug && (await response.json() as unknown[]).length === 0) {
      return "O produto foi removido. Atualize a página e tente novamente.";
    }
  } catch {
    return "Não foi possível salvar o produto. Tente novamente.";
  }
  updateTag(publicCatalogTag);
  revalidatePath("/", "layout");
  return null;
}

function validSlug(slug: unknown): slug is string {
  return typeof slug === "string" && /^[a-z0-9-]{1,130}$/.test(slug);
}

export async function changeCatalogVisibility(slug: string, restore: boolean, permanently = false) {
  if (!await isCatalogAdmin()) return "Sessão expirada. Entre novamente para alterar o catálogo.";
  if (!validSlug(slug)) return "Produto inválido.";
  const archived = archivedSlugs.has(slug);
  const original = archived || products.some((product) => getProductSlug(product) === slug);
  if (restore && !original) return "Produto original não encontrado.";
  if (permanently && (!original || restore)) return "Produto inválido para remoção definitiva.";

  try {
    if (archived && (restore || permanently)) {
      const entry = (await readCatalog()).hiddenProducts.find((item) => getProductSlug(item) === slug);
      if (!entry) return "Produto oculto não encontrado.";
      const product = permanently ? { removed: true } : { ...entry, republished: true };
      const result = await catalogRequest("", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({ slug, hidden: permanently, product }),
      });
      if (!result.ok) return "Não foi possível atualizar o catálogo.";
      updateTag(publicCatalogTag);
      revalidatePath("/", "layout");
      return null;
    }
    const response = permanently
      ? await catalogRequest(`?slug=eq.${slug}&hidden=eq.true`, {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ product: { removed: true } }),
        })
      : original && !restore
      ? await catalogRequest("", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates" },
          body: JSON.stringify({ slug, hidden: true }),
        })
      : restore
        ? await catalogRequest(`?slug=eq.${slug}&hidden=eq.true&product->>removed=is.null`, {
            method: "PATCH",
            body: JSON.stringify({ hidden: false }),
          })
        : await catalogRequest(`?slug=eq.${slug}`, { method: "DELETE" });
    if (!response.ok) return "Não foi possível atualizar o catálogo.";
    if (permanently && (await response.json() as unknown[]).length === 0) {
      return "O produto precisa estar oculto para ser removido de vez.";
    }
  } catch {
    return "Não foi possível atualizar o catálogo. Tente novamente.";
  }
  updateTag(publicCatalogTag);
  revalidatePath("/", "layout");
  return null;
}
