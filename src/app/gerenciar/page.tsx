import Link from "next/link";
import { after } from "next/server";
import { retryCatalogPhotoCleanup } from "@/lib/catalog-photo-cleanup";
import { CatalogLogin } from "@/components/admin/catalog-login";
import { ManageCatalog } from "@/components/admin/manage-catalog";
import {
  catalogConfigured,
  authenticatedId,
  readCatalog,
} from "@/lib/catalog-server";
import { actorFor, allowed, visible, unlinked } from "@/lib/gestao";
import { enabled, localMode, load, ownerId } from "@/lib/gestao-store";
import { getProductSlug } from "@/data/products";
import { Painel } from "@/components/admin/gestao/painel";
import { Install, Recover, RegisterManagementWorker } from "@/components/admin/gestao/install";
import "./gestao.css";

export const metadata = {
  title: "Castro Gestão",
  manifest: "/gestao.webmanifest",
  icons: { icon: "/icon.png", apple: "/gestao-192.png" },
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Castro Gestão" },
};

export default async function ManageCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string | string[]; catalogo?: string }>;
}) {
  const uid = await authenticatedId();
  const params = await searchParams;
  if (uid && uid === ownerId() && !localMode() && catalogConfigured()) {
    after(retryCatalogPhotoCleanup);
  }
  if (uid && uid === ownerId() && !enabled()) {
    const { products, hiddenProducts } = await readCatalog();
    const { query } = await searchParams;
    const initialQuery = (Array.isArray(query) ? query[0] : query) ?? "";
    return (
      <ManageCatalog
        products={products}
        hiddenProducts={hiddenProducts}
        initialQuery={initialQuery}
      />
    );
  }
  if (uid && enabled()) {
    const state = await load();
    const actor = actorFor(state.rows, uid, ownerId());
    if (actor) {
      const { rows, history, version } = visible(state, actor);
      const catalog = allowed(actor, "compras")
        ? await readCatalog()
        : { products: [], hiddenProducts: [] };
      const listings = [...catalog.products, ...catalog.hiddenProducts].map(
        (p) => ({
          slug: getProductSlug(p),
          name: p.name,
          brand: p.brand,
          price: Number(p.price.replace(/\D/g, "")),
          hidden: catalog.hiddenProducts.includes(p),
          importable:
            !catalog.hiddenProducts.includes(p) &&
            p.metaListing?.availability !== "out of stock" &&
            unlinked(rows, getProductSlug(p)),
        }),
      );
      const shop =
        uid === ownerId() &&
        (params.catalogo === "1" || params.query !== undefined);
      return (
        <Painel
          key={uid}
          ctx={{ actor, rows, version, listings, local: localMode() }}
          history={history}
          pushKey={uid === ownerId() && !localMode() ? process.env.CASTRO_PUSH_PUBLIC_KEY : undefined}
        >
          {shop ? (
            <ManageCatalog
              embedded
              allowPositioning={localMode()}
              {...catalog}
              initialQuery={
                (Array.isArray(params.query)
                  ? params.query[0]
                  : params.query) ?? ""
              }
            />
          ) : null}
        </Painel>
      );
    }
  }

  return (
    <main className="catalog-admin product-detail-page">
      <RegisterManagementWorker />
      <div className="product-detail-shell admin-login">
        <Link className="product-detail-back" href="/">
          ← Voltar à loja
        </Link>
        <section className="product-detail-panel">
          <h1>Área do lojista</h1>
          {localMode() && (
            <p>
              Ambiente de teste. Entre com admin@castro.local. Use a senha
              exibida no terminal ou, com npm run dev, o valor de
              CASTRO_LOCAL_KEY em .env.development.local.
            </p>
          )}
          {catalogConfigured() || localMode() ? (
            <CatalogLogin />
          ) : (
            <p>O acesso ao painel ainda não foi configurado.</p>
          )}
          {catalogConfigured() && enabled() && <Recover />}
          <Install />
        </section>
      </div>
    </main>
  );
}
