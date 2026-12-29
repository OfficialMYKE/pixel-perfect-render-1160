import photo_varsity_jacket_ny from "@/assets/products/varsity-jacket-ny.jpg";
import photo_racing_jacket_01 from "@/assets/products/racing-jacket-01.jpg";
import photo_leather_bomber from "@/assets/products/leather-bomber.jpg";
import photo_graphic_tee_archive from "@/assets/products/graphic-tee-archive.jpg";
import photo_selvedge_jeans_501 from "@/assets/products/selvedge-jeans-501.jpg";
import photo_workwear_chore_coat from "@/assets/products/workwear-chore-coat.jpg";
import photo_cropped_cardigan from "@/assets/products/cropped-cardigan.jpg";
import photo_leather_skirt_90s from "@/assets/products/leather-skirt-90s.jpg";
import photo_graphic_tee_womens from "@/assets/products/graphic-tee-womens.jpg";
import photo_nylon_track_jacket from "@/assets/products/nylon-track-jacket.jpg";
import photo_floral_midi_dress from "@/assets/products/floral-midi-dress.jpg";
import photo_kids_denim_jacket from "@/assets/products/kids-denim-jacket.jpg";
import photo_kids_crewneck from "@/assets/products/kids-crewneck.jpg";
import photo_trucker_cap_red from "@/assets/products/trucker-cap-red.jpg";
import photo_leather_belt_01 from "@/assets/products/leather-belt-01.jpg";
import photo_canvas_tote from "@/assets/products/canvas-tote.jpg";
import photo_aviator_sunglasses from "@/assets/products/aviator-sunglasses.jpg";
import photo_ribbed_beanie from "@/assets/products/ribbed-beanie.jpg";
import photo_silk_scarf from "@/assets/products/silk-scarf.jpg";
import photo_track_jacket_90s from "@/assets/products/track-jacket-90s.png";
import photo_basketball_jersey from "@/assets/products/basketball-jersey.png";
import photo_track_pants_stripe from "@/assets/products/track-pants-stripe.png";
import photo_running_sneakers_90s from "@/assets/products/running-sneakers-90s.png";
import photo_duffle_bag_sports from "@/assets/products/duffle-bag-sports.png";
import photo_sports_cap_vintage from "@/assets/products/sports-cap-vintage.png";
import { NAV_SUBS, slugify } from "@/lib/catalog";

export type Category = "hombre" | "mujer" | "ninos" | "deportes" | "accesorios";

export interface Product {
  slug: string;
  name: { en: string; es: string };
  category: Category;
  sub: string;
  tags: Array<"new" | "sale">;
  price: number;
  compareAt?: number;
  stock?: number;
  sizes: string[];
  condition: "Deadstock" | "Excellent" | "Very Good" | "Good";
  brand: string;
  images: string[];
  description: { en: string; es: string };
}

export const CATEGORIES: Category[] = ["hombre", "mujer", "ninos", "deportes", "accesorios"];

export const products: Product[] = [
  {
    slug: "varsity-jacket-ny",
    name: { en: "1990s Varsity Jacket", es: "Chaqueta Varsity años 90" },
    category: "hombre",
    sub: "jackets-coats",
    tags: ["new"],
    price: 189,
    sizes: ["S", "M", "L", "XL"],
    condition: "Excellent",
    brand: "Ralph Lauren Archive",
    images: [photo_varsity_jacket_ny],
    description: {
      en: "Hand-selected varsity jacket from a private NYC collection. Wool body, leather sleeves, chain-stitched letters. One of one.",
      es: "Chaqueta varsity seleccionada a mano de una colección privada en NYC. Cuerpo de lana, mangas de cuero, letras bordadas. Única.",
    },
  },
  {
    slug: "racing-jacket-01",
    name: { en: "Vintage Racing Jacket", es: "Chaqueta de Carrera Vintage" },
    category: "hombre",
    sub: "jackets-coats",
    tags: ["new"],
    price: 145,
    sizes: ["M", "L"],
    condition: "Very Good",
    brand: "Private Label",
    images: [photo_racing_jacket_01],
    description: {
      en: "Motorsport-inspired racing jacket with embroidered patches. Fully lined, zip front, boxy fit.",
      es: "Chaqueta de carreras inspirada en motorsport con parches bordados. Forrada, cierre frontal, corte amplio.",
    },
  },
  {
    slug: "leather-bomber",
    name: { en: "Leather Bomber", es: "Bomber de Cuero" },
    category: "hombre",
    sub: "jackets-coats",
    tags: [],
    price: 240,
    compareAt: 320,
    sizes: ["M", "L", "XL"],
    condition: "Good",
    brand: "Schott NYC",
    images: [photo_leather_bomber],
    description: {
      en: "Genuine leather bomber with a broken-in patina. Ribbed cuffs and hem, two front pockets.",
      es: "Bomber de cuero genuino con pátina natural. Puños y dobladillo acanalados, dos bolsillos frontales.",
    },
  },
  {
    slug: "graphic-tee-archive",
    name: { en: "Archive Graphic Tee", es: "Camiseta Gráfica de Archivo" },
    category: "hombre",
    sub: "t-shirts-polos",
    tags: ["new", "sale"],
    price: 48,
    compareAt: 65,
    sizes: ["S", "M", "L", "XL"],
    condition: "Very Good",
    brand: "Screen Stars",
    images: [photo_graphic_tee_archive],
    description: {
      en: "Faded single-stitch graphic tee from the early 90s. Soft hand, original print in excellent condition.",
      es: "Camiseta gráfica desvanecida de costura única, principios de los 90. Tacto suave, estampa original en excelente estado.",
    },
  },
  {
    slug: "selvedge-jeans-501",
    name: { en: "Selvedge Denim 501", es: "Denim Selvedge 501" },
    category: "hombre",
    sub: "vintage-jeans",
    tags: [],
    price: 128,
    sizes: ["30", "32", "34", "36"],
    condition: "Good",
    brand: "Levi's Archive",
    images: [photo_selvedge_jeans_501],
    description: {
      en: "Redline selvedge denim, straight leg, honest wear at the hem. Made in USA.",
      es: "Denim selvedge redline, corte recto, desgaste honesto en el dobladillo. Hecho en EE.UU.",
    },
  },
  {
    slug: "workwear-chore-coat",
    name: { en: "Chore Coat", es: "Chaqueta de Trabajo" },
    category: "hombre",
    sub: "jackets-coats",
    tags: ["sale"],
    price: 95,
    compareAt: 130,
    sizes: ["M", "L"],
    condition: "Very Good",
    brand: "Carhartt WIP",
    images: [photo_workwear_chore_coat],
    description: {
      en: "Triple-stitched cotton canvas chore coat with corduroy collar. Triple chest pocket.",
      es: "Chaqueta de trabajo en lona de algodón con costura triple y cuello de corduroy. Tres bolsillos de pecho.",
    },
  },
  {
    slug: "cropped-cardigan",
    name: { en: "Cropped Cardigan", es: "Cardigan Cropped" },
    category: "mujer",
    sub: "knitwear-cardigans",
    tags: ["new"],
    price: 72,
    sizes: ["XS", "S", "M"],
    condition: "Excellent",
    brand: "Hand Knit",
    images: [photo_cropped_cardigan],
    description: {
      en: "Hand-knit cropped cardigan with mother-of-pearl buttons. Perfect layering piece.",
      es: "Cardigan cropped tejido a mano con botones de nácar. Perfecta capa intermedia.",
    },
  },
  {
    slug: "leather-skirt-90s",
    name: { en: "90s Leather Skirt", es: "Falda de Cuero años 90" },
    category: "mujer",
    sub: "skirts-mini-maxi",
    tags: [],
    price: 110,
    sizes: ["XS", "S", "M"],
    condition: "Very Good",
    brand: "Private Label",
    images: [photo_leather_skirt_90s],
    description: {
      en: "High-waisted leather skirt with side zip. Sits just above the knee.",
      es: "Falda de cuero de cintura alta con cierre lateral. Llega justo sobre la rodilla.",
    },
  },
  {
    slug: "graphic-tee-womens",
    name: { en: "Baby Tee Graphic", es: "Baby Tee Gráfica" },
    category: "mujer",
    sub: "graphic-tees",
    tags: ["new", "sale"],
    price: 38,
    compareAt: 52,
    sizes: ["XS", "S", "M"],
    condition: "Good",
    brand: "Fruit of the Loom",
    images: [photo_graphic_tee_womens],
    description: {
      en: "Fitted baby tee with a faded 90s print. Slightly cropped body.",
      es: "Baby tee ajustada con estampa desvanecida de los 90. Cuerpo ligeramente cortado.",
    },
  },
  {
    slug: "nylon-track-jacket",
    name: { en: "Nylon Track Jacket", es: "Chaqueta Deportiva de Nylon" },
    category: "mujer",
    sub: "hoodies-sweatshirts",
    tags: [],
    price: 68,
    sizes: ["S", "M", "L"],
    condition: "Excellent",
    brand: "Nike Vintage",
    images: [photo_nylon_track_jacket],
    description: {
      en: "Color-blocked nylon track jacket with full zip and stand collar.",
      es: "Chaqueta deportiva de nylon en bloques de color con cierre completo y cuello alto.",
    },
  },
  {
    slug: "floral-midi-dress",
    name: { en: "Floral Midi Dress", es: "Vestido Midi Floral" },
    category: "mujer",
    sub: "dresses-sets",
    tags: ["sale"],
    price: 84,
    compareAt: 115,
    sizes: ["XS", "S", "M"],
    condition: "Very Good",
    brand: "Private Label",
    images: [photo_floral_midi_dress],
    description: {
      en: "Flowing floral midi with adjustable straps and a smocked bodice.",
      es: "Midi floral fluido con tirantes ajustables y cuerpo escarchado.",
    },
  },
  {
    slug: "kids-denim-jacket",
    name: { en: "Kids Denim Jacket", es: "Chaqueta de Mezclilla Infantil" },
    category: "ninos",
    sub: "outerwear-sweaters",
    tags: ["new"],
    price: 42,
    sizes: ["4Y", "6Y", "8Y", "10Y"],
    condition: "Excellent",
    brand: "Levi's Kids",
    images: [photo_kids_denim_jacket],
    description: {
      en: "Classic trucker jacket in faded indigo, sized for kids 4–10.",
      es: "Chaqueta trucker clásica en índigo desvanecido, tallas 4–10 años.",
    },
  },
  {
    slug: "kids-crewneck",
    name: { en: "Kids Crewneck", es: "Sudadera Infantil" },
    category: "ninos",
    sub: "outerwear-sweaters",
    tags: [],
    price: 34,
    sizes: ["4Y", "6Y", "8Y"],
    condition: "Good",
    brand: "Gap Kids",
    images: [photo_kids_crewneck],
    description: {
      en: "Soft cotton crewneck with a vintage college print.",
      es: "Sudadera de algodón suave con estampa vintage universitaria.",
    },
  },
  {
    slug: "trucker-cap-red",
    name: { en: "Trucker Cap", es: "Gorra Trucker" },
    category: "accesorios",
    sub: "snapbacks-trucker-caps",
    tags: ["new"],
    price: 32,
    sizes: ["One size"],
    condition: "Excellent",
    brand: "Vintage Deadstock",
    images: [photo_trucker_cap_red],
    description: {
      en: "Deadstock mesh trucker cap with a flat brim and snap closure.",
      es: "Gorra trucker deadstock con malla, visera plana y cierre snap.",
    },
  },
  {
    slug: "leather-belt-01",
    name: { en: "Leather Belt", es: "Cinturón de Cuero" },
    category: "accesorios",
    sub: "belts",
    tags: [],
    price: 45,
    sizes: ["32", "34", "36"],
    condition: "Good",
    brand: "Timberland",
    images: [photo_leather_belt_01],
    description: {
      en: "Full-grain leather belt with a brushed brass buckle. Honest patina.",
      es: "Cinturón de cuero de grano completo con hebilla de latón cepillado. Pátina honesta.",
    },
  },
  {
    slug: "canvas-tote",
    name: { en: "Canvas Tote", es: "Tote de Lona" },
    category: "accesorios",
    sub: "bags-totes",
    tags: ["sale"],
    price: 28,
    compareAt: 40,
    sizes: ["One size"],
    condition: "Very Good",
    brand: "Manhattan Portage",
    images: [photo_canvas_tote],
    description: {
      en: "Heavy-duty canvas tote with interior pocket and shoulder strap.",
      es: "Tote de lona resistente con bolsillo interior y correa de hombro.",
    },
  },
  {
    slug: "aviator-sunglasses",
    name: { en: "Aviator Sunglasses", es: "Gafas Aviador" },
    category: "accesorios",
    sub: "sunglasses",
    tags: ["new"],
    price: 58,
    sizes: ["One size"],
    condition: "Excellent",
    brand: "Ray-Ban Archive",
    images: [photo_aviator_sunglasses],
    description: {
      en: "Vintage aviators with gold frames and gradient lenses. Original case included.",
      es: "Aviador vintage con montura dorada y lentes degradadas. Estuche original incluido.",
    },
  },
  {
    slug: "ribbed-beanie",
    name: { en: "Ribbed Beanie", es: "Gorro de Punto" },
    category: "accesorios",
    sub: "beanies",
    tags: [],
    price: 28,
    sizes: ["One size"],
    condition: "Good",
    brand: "Vintage Deadstock",
    images: [photo_ribbed_beanie],
    description: {
      en: "Fine-gauge ribbed beanie with a folded cuff. Soft, warm, no branding.",
      es: "Gorro de punto acanalado con vuelta fina. Suave, cálido, sin marca.",
    },
  },
  {
    slug: "silk-scarf",
    name: { en: "Silk Scarf", es: "Bufanda de Seda" },
    category: "accesorios",
    sub: "scarves",
    tags: ["sale"],
    price: 22,
    compareAt: 30,
    sizes: ["One size"],
    condition: "Excellent",
    brand: "Private Label",
    images: [photo_silk_scarf],
    description: {
      en: "Printed silk scarf with hand-rolled edges. Wear it on your neck, hair, or bag.",
      es: "Bufanda de seda estampada con bordes enrollados a mano. Úsala en el cuello, el pelo o el bolso.",
    },
  },
  {
    slug: "nylon-track-jacket-90s",
    name: { en: "90s Nylon Track Jacket", es: "Chaqueta Deportiva de Nylon años 90" },
    category: "deportes",
    sub: "track-jackets",
    tags: ["new"],
    price: 78,
    sizes: ["S", "M", "L", "XL"],
    condition: "Excellent",
    brand: "Starter Archive",
    images: [photo_track_jacket_90s],
    description: {
      en: "Navy and red color-blocked nylon track jacket with white piping. Full zip, stand collar, elastic cuffs.",
      es: "Chaqueta deportiva de nylon en bloques azul marino y rojo con vivos blancos. Cierre completo, cuello alto y puños elásticos.",
    },
  },
  {
    slug: "basketball-jersey-23",
    name: { en: "Vintage Basketball Jersey", es: "Jersey de Básquetbol Vintage" },
    category: "deportes",
    sub: "sport-jerseys",
    tags: [],
    price: 64,
    sizes: ["M", "L", "XL"],
    condition: "Very Good",
    brand: "Sand Knit",
    images: [photo_basketball_jersey],
    description: {
      en: "Purple mesh basketball jersey with gold and white trim. Faded number 23 on the front, no stains.",
      es: "Jersey de básquetbol en malla morada con ribete dorado y blanco. Número 23 desvanecido al frente, sin manchas.",
    },
  },
  {
    slug: "striped-track-pants",
    name: { en: "Side-Stripe Track Pants", es: "Pantalón Deportivo con Franjas" },
    category: "deportes",
    sub: "trackpants",
    tags: [],
    price: 58,
    sizes: ["S", "M", "L", "XL"],
    condition: "Excellent",
    brand: "Adidas Archive",
    images: [photo_track_pants_stripe],
    description: {
      en: "Black nylon track pants with three white side stripes, drawstring waist and tapered elastic cuffs.",
      es: "Pantalón deportivo de nylon negro con tres franjas blancas laterales, cintura con cordón y puños elásticos.",
    },
  },
  {
    slug: "running-sneakers-90s",
    name: { en: "90s Running Sneakers", es: "Sneakers Running años 90" },
    category: "deportes",
    sub: "running-sneakers",
    tags: ["new"],
    price: 92,
    sizes: ["8", "9", "10", "11"],
    condition: "Very Good",
    brand: "New Balance Vintage",
    images: [photo_running_sneakers_90s],
    description: {
      en: "Grey suede and white mesh running sneakers with navy accents. Original laces, honest wear on the soles.",
      es: "Sneakers de running en gamuza gris y malla blanca con detalles azul marino. Cordones originales, desgaste honesto en la suela.",
    },
  },
  {
    slug: "sports-duffle-bag",
    name: { en: "Sports Duffle Bag", es: "Bolso Deportivo" },
    category: "deportes",
    sub: "duffle-bags",
    tags: ["sale"],
    price: 44,
    compareAt: 60,
    sizes: ["One size"],
    condition: "Excellent",
    brand: "Private Label",
    images: [photo_duffle_bag_sports],
    description: {
      en: "Navy nylon duffle with red webbing straps, side zip pockets and a detachable shoulder strap.",
      es: "Bolso deportivo de nylon azul marino con asas rojas, bolsillos laterales con cierre y correa desmontable.",
    },
  },
  {
    slug: "vintage-sports-cap",
    name: { en: "Sports Cap", es: "Gorra Deportiva" },
    category: "deportes",
    sub: "sports-caps",
    tags: [],
    price: 30,
    sizes: ["One size"],
    condition: "Good",
    brand: "Vintage Deadstock",
    images: [photo_sports_cap_vintage],
    description: {
      en: "Navy cotton cap with a red brim and embroidered crest. Adjustable strap, soft broken-in crown.",
      es: "Gorra de algodón azul marino con visera roja y escudo bordado. Correa ajustable y corona suavizada por el uso.",
    },
  },
];

/** Merges live inventory products (from Supabase) with the static archive.
 * Inventory items come first so fresh stock leads the catalog; slugs that
 * collide with the static archive (or with each other) get a numeric suffix. */
export function mergeCatalog(liveProducts: Product[]): Product[] {
  const used = new Set(products.map((p) => p.slug));
  const merged = liveProducts.map((p) => {
    let slug = p.slug;
    let n = 2;
    while (used.has(slug)) slug = `${p.slug}-${n++}`;
    used.add(slug);
    return slug === p.slug ? p : { ...p, slug };
  });
  return [...merged, ...products];
}

export function getProduct(slug: string, list: Product[] = products): Product | undefined {
  return list.find((p) => p.slug === slug);
}

export function isValidCategory(value: string): value is Category {
  return (CATEGORIES as string[]).includes(value);
}

export function getByCategory(category: string, list: Product[] = products): Product[] {
  if (category === "nuevos") return list.filter((p) => p.tags.includes("new"));
  if (category === "ofertas") return list.filter((p) => p.tags.includes("sale"));
  if (!isValidCategory(category)) return [];
  return list.filter((p) => p.category === category);
}

const SUB_ALIASES: Record<string, string> = {
  "levis-archivo": "levis-archive",
};

export function getBySub(category: string, sub: string, list: Product[] = products): Product[] {
  const key = SUB_ALIASES[sub] ?? sub;
  const inCategory = getByCategory(category, list);
  const direct = inCategory.filter((p) => p.sub === key);
  if (direct.length > 0) return direct;
  const brandLocal = inCategory.filter((p) => slugify(p.brand) === key);
  if (brandLocal.length > 0) return brandLocal;
  return list.filter((p) => slugify(p.brand) === key);
}

export function getSubsForCategory(category: string, list: Product[] = products): string[] {
  const withProducts = new Set(getByCategory(category, list).map((p) => p.sub));
  const groups = NAV_SUBS[category];
  const ordered: string[] = [];
  if (groups) {
    for (const group of groups) {
      for (const item of group.items) {
        if (withProducts.has(item.slug)) ordered.push(item.slug);
      }
    }
  }
  for (const slug of withProducts) {
    if (!ordered.includes(slug)) ordered.push(slug);
  }
  return ordered;
}

export function getFeatured(limit = 8, list: Product[] = products): Product[] {
  return list.filter((p) => p.tags.includes("new")).slice(0, limit);
}

export function getRelated(product: Product, limit = 4, list: Product[] = products): Product[] {
  const candidates = list.filter((p) => p.slug !== product.slug);
  const sameSub = candidates.filter(
    (p) => p.category === product.category && p.sub === product.sub,
  );
  const sameCategory = candidates.filter(
    (p) => p.category === product.category && p.sub !== product.sub,
  );
  const others = candidates.filter((p) => p.category !== product.category);
  return [...sameSub, ...sameCategory, ...others].slice(0, limit);
}

export function searchProducts(query: string, list: Product[] = products): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return list.filter((p) => {
    const haystack = [p.name.en, p.name.es, p.brand, p.sub, p.category].join(" ").toLowerCase();
    return haystack.includes(q);
  });
}
