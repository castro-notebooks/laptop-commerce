import type { Metadata } from "next";
import { connection } from "next/server";
import Script from "next/script";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { CartProvider } from "@/components/cart/cart-provider";
import { CatalogProvider } from "@/lib/catalog-context";
import { readPublicCatalog } from "@/lib/catalog-server";
import "./globals.css";

export const metadata: Metadata = {
  title: "Castro Notebooks — tecnologia para sua rotina",
  description:
    "Encontre seu próximo notebook. Confira os modelos disponíveis e fale com a gente pelo WhatsApp.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();
  const { products } = await readPublicCatalog();

  return (
    <html lang="pt-BR" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <Script id="store-theme" strategy="beforeInteractive">{`
          (() => {
            let saved;
            try { saved = localStorage.getItem("castro-theme"); } catch {}
            const dark = saved === "dark" || (saved !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
            document.documentElement.dataset.theme = dark ? "dark" : "light";
          })();
        `}</Script>
        <Script id="home-reload-scroll" strategy="beforeInteractive">
          {`
            (() => {
              const [navigation] = performance.getEntriesByType("navigation");
              if (location.pathname !== "/" || navigation?.type !== "reload") return;

              const previousRestoration = history.scrollRestoration;
              history.scrollRestoration = "manual";

              if (location.hash) {
                history.replaceState(history.state, "", location.pathname + location.search);
              }

              const resetScroll = () => {
                window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                history.scrollRestoration = previousRestoration;
              };

              if (document.readyState === "complete") {
                resetScroll();
              } else {
                window.addEventListener("pageshow", resetScroll, { once: true });
              }
            })();
          `}
        </Script>
        <CatalogProvider catalog={{ products }}>
          <CartProvider>
            {children}
            <CartDrawer />
          </CartProvider>
        </CatalogProvider>
      </body>
    </html>
  );
}
