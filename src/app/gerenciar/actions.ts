"use server";

import { revalidatePath, updateTag } from "next/cache";
import { after } from "next/server";
import { retryCatalogPhotoCleanup } from "@/lib/catalog-photo-cleanup";
import {localLogin} from "@/lib/gestao-local-auth";
import { editLocalCatalog, moveLocalCatalogProduct } from "@/lib/gestao-catalog-local";
import {registerListing} from "@/lib/gestao-import";
import { cookies } from "next/headers";
import { actorFor } from "@/lib/gestao";
import {backend,enabled,load,localMode,ownerId} from "@/lib/gestao-store";
import { redirect } from "next/navigation";
import { getProductSlug, products, type Product } from "@/data/products";
import { catalogPhotoCount, catalogPhotoDataLength, catalogPhotoSize } from "@/lib/catalog-photo-limits";
import { prepareCatalogPhoto } from "@/lib/catalog-photo-storage";
import { adminCookie, archivedSlugs, catalogConfigured, catalogRequest, isCatalogAdmin, publicCatalogTag, readCatalog, supabaseRequest } from "@/lib/catalog-server";

export async function loginCatalog(_previous: string, form: FormData) {
  const email = form.get("email");
  const password = form.get("password");
  if(localMode()){
    if(typeof email!=="string"||typeof password!=="string")return "Informe e-mail e senha.";
    const token=email==="admin@castro.local"&&password===process.env.CASTRO_LOCAL_KEY?password:await localLogin(email,password);
    if(!token)return "Confira o e-mail e a senha do ambiente de teste.";
    (await cookies()).set(adminCookie,token,{httpOnly:true,sameSite:"strict",path:"/"});
    redirect("/gerenciar");
  }
  if (!catalogConfigured()) return "O acesso ao painel ainda não foi configurado.";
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
    const session = await response.json() as { access_token?: string; expires_in?: number; user?: { id: string; factors?:{id:string;status:string;factor_type:string}[] } };
    if (!session.access_token || !session.expires_in || !session.user?.id || (session.user.id!==ownerId()&&(!enabled()||!actorFor((await load()).rows,session.user.id,ownerId())))) {
      return "E-mail ou senha inválidos.";
    }
    const factor=session.user.factors?.find(f=>f.status==="verified"&&f.factor_type==="totp");
    if(factor){
      const code=form.get("otp");
      if(typeof code!=="string"||!/^\d{6}$/.test(code))return "Informe o código do aplicativo autenticador.";
      const verified=await verifyFactor(session.access_token,factor.id,code);
      if(!verified)return "Código do autenticador inválido.";
      session.access_token=verified;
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

async function verifyFactor(token:string,factor:string,code:string):Promise<string|null>{
  const post=(step:string,data:object)=>supabaseRequest("/auth/v1/factors/"+factor+"/"+step,process.env.SUPABASE_PUBLISHABLE_KEY!,{method:"POST",headers:{Authorization:"Bearer "+token},body:JSON.stringify(data)})
  const challenge=await post("challenge",{})
  if(!challenge.ok)return null
  const result=await post("verify",{challenge_id:(await challenge.json()).id,code})
  return result.ok?(await result.json()).access_token:null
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

type ProductDraft = Omit<Product, "catalogSlug" | "catalogPublishedAt" | "catalogPosition" | "image" | "imageAlt" | "imageDimensions" | "imageLegacyVersion" | "gallery" | "homepageHighlight"> &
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

  if ((draft.gallery !== undefined || editSlug === undefined) && (!Array.isArray(draft.gallery) || !draft.gallery.length || draft.gallery.length > catalogPhotoCount ||
    !draft.gallery.every((photo) => photo && typeof photo.src === "string" &&
      photo.src.length <= catalogPhotoDataLength &&
      /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(photo.src) &&
      [photo.width, photo.height].every((size) => Number.isInteger(size) && size > 0 && size <= catalogPhotoSize)))) {
    return "Confira o formato e o tamanho das fotos. A galeria aceita até seis imagens.";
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

  let gallery = current?.gallery;
  if (draft.gallery) {
    try {
      const client = localMode() ? undefined : backend();
      gallery = [];
      for (const { src, width, height } of draft.gallery) {
        gallery.push(await prepareCatalogPhoto({ src, width, height }, slug, client));
      }
    } catch {
      return "Não foi possível processar ou armazenar as fotos. Confira os arquivos e tente novamente.";
    }
  }
  const cover = draft.gallery ? gallery?.[0] : undefined;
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
    imageLegacyVersion: cover ? undefined : current?.imageLegacyVersion,
    imageAlt: `${draft.brand} ${draft.name}`,
    imageDimensions,
  };

  try {
    if (localMode()) {
      await editLocalCatalog(slug, current ? "edit" : "create", product);
      const warning=current ? null : await registerListing(product,slug);
      revalidatePath("/", "layout");
      return warning;
    }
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
  const warning=current ? null : await registerListing(product,slug);
  updateTag(publicCatalogTag);
  revalidatePath("/", "layout");
  return warning;
}

function validSlug(slug: unknown): slug is string {
  return typeof slug === "string" && /^[a-z0-9-]{1,130}$/.test(slug);
}

export async function moveCatalogProduct(slug: string, position: number) {
  if (!localMode() || !await isCatalogAdmin()) return "Controle disponível apenas para o lojista no ambiente local.";
  if (!validSlug(slug) || !Number.isSafeInteger(position) || position < 1) return "Informe uma posição válida.";
  try {
    await moveLocalCatalogProduct(slug, position);
  } catch {
    return "Não foi possível mudar a posição. Confira a lista atual e tente novamente.";
  }
  revalidatePath("/", "layout");
  return null;
}

export async function changeCatalogVisibility(slug: string, restore: boolean, permanently = false) {
  if (!await isCatalogAdmin()) return "Sessão expirada. Entre novamente para alterar o catálogo.";
  if (!validSlug(slug)) return "Produto inválido.";
  const archived = archivedSlugs.has(slug);
  const original = archived || products.some((product) => getProductSlug(product) === slug);
  if (localMode()) {
    try {
      await editLocalCatalog(slug, restore ? "restore" : permanently || !original ? "delete" : "hide");
      revalidatePath("/", "layout");
      return null;
    } catch {
      return "Não foi possível alterar o catálogo local. Atualize a página.";
    }
  }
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
      if (permanently) after(retryCatalogPhotoCleanup);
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
    if (!restore && (permanently || !original)) after(retryCatalogPhotoCleanup);
  } catch {
    return "Não foi possível atualizar o catálogo. Tente novamente.";
  }
  updateTag(publicCatalogTag);
  revalidatePath("/", "layout");
  return null;
}
