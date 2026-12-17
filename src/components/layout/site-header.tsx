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
        <Image
          className="brand-logo"
          src="/images/castro-notebooks-symbol.png"
          alt=""
          width={600}
          height={316}
          priority
        />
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
