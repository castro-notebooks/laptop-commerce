import Image from "next/image";
import Link from "next/link";

const profiles = [
  { category: "estudo", title: "Para estudo", image: "/images/product-gallery/lenovo-ideapad-3-ryzen-5-02.jpg", position: "center 53%" },
  { category: "trabalho", title: "Para trabalho", image: "/images/product-gallery/apple-macbook-air-m2-2022-06.jpg", position: "center 48%" },
  { category: "gamer", title: "Para jogos", image: "/images/product-gallery/asus-rog-strix-02.jpg", position: "center 52%" },
];

export function UseProfiles() {
  return (
    <section className="use-profiles section-wrap" aria-labelledby="profile-title">
      <h2 id="profile-title">Escolha pelo seu tipo de uso</h2>
      <div className="profile-grid">
        {profiles.map(({ category, title, image, position }) => (
          <Link className="profile-card" key={category} href={`/?category=${category}#catalogo`}>
            <Image
              src={image}
              alt=""
              fill
              sizes="(max-width: 560px) 92vw, (max-width: 1570px) 30vw, 470px"
              style={{ objectPosition: position }}
            />
            <strong>{title}</strong>
            <span aria-hidden="true">→</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
