import { ShoppingGuide } from "@/components/sections/shopping-guide";
import { UseProfiles } from "@/components/sections/use-profiles";
import { BrandCarousel } from "@/components/sections/brand-carousel";
import { CatalogSection } from "@/components/catalog/catalog-section";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { HomeSectionNavigation } from "@/components/layout/home-section-navigation";
import { BenefitsSection } from "@/components/sections/benefits-section";
import { ContactSection } from "@/components/sections/contact-section";
import { HeroSection } from "@/components/sections/hero-section";

type HomePageProps = {
  searchParams: Promise<{
    brand?: string | string[];
    category?: string | string[];
    pagina?: string | string[];
    price?: string | string[];
    query?: string | string[];
    sort?: string | string[];
  }>;
};

export default async function Home({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const { brand, category, pagina, price, query, sort } = params;
  const firstValue = (value?: string | string[]) =>
    Array.isArray(value) ? value[0] : value;
  const requestedPage = Number(firstValue(pagina));
  const initialPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const requestedCategory = firstValue(category);
  const initialCategory =
    requestedCategory === "gamer" || requestedCategory === "estudo" || requestedCategory === "trabalho"
      ? requestedCategory
      : "todos";

  return (
    <>
      <HomeSectionNavigation queryKey={JSON.stringify(params)} />
      <SiteHeader query={firstValue(query)} />
      <main>
        <HeroSection />
        <UseProfiles />
        <CatalogSection
          key={JSON.stringify([initialPage, initialCategory, firstValue(brand), firstValue(price), firstValue(query), firstValue(sort)])}
          initialPage={initialPage}
          initialBrand={firstValue(brand) ?? "all"}
          initialCategory={initialCategory}
          initialPriceRange={firstValue(price) ?? "all"}
          initialQuery={firstValue(query) ?? ""}
          initialSortOrder={firstValue(sort) ?? "recommended"}
        />
        <BrandCarousel />
        <BenefitsSection />
        <ShoppingGuide />
        <ContactSection />
      </main>
      <SiteFooter />
    </>
  );
}
