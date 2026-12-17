"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { useCatalog } from "@/lib/catalog-context";

const brandsWithLogo = new Set(["Acer", "Alienware", "Apple", "ASUS", "Dell", "Lenovo", "Samsung"]);

export function BrandCarousel() {
  const { products } = useCatalog();
  const availableBrands = new Set(products.map(({ brand }) => brand));
  const brands = [...new Set([...brandsWithLogo, ...availableBrands])].sort();
  const trackRef = useRef<HTMLUListElement>(null);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    function syncPreference() {
      setReducedMotion(preference.matches);
    }
    syncPreference();
    preference.addEventListener("change", syncPreference);
    return () => preference.removeEventListener("change", syncPreference);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || paused || reducedMotion || !("IntersectionObserver" in window)) return;

    let isVisible = false;
    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
    }, { threshold: 0.5 });
    observer.observe(track);
    const timer = window.setInterval(() => {
      if (!isVisible || document.hidden || track.parentElement?.matches(":hover, :focus-within")) return;
      const remaining = track.scrollWidth - track.clientWidth;
      if (remaining <= 1) return;
      if (track.scrollLeft >= remaining - 2) {
        track.scrollTo({ left: 0 });
      } else {
        const first = track.children[0]?.getBoundingClientRect();
        const second = track.children[1]?.getBoundingClientRect();
        if (first && second) track.scrollBy({ left: second.left - first.left });
      }
    }, 3200);

    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [paused, reducedMotion]);

  function scrollBrands(direction: number) {
    const track = trackRef.current;
    if (track) track.scrollBy({ left: direction * track.clientWidth * 0.75 });
  }

  return (
    <section className="brand-section section-wrap" aria-labelledby="brand-title">
      <div className="brand-heading">
        <h2 id="brand-title">Marcas que trabalhamos</h2>
        {!reducedMotion && brands.length > 1 && (
          <button className="brand-autoplay" type="button" onClick={() => setPaused((value) => !value)}>
            {paused ? "Retomar rolagem" : "Pausar rolagem"}
          </button>
        )}
      </div>
      <div className="brand-carousel">
        <button type="button" aria-label="Marcas anteriores" onClick={() => scrollBrands(-1)}>‹</button>
        <ul className="brand-track" ref={trackRef}>
          {brands.map((brand) => {
            const content = (
              <>
                {brandsWithLogo.has(brand) && <Image src={`/images/brands/${brand.toLowerCase()}.svg`} alt="" width={88} height={44} unoptimized />}
                <span>{brand}</span>
              </>
            );

            return (
              <li key={brand}>
                {availableBrands.has(brand) ? (
                  <Link className="brand-item" href={`/?brand=${encodeURIComponent(brand)}#catalogo`}>{content}</Link>
                ) : (
                  <div className="brand-item">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
        <button type="button" aria-label="Próximas marcas" onClick={() => scrollBrands(1)}>›</button>
      </div>
    </section>
  );
}
