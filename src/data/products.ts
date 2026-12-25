import publishedCatalog from "./published-catalog.json" with { type: "json" };
import { newNotebooks } from "./notebooks";

export type ProductCategory = "gamer" | "estudo" | "trabalho";

export type ProductDetails = {
  extraSpecs?: string[];
  condition?: string;
  battery?: string;
  includedItems?: string[];
  installedSoftware?: string[];
  warranty?: string;
  note?: string;
};

export type ProductGalleryImage = {
  src: string;
  width: number;
  height: number;
  thumbnailSrc?: string;
  legacyVersion?: string;
};

export type MetaListing = {
  condition: "new" | "used" | "refurbished";
  availability: "in stock" | "out of stock";
};

export type Product = {
  kind?: "notebook" | "monitor";
  republished?: boolean;
  catalogSlug?: string;
  staticSlug?: string;
  catalogPublishedAt?: string;
  catalogPosition?: number;
  brand: string;
  name: string;
  description: string;
  price: string;
  cardPayment?: string;
  previousPrice: string;
  category: ProductCategory[];
  tag: string;
  specs: string[];
  image: string;
  imageLegacyVersion?: string;
  imageDimensions: { width: number; height: number };
  imageAlt: string;
  gallery: ProductGalleryImage[];
  details?: ProductDetails;
  metaListing?: MetaListing;
  homepageHighlight?: { until: string; selectedAt: string };
};

const portraitImageDimensions = { width: 453, height: 549 };
const squareImageDimensions = { width: 547, height: 549 };
const catalogPngDimensions = { width: 450, height: 544 };
const ideapadImageDimensions = { width: 456, height: 549 };

export function getProductSlug(product: Pick<Product, "brand" | "name" | "catalogSlug" | "staticSlug">) {
  if (product.catalogSlug) return product.catalogSlug;
  if (product.staticSlug) return product.staticSlug;

  return `${product.brand}-${product.name}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function getProductGallery(
  brand: string,
  name: string,
  imageCount: number,
  heights: number[] = [],
): ProductGalleryImage[] {
  const slug = getProductSlug({ brand, name });

  return Array.from({ length: imageCount }, (_, index) => ({
    src: `/images/product-gallery/${slug}-${String(index + 1).padStart(2, "0")}.jpg`,
    width: 768,
    height: heights[index] ?? 1024,
  }));
}

const ideapadCeleronGallery = getProductGallery("Lenovo", "IdeaPad 3i Celeron", 4)
  .map(({ src }) => ({ src, width: 1200, height: 1600 }));

const legacyProducts: Product[] = [
  {
    brand: "Lenovo",
    name: "LOQ 15",
    description: "Notebook gamer com Intel Core i5 e placa GeForce RTX 4050.",
    price: "R$ 5.999,00",
    previousPrice: "R$ 6.500,00",
    category: ["gamer"],
    tag: "Gamer · RTX 4050",
    specs: ["Intel Core i5-13450HX", "16 GB DDR5", "SSD NVMe 512 GB", "RTX 4050 6 GB", "Tela 15,6” Full HD"],
    image: "/images/lenovo-loq-15.jpg",
    imageDimensions: squareImageDimensions,
    imageAlt: "Notebook Lenovo LOQ aberto",
    gallery: getProductGallery("Lenovo", "LOQ 15", 4, [634, 582, 601, 605]),
    details: {
      extraSpecs: ["Wi-Fi e Bluetooth", "Teclado numérico", "Windows 11"],
      battery: "Em bom estado.",
      installedSoftware: ["Office e programas instalados"],
    },
  },
  {
    brand: "ASUS",
    name: "ROG Strix",
    description: "Configuração de alto desempenho com tela Full HD de 240 Hz.",
    price: "R$ 7.999,00",
    previousPrice: "R$ 12.000,00",
    category: ["gamer"],
    tag: "Gamer · RTX 4060",
    specs: ["Intel Core i9 14ª geração", "32 GB DDR5", "SSD NVMe 1 TB", "RTX 4060 8 GB", "Tela 16” Full HD 240 Hz"],
    image: "/images/asus-rog-strix.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook ASUS ROG Strix aberto",
    gallery: getProductGallery("ASUS", "ROG Strix", 6),
    details: {
      extraSpecs: ["Wi-Fi 6", "Bluetooth", "Teclado americano", "Windows 11"],
      battery: "Em bom estado.",
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias",
      note: "Notebook de alto desempenho para jogos e programas exigentes.",
    },
  },
  {
    brand: "Alienware",
    name: "Aurora 16",
    description: "Notebook gamer com tela Full HD de 120 Hz e GeForce RTX 3050.",
    price: "R$ 5.999,99",
    previousPrice: "R$ 6.899,00",
    category: ["gamer"],
    tag: "Gamer · RTX 3050",
    specs: ["Intel Core 7 240H", "16 GB DDR5", "SSD NVMe 512 GB", "RTX 3050 6 GB", "Tela 16” Full HD 120 Hz"],
    image: "/images/alienware-aurora-16.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook Alienware Aurora 16 aberto",
    gallery: getProductGallery("Alienware", "Aurora 16", 5),
    details: {
      extraSpecs: ["Wi-Fi e Bluetooth", "Teclado numérico", "Windows 11"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Boa duração.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office instalado"],
      warranty: "90 dias",
      note: "Alto desempenho para jogos e programas pesados.",
    },
  },
  {
    brand: "Lenovo",
    name: "Legion 5",
    description: "Notebook gamer com Intel Core i7 e GeForce RTX 2060.",
    price: "R$ 4.100,00",
    previousPrice: "R$ 4.500,00",
    category: ["gamer"],
    tag: "Gamer · RTX 2060",
    specs: ["Intel Core i7-10750H", "16 GB DDR4", "SSD NVMe 512 GB", "HD 1 TB", "RTX 2060 6 GB", "Tela 15,6”"],
    image: "/images/lenovo-legion-5.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook Lenovo Legion 5 aberto",
    gallery: getProductGallery("Lenovo", "Legion 5", 3),
    details: {
      extraSpecs: ["Wi-Fi e Bluetooth", "Teclado numérico", "Windows 11"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em ótimo estado.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias",
    },
  },
  {
    brand: "Apple",
    name: "MacBook Air 2015",
    description: "Tela de 13,3 polegadas e teclado retroiluminado, para trabalho e estudos.",
    price: "R$ 1.499,00",
    previousPrice: "R$ 1.750,00",
    category: ["estudo"],
    tag: "MacBook",
    specs: ["Intel Core i5", "8 GB RAM", "SSD 128 GB", "Tela 13,3”"],
    image: "/images/macbook-air-2015-catalog.png",
    imageDimensions: catalogPngDimensions,
    imageAlt: "MacBook Air 2015 prateado aberto",
    gallery: getProductGallery("Apple", "MacBook Air 2015", 4),
    details: {
      extraSpecs: ["Teclado retroiluminado", "Wi-Fi 5 GHz", "Bluetooth"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em bom estado.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias",
    },
  },
  {
    brand: "Lenovo",
    name: "Notebook 3i",
    description: "Notebook de 15,6 polegadas com teclado numérico e SSD NVMe.",
    price: "R$ 1.499,00",
    previousPrice: "R$ 1.550,00",
    category: ["estudo"],
    tag: "Intel 10ª geração",
    specs: ["Intel Core i3", "4 GB RAM DDR4", "SSD NVMe 128 GB", "Tela 15,6” HD"],
    image: "/images/lenovo-3i-catalog.png",
    imageDimensions: catalogPngDimensions,
    imageAlt: "Notebook Lenovo 3i cinza aberto",
    gallery: getProductGallery("Lenovo", "Notebook 3i", 4),
    details: {
      extraSpecs: ["Wi-Fi e Bluetooth", "Teclado numérico", "Windows 11"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em ótimo estado.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias",
    },
  },
  {
    brand: "Lenovo",
    name: "IdeaPad 3 Ryzen 5",
    description: "Notebook com Ryzen 5, SSD NVMe e gráficos Radeon.",
    price: "R$ 2.299,00",
    previousPrice: "R$ 2.550,00",
    category: ["estudo", "trabalho"],
    tag: "Ryzen 5",
    specs: ["Ryzen 5 5500U", "8 GB DDR4", "SSD NVMe 256 GB", "Radeon Graphics 2 GB", "Tela 15,6” Full HD"],
    image: "/images/ideapad-3-ryzen5.jpg",
    imageDimensions: ideapadImageDimensions,
    imageAlt: "Notebook Lenovo IdeaPad 3 Ryzen 5 aberto",
    gallery: getProductGallery("Lenovo", "IdeaPad 3 Ryzen 5", 4),
    details: {
      extraSpecs: ["Wi-Fi e Bluetooth", "Teclado numérico", "Windows 11"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em ótimo estado.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias",
    },
  },
  {
    brand: "ASUS",
    name: "VivoBook Ryzen 7",
    description: "Notebook com Ryzen 7, armazenamento NVMe e teclado numérico.",
    price: "R$ 2.499,00",
    previousPrice: "R$ 2.650,00",
    category: ["estudo", "trabalho"],
    tag: "Ryzen 7",
    specs: ["Ryzen 7 4800H", "12 GB DDR4", "SSD NVMe 256 GB", "Radeon RX Vega 7", "Tela 15,6” Full HD", "Wi-Fi e Bluetooth"],
    image: "/images/asus-vivobook-ryzen7.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook ASUS VivoBook Ryzen 7 aberto",
    gallery: getProductGallery("ASUS", "VivoBook Ryzen 7", 4),
    details: {
      extraSpecs: ["Teclado numérico", "Windows 11"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em bom estado.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias",
    },
  },
  {
    brand: "ASUS",
    name: "VivoBook i3",
    description: "Notebook para tarefas do dia a dia, com Windows 11 e teclado numérico.",
    price: "R$ 1.550,00",
    previousPrice: "R$ 1.650,00",
    category: ["estudo"],
    tag: "Intel Core i3",
    specs: ["Intel Core i3 10ª geração", "4 GB DDR4", "SSD NVMe 256 GB", "Tela 15,6” HD", "Wi-Fi e Bluetooth", "Windows 11"],
    image: "/images/asus-vivobook-i3.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook ASUS VivoBook i3 aberto",
    gallery: getProductGallery("ASUS", "VivoBook i3", 4),
    details: {
      extraSpecs: ["Teclado numérico"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em bom estado.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias",
    },
  },
  {
    brand: "Samsung",
    name: "Notebook i3 7ª geração",
    description: "Notebook revisado e funcionando perfeitamente.",
    price: "R$ 1.250,00",
    previousPrice: "R$ 1.350,00",
    category: ["estudo"],
    tag: "Revisado",
    specs: ["Intel Core i3 7ª geração", "4 GB DDR4", "SSD NVMe 256 GB", "Tela 15,6” HD", "Wi-Fi e Bluetooth", "Windows 11"],
    image: "/images/samsung-i3-7th.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook Samsung i3 aberto",
    gallery: getProductGallery("Samsung", "Notebook i3 7ª geração", 4),
    details: {
      extraSpecs: ["Teclado numérico"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Boa duração.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office instalado"],
      warranty: "90 dias",
    },
  },
  {
    brand: "Lenovo",
    name: "S145 i5 10ª geração",
    description: "Armazenamento combinado com SSD para o sistema e HD de 1 TB.",
    price: "R$ 1.799,00",
    previousPrice: "R$ 1.950,00",
    category: ["estudo"],
    tag: "SSD + HD",
    specs: ["Intel Core i5 10ª geração", "8 GB DDR4", "SSD SATA 128 GB", "HD 1 TB", "Tela 15,6” HD", "Wi-Fi e Bluetooth"],
    image: "/images/lenovo-s145-i5-10th.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook Lenovo S145 i5 aberto",
    gallery: getProductGallery("Lenovo", "S145 i5 10ª geração", 4),
    details: {
      extraSpecs: ["Teclado numérico", "Windows 11"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em ótimo estado.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias",
    },
  },
  {
    brand: "Lenovo",
    name: "S145 i5 8ª geração",
    description: "Notebook com SSD NVMe e HD de 1 TB para arquivos.",
    price: "R$ 1.499,99",
    previousPrice: "R$ 2.100,00",
    category: ["estudo"],
    tag: "SSD + HD",
    specs: ["Intel Core i5 8ª geração", "8 GB DDR4", "SSD NVMe 128 GB", "HD 1 TB", "Tela 15,6” HD"],
    image: "/images/lenovo-s145-i5-8th.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook Lenovo S145 i5 de 8ª geração aberto",
    gallery: getProductGallery("Lenovo", "S145 i5 8ª geração", 5),
    details: {
      extraSpecs: ["Wi-Fi e Bluetooth", "Teclado numérico", "Windows 11"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em ótimo estado.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias (loja)",
    },
  },
  {
    brand: "Lenovo",
    name: "3 Slim i5",
    description: "Notebook com Intel Core i5 de 13ª geração e 16 GB de memória.",
    price: "R$ 3.150,00",
    previousPrice: "R$ 3.250,00",
    category: ["estudo", "trabalho"],
    tag: "Intel 13ª geração",
    specs: ["Intel Core i5-13420H", "16 GB DDR5", "SSD NVMe 512 GB", "Intel UHD Graphics", "Tela 15,6” Full HD"],
    image: "/images/lenovo-3-slim.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook Lenovo 3 Slim aberto",
    gallery: getProductGallery("Lenovo", "3 Slim i5", 4),
    details: {
      extraSpecs: ["Wi-Fi e Bluetooth", "Teclado numérico", "Windows 11"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em ótimo estado.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias (loja)",
    },
  },
  {
    brand: "Lenovo",
    name: "IdeaPad i5 10ª geração",
    description: "Notebook com SSD NVMe, Windows 11 e teclado numérico.",
    price: "R$ 1.950,00",
    previousPrice: "R$ 2.150,00",
    category: ["estudo"],
    tag: "Intel Core i5",
    specs: ["Intel Core i5 10ª geração", "8 GB DDR4", "SSD NVMe 256 GB", "Tela 15,6” HD", "Wi-Fi e Bluetooth", "Windows 11"],
    image: "/images/lenovo-ideapad-i5-10th.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook Lenovo IdeaPad i5 aberto",
    gallery: getProductGallery("Lenovo", "IdeaPad i5 10ª geração", 8),
    details: {
      extraSpecs: ["Teclado numérico"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em ótimo estado.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias",
    },
  },
  {
    brand: "Lenovo",
    name: "IdeaPad Flex i7",
    description: "Modelo conversível 2 em 1, com tela Full HD de 14 polegadas.",
    price: "R$ 2.499,00",
    previousPrice: "R$ 2.650,00",
    category: ["estudo", "trabalho"],
    tag: "2 em 1",
    specs: ["Intel Core i7 10ª geração", "8 GB DDR4", "SSD NVMe 256 GB", "Tela 14” Full HD", "Wi-Fi e Bluetooth"],
    image: "/images/lenovo-ideapad-flex.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook conversível Lenovo IdeaPad Flex aberto",
    gallery: getProductGallery("Lenovo", "IdeaPad Flex i7", 6),
    details: {
      extraSpecs: ["Notebook 2 em 1", "Teclado numérico", "Windows 11"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em ótimo estado.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias",
    },
  },
  {
    brand: "Apple",
    name: "MacBook Air M2 2022",
    description: "MacBook Air com chip M2, tela de 13,3 polegadas e teclado retroiluminado.",
    price: "R$ 5.250,00",
    previousPrice: "R$ 5.500,00",
    category: ["estudo", "trabalho"],
    tag: "Apple M2",
    specs: ["Chip Apple M2", "8 GB RAM", "SSD 256 GB", "Tela 13,3”", "Teclado retroiluminado", "Bluetooth"],
    image: "/images/macbook-air-2022-m2.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "MacBook Air M2 aberto ao lado da caixa",
    gallery: getProductGallery("Apple", "MacBook Air M2 2022", 6),
    details: {
      extraSpecs: ["Wi-Fi 5 GHz", "Bateria com 25 ciclos"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em ótimo estado.",
      includedItems: ["Caixa original", "Carregador original"],
      installedSoftware: ["Office instalado"],
      warranty: "90 dias",
    },
  },
  {
    brand: "Acer",
    name: "Aspire 3",
    description: "Notebook com Intel Core i3-N305, 8 GB DDR5 e SSD NVMe.",
    price: "R$ 1.899,00",
    previousPrice: "R$ 1.950,00",
    category: ["estudo"],
    tag: "Intel Core i3",
    specs: ["Intel Core i3-N305", "8 GB DDR5", "SSD NVMe 256 GB", "Tela 15,6” Full HD"],
    image: "/images/acer-aspire-3.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook Acer Aspire 3 aberto",
    gallery: getProductGallery("Acer", "Aspire 3", 4),
    details: {
      extraSpecs: ["Wi-Fi e Bluetooth", "Teclado numérico", "Windows 11"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em ótimo estado.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias",
    },
  },
  {
    brand: "Acer",
    name: "Aspire 5 Ryzen 7",
    description: "Notebook com Ryzen 7, 12 GB de memória e SSD NVMe.",
    price: "R$ 2.599,00",
    previousPrice: "R$ 2.850,00",
    category: ["estudo", "trabalho"],
    tag: "Ryzen 7",
    specs: ["Ryzen 7 5700U", "12 GB DDR4", "SSD NVMe 256 GB", "Tela 15,6”", "Modelo A515-45"],
    image: "/images/acer-aspire-5-ryzen7.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook Acer Aspire 5 Ryzen 7 aberto",
    gallery: getProductGallery("Acer", "Aspire 5 Ryzen 7", 4),
  },
  {
    brand: "Dell",
    name: "Inspiron 15 3511",
    description: "Notebook com Intel Core i5 de 11ª geração e teclado retroiluminado.",
    price: "R$ 2.199,00",
    previousPrice: "R$ 2.450,00",
    category: ["estudo", "trabalho"],
    tag: "Intel 11ª geração",
    specs: ["Intel Core i5-1135G7", "8 GB DDR4", "SSD NVMe 256 GB", "Tela 15,6” Full HD", "Teclado retroiluminado"],
    image: "/images/dell-inspiron-15-3511.jpg",
    imageDimensions: portraitImageDimensions,
    imageAlt: "Notebook Dell Inspiron 15 3511 aberto",
    gallery: getProductGallery("Dell", "Inspiron 15 3511", 4),
    details: {
      extraSpecs: ["Wi-Fi e Bluetooth", "Teclado numérico", "Windows 11"],
      condition: "Revisado e funcionando perfeitamente.",
      battery: "Em ótimo estado.",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias",
    },
  },
];

const aocGallery = Array.from({ length: 5 }, (_, index) => ({
  src: `/images/product-gallery/aoc-gamer-27-144hz-0${index + 1}.jpg`,
  width: 1200,
  height: 1600,
}));

const currentProducts: Product[] = [
  {
    brand: "Lenovo",
    staticSlug: "lenovo-ideapad-3i-celeron",
    name: "Notebook - IdeaPad 3i Lenovo Celeron 10ª Geração - 4 GB RAM / SSD 128 GB",
    description: [
      "Especificações:",
      "• Tela de 15,6” e Intel Celeron de 10ª geração",
      "• 4 GB de RAM DDR4 e SSD de 128 GB",
      "• Windows 11 e Office instalados",
      "",
      "Revisado, com bateria em ótimo estado, carregador original e 90 dias de garantia.",
      "À vista no PIX ou em dinheiro. Até 12x no cartão (consulte taxas).",
    ].join("\n"),
    metaListing: { condition: "used", availability: "in stock" },
    price: "R$ 1.250,00",
    previousPrice: "",
    category: ["estudo", "trabalho"],
    tag: "Intel Celeron",
    specs: ["Intel Celeron de 10ª geração", "4 GB RAM DDR4", "SSD 128 GB", "Tela 15,6”"],
    image: ideapadCeleronGallery[0].src,
    imageDimensions: { width: 1200, height: 1600 },
    imageAlt: "Lenovo IdeaPad 3i prata aberto, com teclado numérico",
    gallery: ideapadCeleronGallery,
    details: {
      extraSpecs: ["Wi-Fi e Bluetooth", "Teclado numérico", "Windows 11 instalado"],
      condition: "Notebook revisado e funcionando perfeitamente",
      battery: "Bateria em ótimo estado",
      includedItems: ["Carregador original"],
      installedSoftware: ["Office e programas instalados"],
      warranty: "90 dias",
    },
  },
  ...newNotebooks,
  {
    kind: "monitor",
    staticSlug: "aoc-gamer-27-144hz",
    brand: "AOC",
    name: "Monitor Gamer 27” Full HD IPS - 144 Hz / 1 ms",
    price: "R$ 799,99",
    previousPrice: "",
    category: ["gamer"],
    tag: "Monitor 144 Hz",
    description: [
      "Especificações:",
      "• Tela plana de 27” Full HD com painel IPS antirreflexivo",
      "• 144 Hz e tempo de resposta de 1 ms",
      "• Compatível com FreeSync Premium e G-Sync",
      "",
      "Preço à vista. Até 12x no cartão (consulte taxas).",
    ].join("\n"),
    specs: [
      "Tela plana de 27” (16:9)",
      "Full HD (1920 × 1080)",
      "IPS, 144 Hz e 1 ms",
      "Acabamento antirreflexivo (3H) e iluminação W-LED",
      "Compatível com FreeSync Premium e G-Sync",
      "Brilho de 250 cd/m²",
      "Contraste estático de 1.000:1 e dinâmico de 20.000.000:1",
      "Ângulos de visão de 178° na horizontal e na vertical",
    ],
    image: aocGallery[0].src,
    imageDimensions: { width: 1200, height: 1600 },
    imageAlt: "Monitor gamer AOC de 27 polegadas com base preta e detalhes vermelhos",
    gallery: aocGallery,
  },
];

const { products: publishedProducts }: { products: Product[] | null } = publishedCatalog as { products: Product[] | null };

export const products = publishedProducts ?? [...legacyProducts, ...currentProducts];
export const localCatalog = {
  products: publishedProducts ?? currentProducts,
  hiddenProducts: publishedProducts ? [] : legacyProducts,
};
