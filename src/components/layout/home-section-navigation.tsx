"use client";

import { useEffect } from "react";

const sectionHashes = new Set([
  "#catalogo",
  "#resultados-catalogo",
  "#sobre",
  "#fale-conosco",
  "#perguntas-frequentes",
]);

function scrollToSection(hash: string) {
  if (!sectionHashes.has(hash)) return false;
  const section = document.getElementById(hash.slice(1));
  if (!section) return false;
  section.scrollIntoView({ block: "start" });
  return true;
}

export function HomeSectionNavigation({ queryKey }: { queryKey: string }) {
  useEffect(() => {
    function clearSectionHash() {
      const { hash, pathname, search } = window.location;
      if (scrollToSection(hash)) {
        window.history.replaceState(window.history.state, "", pathname + search);
      }
    }

    function handleSectionClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
          event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;

      const destination = new URL(link.href);
      const current = window.location;
      if (destination.origin !== current.origin || destination.pathname !== current.pathname ||
          destination.search !== current.search) return;
      if (scrollToSection(destination.hash)) event.preventDefault();
    }

    clearSectionHash();
    window.addEventListener("hashchange", clearSectionHash);
    document.addEventListener("click", handleSectionClick, { capture: true });
    return () => {
      window.removeEventListener("hashchange", clearSectionHash);
      document.removeEventListener("click", handleSectionClick, { capture: true });
    };
  }, [queryKey]);

  return null;
}
