"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CloseIcon, InstagramIcon, MenuIcon, WhatsAppIcon } from "@/components/icons/site-icons";
import { getWhatsAppMessageUrl, INSTAGRAM_URL, WHATSAPP_DIRECT_URL } from "@/lib/whatsapp";

const links = [
  { href: "/#catalogo", label: "Notebooks" },
  { href: "/#sobre", label: "Sobre a loja" },
  { href: "/#fale-conosco", label: "Fale conosco" },
];

const sellNotebookUrl = getWhatsAppMessageUrl(
  "Olá! Gostaria de vender meu notebook. Como faço para enviar o modelo e as fotos para avaliação?",
) ?? WHATSAPP_DIRECT_URL;

export function SiteNavigation({ search }: { search: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia("(width > 820px)");
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) dialog.current?.close();
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  function closeMenu() {
    dialog.current?.close();
  }

  return (
    <>
      <nav className="main-nav" aria-label="Navegação principal">
        {links.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
        <a className="sell-notebook-link" href={sellNotebookUrl} target="_blank" rel="noopener noreferrer">
          Compro seu notebook
        </a>
      </nav>
      <button
        className="mobile-menu-toggle"
        type="button"
        aria-label="Abrir menu de navegação"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls="mobile-navigation"
        onClick={() => {
          dialog.current?.showModal();
          setIsOpen(true);
        }}
      >
        <MenuIcon />
      </button>
      <dialog
        ref={dialog}
        className="mobile-nav-panel"
        id="mobile-navigation"
        aria-labelledby="mobile-navigation-title"
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeMenu();
        }}
      >
        <div className="mobile-nav-content">
          <div className="mobile-nav-heading">
            <h2 id="mobile-navigation-title">Castro Notebooks</h2>
            <button type="button" aria-label="Fechar menu" onClick={closeMenu}><CloseIcon /></button>
          </div>
          {search}
          <nav className="mobile-nav-links" aria-label="Navegação principal">
            {links.map(({ href, label }) => (
              <Link key={href} href={href} onClick={closeMenu}>
                {label} <span aria-hidden="true">→</span>
              </Link>
            ))}
            <a className="sell-notebook-link" href={sellNotebookUrl} target="_blank" rel="noopener noreferrer" onClick={closeMenu}>
              Compro seu notebook <span aria-hidden="true">↗</span>
            </a>
          </nav>
          <div className="mobile-nav-social">
            <a href={WHATSAPP_DIRECT_URL} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> WhatsApp</a>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer"><InstagramIcon /> Instagram</a>
          </div>
        </div>
      </dialog>
    </>
  );
}
