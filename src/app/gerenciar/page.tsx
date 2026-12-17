import Link from "next/link";
import { CatalogLogin } from "@/components/admin/catalog-login";
import { ManageCatalog } from "@/components/admin/manage-catalog";
import { catalogConfigured, isCatalogAdmin, readCatalog } from "@/lib/catalog-server";

export default async function ManageCatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ query?: string | string[] }>;
}) {
  if (await isCatalogAdmin()) {
    const { products, hiddenProducts } = await readCatalog();
    const { query } = await searchParams;
    const initialQuery = (Array.isArray(query) ? query[0] : query) ?? "";
    return <ManageCatalog products={products} hiddenProducts={hiddenProducts} initialQuery={initialQuery} />;
  }

  return (
    <main className="catalog-admin product-detail-page">
      <div className="product-detail-shell admin-login">
        <Link className="product-detail-back" href="/">← Voltar à loja</Link>
        <section className="product-detail-panel">
          <h1>Área do lojista</h1>
          {catalogConfigured() ? <CatalogLogin /> : <p>O acesso ao painel ainda não foi configurado.</p>}
        </section>
      </div>
    </main>
  );
}
