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
      <Link className="brand" href="/" aria-label="Castro Notebooks, início">
        <span className="brand-logo">
          <svg className="brand-logo-filter" width="0" height="0" aria-hidden="true" focusable="false">
            <filter id="castro-logo-transparency" primitiveUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
              <feColorMatrix
                in="SourceGraphic"
                values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -.2126 -.7152 -.0722 0 1"
                result="logo-luminance"
              />
              <feComponentTransfer in="logo-luminance" result="light-mask">
                <feFuncA type="linear" slope="9" intercept="-.16" />
              </feComponentTransfer>
              <feComponentTransfer in="logo-luminance" result="dark-mask">
                <feFuncA type="linear" slope="6" intercept="-.15" />
              </feComponentTransfer>
              {/* The original PNG blends edge pixels into white. Subtract that white in dark mode. */}
              <feFlood floodColor="white" result="white-background" />
              <feComposite in="white-background" in2="dark-mask" operator="out" result="white-matte" />
              <feComposite in="SourceGraphic" in2="white-matte" operator="arithmetic" k2="1" k3="-1" result="dark-logo" />
              <feComposite in="SourceGraphic" in2="light-mask" operator="in" result="light-logo" />
              <feFlood className="brand-logo-dark-fill" result="dark-theme" />
              <feComposite in="light-logo" in2="dark-theme" operator="out" result="active-light-logo" />
              <feComposite in="dark-logo" in2="dark-theme" operator="in" result="active-dark-logo" />
              <feMerge result="original-logo">
                <feMergeNode in="active-light-logo" />
                <feMergeNode in="active-dark-logo" />
              </feMerge>
              <feComponentTransfer in="logo-luminance" result="lettering-mask">
                <feFuncA type="linear" slope="1.35" intercept="-.02" />
              </feComponentTransfer>
              <feFlood className="brand-logo-dark-lettering" x="0" y="0.58" width="1" height="0.16" floodColor="#aeb9ae" result="lettering-color" />
              <feComposite in="lettering-color" in2="lettering-mask" operator="in" result="light-lettering" />
              <feComposite in="original-logo" in2="lettering-color" operator="out" result="logo-base" />
              <feMerge>
                <feMergeNode in="logo-base" />
                <feMergeNode in="light-lettering" />
              </feMerge>
            </filter>
          </svg>
          <Image
            src="/images/castro-notebooks-logo.png"
            alt=""
            width={1080}
            height={1080}
            unoptimized
            priority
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
