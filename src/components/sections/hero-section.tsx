import Image from "next/image";

export function HeroSection() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> Seu próximo notebook está aqui</div>
        <h1>Mais tecnologia.<br /><span>Mais possibilidades.</span></h1>
        <p>
          Notebooks selecionados para estudar, trabalhar e criar. Escolha o seu
          e tire suas dúvidas direto com a gente.
        </p>
        <div className="hero-actions">
          <a className="button button-dark" href="#catalogo">Explorar notebooks <span aria-hidden="true">↓</span></a>
        </div>
      </div>
      <div className="hero-laptop-stage">
        <div className="hero-laptop-shadow" aria-hidden="true" />
        <div className="hero-laptop">
          <Image
            className="hero-laptop-photo"
            src="/images/lenovo-loq-15.jpg"
            alt="Notebook gamer Lenovo LOQ 15 aberto"
            width={547}
            height={549}
            sizes="(max-width: 640px) 75vw, (max-width: 1024px) 38vw, 340px"
            preload
          />
        </div>
      </div>
    </section>
  );
}
