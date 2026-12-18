import Image from "next/image";
import Link from "next/link";
import { CartButton } from "@/components/cart/cart-button";
import {
  InstagramIcon,
  WhatsAppIcon,
} from "@/components/icons/site-icons";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { SiteNavigation } from "@/components/layout/site-navigation";
import { INSTAGRAM_URL, WHATSAPP_DIRECT_URL } from "@/lib/whatsapp";

export function SiteHeader({ query = "" }: { query?: string }) {
  return (
    <header className="site-header">
      <Link className="brand" href="/" prefetch aria-label="Castro Notebooks, início">
        <span className="brand-logo">
          <svg className="brand-logo-filter" width="0" height="0" aria-hidden="true" focusable="false">
            <filter id="castro-logo-dark" primitiveUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
              <feFlood x="0" y="0.69" width="1" height="0.31" floodColor="#aeb9ae" result="lettering-color" />
              <feComposite in="lettering-color" in2="SourceAlpha" operator="in" result="lettering" />
              <feComposite in="SourceGraphic" in2="lettering-color" operator="out" result="symbol" />
              <feMerge>
                <feMergeNode in="symbol" />
                <feMergeNode in="lettering" />
              </feMerge>
            </filter>
          </svg>
          <Image
            src="/images/castro-notebooks-logo-hd.png"
            alt=""
            width={1536}
            height={1024}
            sizes="(max-width: 820px) 88px, 108px"
            preload
          />
        </span>
      </Link>
      <HeaderSearch query={query} />
      <SiteNavigation search={<HeaderSearch query={query} />} />
      <div className="header-actions">
        <a
          className="header-social-link"
          href={WHATSAPP_DIRECT_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Conversar pelo WhatsApp"
        >
          <WhatsAppIcon />
          <span>WhatsApp</span>
        </a>
        <a
          className="header-social-link"
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Visitar Instagram da Castro Notebooks"
        >
          <InstagramIcon />
          <span>Instagram</span>
        </a>
        <ThemeToggle />
        <CartButton />
      </div>
    </header>
  );
}

function HeaderSearch({ query }: { query: string }) {
  return (
    <form action="/#catalogo" method="get" className="header-search" role="search" aria-label="Busca de notebooks">
      <input
        key={query}
        type="search"
        name="query"
        aria-label="Buscar por notebook, marca ou especificação"
        placeholder="Buscar notebooks..."
        defaultValue={query}
        autoComplete="off"
      />
      <button type="submit" aria-label="Buscar notebooks">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m15.5 15.5 4 4" strokeLinecap="round" />
        </svg>
      </button>
    </form>
  );
}
