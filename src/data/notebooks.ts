import type { Product } from "./products";

type Notebook = {
  slug: string;
  brand: string;
  model: string;
  price: string;
  tag: string;
  cpu: string;
  storage: string;
  screen?: string;
  memory?: string;
  extras?: string[];
  photos?: number;
  battery?: string;
  graphics?: string;
  gaming?: boolean;
  warranty?: string | null;
  reviewed?: boolean;
  charger?: boolean;
  cardPayment?: string;
  installedSoftware?: string;
  catalogPublishedAt?: string;
};

const december24Publication = "2026-12-24T00:00:00-03:00";

const samsung = {
  brand: "Samsung",
  battery: "Bateria com boa duração",
  cardPayment: "Parcelamos no cartão (consulte taxas)",
};

const notebooks: Notebook[] = [
  {
    slug: "apple-macbook-air-2017-i5-128gb",
    brand: "Apple",
    model: "Apple MacBook Air 2017 i5",
    price: "R$ 1.699,99",
    tag: "MacBook Air",
    cpu: "Intel Core i5",
    memory: "8 GB RAM",
    storage: "SSD 128 GB",
    screen: "Tela 13,3”",
    extras: ["Teclado retroiluminado", "Wi-Fi de 5 GHz", "Bluetooth"],
    battery: "Bateria em bom estado",
  },
  {
    ...samsung,
    slug: "samsung-book-i5-11-128gb-1tb",
    model: "Samsung Book i5 11ª Geração",
    price: "R$ 1.999,99",
    tag: "Intel i5 11ª geração",
    cpu: "Intel Core i5 de 11ª geração",
    storage: "SSD 128 GB NVMe + HD 1 TB",
    photos: 5,
  },
  {
    ...samsung,
    slug: "samsung-i5-11-256gb",
    model: "Samsung i5 11ª Geração",
    price: "R$ 1.950,00",
    tag: "Intel i5 11ª geração",
    cpu: "Intel Core i5 de 11ª geração",
    storage: "SSD 256 GB NVMe",
  },
  {
    ...samsung,
    slug: "samsung-expert-i5-8-256gb",
    model: "Samsung Expert i5 8ª Geração",
    price: "R$ 1.799,99",
    tag: "Intel i5 8ª geração",
    cpu: "Intel Core i5 de 8ª geração",
    storage: "SSD 256 GB NVMe",
  },
  {
    slug: "asus-tuf-f15-i5-12500h-rtx-3050",
    brand: "Asus",
    model: "Asus TUF F15 i5-12500H",
    price: "R$ 4.199,99",
    tag: "RTX 3050",
    cpu: "Intel Core i5-12500H de 12ª geração",
    memory: "16 GB RAM DDR4",
    storage: "SSD 512 GB NVMe",
    screen: "Tela 15,6” Full HD 144 Hz",
    graphics: "RTX 3050 4 GB",
    gaming: true,
    reviewed: false,
    charger: false,
    extras: ["Wi-Fi 6 e Bluetooth", "Teclado americano", "Windows 11 instalado"],
  },
  {
    slug: "dell-inspiron-15-i5-13-512gb",
    brand: "Dell",
    model: "Dell Inspiron 15 i5 13ª Geração",
    price: "R$ 2.799,99",
    tag: "Intel i5 13ª geração",
    cpu: "Intel Core i5 de 13ª geração",
    storage: "SSD 512 GB NVMe",
    screen: "Tela 15,6” Full HD",
  },
  {
    slug: "acer-i5-7-128gb",
    brand: "Acer",
    model: "Acer i5 7ª Geração",
    price: "R$ 1.450,00",
    tag: "Intel i5 7ª geração",
    cpu: "Intel Core i5 de 7ª geração",
    storage: "SSD 128 GB",
    photos: 7,
  },
  {
    slug: "acer-aspire-5-ryzen-7-5700u-20gb",
    brand: "Acer",
    model: "Acer Aspire 5 Ryzen 7 5700U",
    price: "R$ 2.799,99",
    tag: "Ryzen 7",
    cpu: "AMD Ryzen 7 5700U",
    memory: "20 GB RAM DDR4",
    storage: "SSD 256 GB NVMe",
    extras: ["Modelo A515-45", "Wi-Fi e Bluetooth", "Teclado numérico", "Windows 11 instalado"],
  },
  {
    slug: "lenovo-ideapad-3i-i5-11-256gb",
    brand: "Lenovo",
    model: "Lenovo IdeaPad 3i i5 11ª Geração",
    price: "R$ 2.100,00",
    tag: "Intel i5 11ª geração",
    cpu: "Intel Core i5 de 11ª geração",
    storage: "SSD 256 GB NVMe",
    screen: "Tela 15,6” Full HD",
  },
  {
    slug: "lenovo-loq-i5-12450h-rtx-2050",
    brand: "Lenovo",
    model: "Lenovo LOQ i5-12450H",
    price: "R$ 4.150,00",
    tag: "RTX 2050",
    cpu: "Intel Core i5-12450H de 12ª geração",
    memory: "16 GB RAM DDR5",
    storage: "SSD 512 GB NVMe",
    screen: "Tela 15,6” Full HD",
    graphics: "RTX 2050 4 GB",
    gaming: true,
    reviewed: false,
    charger: false,
    warranty: null,
    photos: 5,
  },
  {
    ...samsung,
    slug: "samsung-i3-7-256gb",
    model: "Samsung i3 7ª Geração",
    price: "R$ 1.299,99",
    tag: "Intel i3 7ª geração",
    cpu: "Intel Core i3 de 7ª geração",
    memory: "4 GB RAM DDR4",
    storage: "SSD 256 GB NVMe",
    screen: "Tela 15,6” HD",
  },
  {
    slug: "lenovo-ideapad-3i-i3-10-128gb",
    brand: "Lenovo",
    model: "Lenovo IdeaPad 3i i3 10ª Geração",
    price: "R$ 1.499,00",
    tag: "Intel i3 10ª geração",
    cpu: "Intel Core i3 de 10ª geração",
    memory: "4 GB RAM DDR4",
    storage: "SSD 128 GB NVMe",
    screen: "Tela 15,6” HD",
  },
  {
    slug: "lenovo-ideapad-i5-10-256gb",
    brand: "Lenovo",
    model: "Lenovo IdeaPad i5 10ª Geração",
    price: "R$ 1.950,00",
    tag: "Intel i5 10ª geração",
    cpu: "Intel Core i5 de 10ª geração",
    storage: "SSD 256 GB NVMe",
    screen: "Tela 15,6” HD",
  },
  {
    slug: "lenovo-ideapad-3-ryzen-5-256gb",
    brand: "Lenovo",
    model: "Lenovo IdeaPad 3 Ryzen 5",
    price: "R$ 2.199,99",
    tag: "Ryzen 5",
    cpu: "AMD Ryzen 5",
    storage: "SSD 256 GB NVMe",
    screen: "Tela 15,6” HD",
    graphics: "Radeon 2 GB",
  },
  {
    slug: "acer-i5-1335u-512gb",
    brand: "Acer",
    model: "Acer i5 13ª Geração",
    price: "R$ 2.750,00",
    tag: "Intel i5 13ª geração",
    cpu: "Intel Core i5-1335U de 13ª geração",
    memory: "16 GB RAM DDR4",
    storage: "SSD 512 GB NVMe",
    screen: "Tela 14” Full HD",
    extras: ["Wi-Fi e Bluetooth", "Teclado americano", "Windows 11 instalado"],
  },
  {
    slug: "asus-i5-10-256gb",
    brand: "Asus",
    model: "Asus i5 10ª Geração",
    price: "R$ 1.950,00",
    tag: "Intel i5 10ª geração",
    cpu: "Intel Core i5 de 10ª geração",
    storage: "SSD 256 GB",
  },
  {
    slug: "acer-i5-8-128gb-1tb",
    catalogPublishedAt: december24Publication,
    brand: "Acer",
    model: "Acer i5 8ª Geração",
    price: "R$ 1.699,99",
    tag: "Intel i5 8ª geração",
    cpu: "Intel Core i5 de 8ª geração",
    storage: "SSD NVMe 128 GB + HD 1 TB",
  },
  {
    slug: "lenovo-ideapad-1-celeron-128gb",
    catalogPublishedAt: december24Publication,
    brand: "Lenovo",
    model: "Lenovo IdeaPad 1 Celeron",
    price: "R$ 1.350,00",
    tag: "Intel Celeron",
    cpu: "Intel Celeron",
    memory: "4 GB RAM DDR4",
    storage: "SSD 128 GB",
  },
  {
    slug: "samsung-i3-11-256gb",
    catalogPublishedAt: december24Publication,
    brand: "Samsung",
    model: "Samsung i3 11ª Geração",
    price: "R$ 1.650,00",
    tag: "Intel i3 11ª geração",
    cpu: "Intel Core i3 de 11ª geração",
    memory: "4 GB RAM DDR4",
    storage: "SSD NVMe 256 GB",
    screen: "Tela 15,6” Full HD",
    warranty: "90 dias (loja)",
    installedSoftware: "Office e programas instalados",
  },
  {
    slug: "lenovo-ideapad-gaming-3-i5-11-gtx-1650",
    catalogPublishedAt: december24Publication,
    brand: "Lenovo",
    model: "Lenovo IdeaPad Gaming 3 i5 11ª Geração",
    price: "R$ 2.899,99",
    tag: "GTX 1650",
    cpu: "Intel Core i5 de 11ª geração",
    memory: "16 GB RAM DDR4",
    storage: "SSD NVMe 512 GB",
    screen: "Tela 15,6” Full HD",
    graphics: "NVIDIA GeForce GTX 1650 4 GB",
    gaming: true,
  },
];

export const newNotebooks: Product[] = notebooks.map((item): Product => {
  const { slug, brand, model, price, tag, cpu, storage, graphics, cardPayment } = item;
  const memory = item.memory ?? "8 GB RAM DDR4";
  const screen = item.screen ?? "Tela 15,6”";
  const battery = item.battery ?? "Bateria em ótimo estado";
  const warranty = item.warranty === undefined ? "90 dias" : item.warranty;
  const dimensions = { width: 1200, height: 1600 };
  const gallery = Array.from({ length: item.photos ?? 4 }, (_, index) => ({
    src: `/images/product-gallery/${slug}-${String(index + 1).padStart(2, "0")}.jpg`,
    ...dimensions,
  }));
  const name = `Notebook - ${model} - ${memory.replace(/ DDR[45]$/, "")} / ${storage}`;
  return {
    staticSlug: slug,
    catalogPublishedAt: item.catalogPublishedAt,
    brand,
    name: graphics ? `${name} / ${graphics}` : name,
    price,
    previousPrice: "",
    tag,
    category: item.gaming ? ["gamer", "trabalho"] : ["estudo", "trabalho"],
    specs: [cpu, memory, storage, screen, ...(graphics ? [graphics] : [])],
    description: [
      "Especificações:",
      `• ${screen} e ${cpu}`,
      `• ${memory} e ${storage}`,
      graphics ? `• ${graphics}` : "",
      brand === "Apple" ? "• Teclado retroiluminado e Office instalado" : "• Windows 11 e Office instalados",
      `\n${battery}.${warranty ? ` Garantia de ${warranty}.` : ""}`,
      `À vista no PIX ou em dinheiro. ${cardPayment ?? "Até 12x no cartão (consulte taxas)"}.`,
    ].filter(Boolean).join("\n"),
    gallery,
    image: gallery[0].src,
    imageDimensions: dimensions,
    imageAlt: `${model} aberto, visto de frente`,
    metaListing: { condition: "used", availability: "in stock" },
    cardPayment,
    details: {
      extraSpecs: item.extras ?? ["Wi-Fi e Bluetooth", "Teclado numérico", "Windows 11 instalado"],
      condition: item.reviewed === false ? undefined : "Notebook revisado e funcionando perfeitamente",
      battery,
      includedItems: item.charger === false ? [] : ["carregador original"],
      installedSoftware: [item.installedSoftware ?? (brand === "Samsung" ? "Office instalado" : "Office e programas instalados")],
      warranty: warranty ?? undefined,
    },
  };
});
