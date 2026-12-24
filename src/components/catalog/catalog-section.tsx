"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ProductCategory } from "@/data/products";
import { matchesCatalogSearch, normalizeSearch, replaceCatalogQuery } from "@/lib/catalog-search";
import { useCatalog } from "@/lib/catalog-context";
import { ProductCard } from "@/components/catalog/product-card";
import { WHATSAPP_CATALOG_URL } from "@/lib/whatsapp";

type CatalogFilter = "todos" | ProductCategory;
type PriceRange = "all" | "up-to-2000" | "2000-to-4000" | "4000-to-6000" | "over-6000";
type SortOrder = "recommended" | "price-asc" | "price-desc" | "name";

const productsPerPage = 8;

type CatalogSectionProps = {
  initialPage: number;
  initialBrand: string;
  initialCategory: CatalogFilter;
  initialPriceRange: string;
  initialQuery: string;
  initialSortOrder: string;
};

const filters: { id: CatalogFilter; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "gamer", label: "Gamer" },
  { id: "estudo", label: "Estudo" },
  { id: "trabalho", label: "Trabalho" },
];

const priceRanges: { id: PriceRange; label: string }[] = [
  { id: "all", label: "Todas as faixas" },
  { id: "up-to-2000", label: "Até R$ 2.000" },
  { id: "2000-to-4000", label: "R$ 2.000 a R$ 4.000" },
  { id: "4000-to-6000", label: "R$ 4.000 a R$ 6.000" },
  { id: "over-6000", label: "Acima de R$ 6.000" },
];

const sortOrders: { id: SortOrder; label: string }[] = [
  { id: "recommended", label: "Recomendados" },
  { id: "price-asc", label: "Menor preço" },
  { id: "price-desc", label: "Maior preço" },
  { id: "name", label: "Nome A–Z" },
];

function getPriceValue(price: string) {
  return Number(price.replace(/[^\d,]/g, "").replace(",", "."));
}

function matchesPriceRange(price: number, range: PriceRange) {
  switch (range) {
    case "up-to-2000":
      return price <= 2000;
    case "2000-to-4000":
      return price > 2000 && price <= 4000;
    case "4000-to-6000":
      return price > 4000 && price <= 6000;
    case "over-6000":
      return price > 6000;
    default:
      return true;
  }
}

function isPriceRange(value: string): value is PriceRange {
  return priceRanges.some((range) => range.id === value);
}

function isSortOrder(value: string): value is SortOrder {
  return sortOrders.some((order) => order.id === value);
}

export function CatalogSection({
  initialPage,
  initialBrand,
  initialCategory,
  initialPriceRange,
  initialQuery,
  initialSortOrder,
}: CatalogSectionProps) {
  const router = useRouter();
  const { products } = useCatalog();
  const brands = useMemo(
    () => [...new Set(products.map((product) => product.brand))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [products],
  );

  const [filtersChanged, setFiltersChanged] = useState(false);
  const [activeFilter] = useState<CatalogFilter>(initialCategory);
  const [query, setQuery] = useState(initialQuery);
  const [requestedBrand, setSelectedBrand] = useState(
    initialBrand,
  );
  const selectedBrand = brands.includes(requestedBrand) ? requestedBrand : "all";
  const [priceRange, setPriceRange] = useState<PriceRange>(
    isPriceRange(initialPriceRange) ? initialPriceRange : "all",
  );
  const [sortOrder, setSortOrder] = useState<SortOrder>(
    isSortOrder(initialSortOrder) ? initialSortOrder : "recommended",
  );
  const searchInput = useRef<HTMLInputElement>(null);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = normalizeSearch(query.trim());

    const matchingProducts = products.filter((product) => {
      const matchesCategory =
        activeFilter === "todos" || product.category.includes(activeFilter);
      const matchesBrand = selectedBrand === "all" || product.brand === selectedBrand;
      const matchesPrice = matchesPriceRange(getPriceValue(product.price), priceRange);
      return matchesCategory && matchesBrand && matchesPrice && matchesCatalogSearch(product, normalizedQuery);
    });

    return matchingProducts.sort((a, b) => {
      if (sortOrder === "recommended") {
        const publishedA = a.kind === "monitor" ? 0 : Date.parse(a.catalogPublishedAt ?? "") || 0;
        const publishedB = b.kind === "monitor" ? 0 : Date.parse(b.catalogPublishedAt ?? "") || 0;
        return publishedB - publishedA;
      }
      if (sortOrder === "price-asc") {
        return getPriceValue(a.price) - getPriceValue(b.price);
      }
      if (sortOrder === "price-desc") {
        return getPriceValue(b.price) - getPriceValue(a.price);
      }
      return a.name.localeCompare(b.name, "pt-BR");
    });
  }, [activeFilter, priceRange, products, query, selectedBrand, sortOrder]);

  const pageCount = Math.ceil(filteredProducts.length / productsPerPage);
  const page = filtersChanged ? 1 : Math.min(initialPage, Math.max(1, pageCount));
  const pageStart = (page - 1) * productsPerPage;
  const visibleProducts = filteredProducts.slice(pageStart, pageStart + productsPerPage);
  const visiblePageNumbers = Array.from(
    { length: Math.min(5, pageCount) },
    (_, index) => Math.max(1, Math.min(page - 2, pageCount - 4)) + index,
  );

  function pageHref(nextPage: number) {
    const params = new URLSearchParams();
    if (activeFilter !== "todos") params.set("category", activeFilter);
    if (selectedBrand !== "all") params.set("brand", selectedBrand);
    if (priceRange !== "all") params.set("price", priceRange);
    if (query.trim()) params.set("query", query.trim());
    if (sortOrder !== "recommended") params.set("sort", sortOrder);
    if (nextPage > 1) params.set("pagina", String(nextPage));
    return params.size ? `/?${params}#resultados-catalogo` : "/#resultados-catalogo";
  }

  const hasActiveFilters =
    activeFilter !== "todos" ||
    query.trim() !== "" ||
    selectedBrand !== "all" ||
    priceRange !== "all" ||
    sortOrder !== "recommended";

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase("pt-BR") === "k") {
        event.preventDefault();
        searchInput.current?.focus();
      }
    }

    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  return (
    <section className="catalog section-wrap" id="catalogo">
      <div className="section-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> Catálogo</div>
          <h2>Encontre o seu <span>match.</span></h2>
        </div>
        <div className="catalog-heading-actions">
          <p>Modelos disponíveis na loja. Consulte condições e disponibilidade.</p>
          <a
            className="button catalog-whatsapp-button"
            href={WHATSAPP_CATALOG_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver catálogo no WhatsApp <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>

      <form action="/#catalogo" className="catalog-tools" method="get" onChange={() => setFiltersChanged(true)}>
        <input type="hidden" name="category" value={activeFilter} />
        <div className="catalog-tools-primary">
          <nav className="filter-list" aria-label="Filtrar produtos por categoria">
            {filters.map((filter) => {
              const categoryHref = filter.id === "todos" ? "/" : `/?category=${filter.id}`;

              return (
                <Link
                  className={`filter-button${activeFilter === filter.id ? " is-active" : ""}`}
                  href={`${categoryHref}#catalogo`}
                  prefetch
                  key={filter.id}
                  aria-current={activeFilter === filter.id ? "page" : undefined}
                  onNavigate={(event) => {
                    event.preventDefault();
                    router.push(categoryHref, { scroll: false });
                  }}
                >
                  {filter.label}
                  {filter.id === "todos" && <span>{String(products.length).padStart(2, "0")}</span>}
                </Link>
              );
            })}
          </nav>
          <label className="search-box">
            <span className="search-icon" aria-hidden="true">⌕</span>
            <span className="sr-only">Buscar por produto, marca ou especificação</span>
            <input
              ref={searchInput}
              type="search"
              name="query"
              placeholder="Buscar produto, marca ou especificação..."
              autoComplete="off"
              value={query}
              onChange={(event) => {
                const value = event.target.value;
                setQuery(value);
                replaceCatalogQuery(value, true);
              }}
            />
            <kbd>⌘ K</kbd>
          </label>
        </div>
        <div className="catalog-filters">
          <label className="catalog-filter">
            <span>Marca</span>
            <select name="brand" value={selectedBrand} onChange={(event) => setSelectedBrand(event.target.value)}>
              <option value="all">Todas as marcas</option>
              {brands.map((brand) => <option key={brand} value={brand}>{brand}</option>)}
            </select>
          </label>
          <label className="catalog-filter">
            <span>Faixa de preço</span>
            <select
              name="price"
              value={priceRange}
              onChange={(event) => {
                if (isPriceRange(event.target.value)) setPriceRange(event.target.value);
              }}
            >
              {priceRanges.map((range) => (
                <option key={range.id} value={range.id}>{range.label}</option>
              ))}
            </select>
          </label>
          <label className="catalog-filter">
            <span>Ordenar por</span>
            <select
              name="sort"
              value={sortOrder}
              onChange={(event) => {
                if (isSortOrder(event.target.value)) setSortOrder(event.target.value);
              }}
            >
              {sortOrders.map((order) => (
                <option key={order.id} value={order.id}>{order.label}</option>
              ))}
            </select>
          </label>
          <button className="apply-filters-button" type="submit">Aplicar filtros</button>
          {hasActiveFilters && (
            <Link className="clear-filters-button" href="/#catalogo">
              Limpar filtros
            </Link>
          )}
        </div>
        <p className="catalog-results" aria-live="polite">
          {filteredProducts.length === 1
            ? "1 produto encontrado"
            : `${filteredProducts.length} produtos encontrados`}
          {pageCount > 1 && ` · Mostrando ${pageStart + 1}–${pageStart + visibleProducts.length}`}
        </p>
      </form>

      {filteredProducts.length > 0 ? (
        <div id="resultados-catalogo" tabIndex={-1} className={`product-grid catalog-results-enter${filteredProducts.length === 1 ? " product-grid-single" : ""}`} aria-live="polite">
          {visibleProducts.map((product) => (
            <ProductCard
              key={`${product.brand}-${product.name}`}
              product={product}
            />
          ))}
        </div>
      ) : (
        <p className="empty-state catalog-results-enter">Nenhum produto encontrado. Tente outro termo ou categoria.</p>
      )}
      {pageCount > 1 && (
        <nav className="catalog-pagination" aria-label="Páginas do catálogo">
          {page > 1 && <Link href={pageHref(page - 1)} aria-label="Página anterior">‹</Link>}
          {visiblePageNumbers.map((number) =>
            number === page ? (
              <span key={number} aria-current="page" aria-label={`Página ${number} de ${pageCount}`}>{number}</span>
            ) : (
              <Link key={number} href={pageHref(number)} aria-label={`Página ${number}`}>{number}</Link>
            ),
          )}
          {page < pageCount && <Link href={pageHref(page + 1)} aria-label="Próxima página">›</Link>}
        </nav>
      )}
      <div className="catalog-footnote">
        <span className="footnote-icon">i</span>
        <span>Preços e disponibilidade podem mudar. Confirme os detalhes pelo WhatsApp.</span>
      </div>
    </section>
  );
}
