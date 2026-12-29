import heroHombre from "@/assets/models/model-hoodie.jpg";
import heroMujer from "@/assets/models/model-varsity.jpg";
import heroNinos from "@/assets/products/kids-denim-jacket.jpg";
import heroDeportes from "@/assets/models/model-sports.png";
import heroAccesorios from "@/assets/products/trucker-cap-red.jpg";
import heroNuevos from "@/assets/models/model-workwear.jpg";
import heroOfertas from "@/assets/models/model-graphic-tee.jpg";
import { getCategoryLabel, getSubLabel } from "@/lib/catalog";
import { useLanguage } from "@/lib/i18n";

interface HeroCopy {
  image: string;
  position: string;
  kicker: { es: string; en: string };
  title: { es: string; en: string };
  tagline: { es: string; en: string };
}

const HERO_COPY = {
  hombre: {
    image: heroHombre,
    position: "center 22%",
    kicker: { es: "Sección hombre", en: "Men's section" },
    title: { es: "Hombre", en: "Men" },
    tagline: {
      es: "Chaquetas, denim y capas de archivo seleccionadas una por una en Nueva York.",
      en: "Archive jackets, denim and layers, picked one by one in New York.",
    },
  },
  mujer: {
    image: heroMujer,
    position: "center 30%",
    kicker: { es: "Sección mujer", en: "Women's section" },
    title: { es: "Mujer", en: "Women" },
    tagline: {
      es: "Piezas de una sola talla: punto, cuero y gráficos noventas.",
      en: "One-of-one pieces: knitwear, leather and nineties graphics.",
    },
  },
  ninos: {
    image: heroNinos,
    position: "center 40%",
    kicker: { es: "Sección infantil", en: "Kids' section" },
    title: { es: "Niños", en: "Kids" },
    tagline: {
      es: "Ropa infantil vintage en tallas de 4 a 10 años, lista para otra generación.",
      en: "Vintage kids' clothing in sizes 4 to 10, ready for another generation.",
    },
  },
  deportes: {
    image: heroDeportes,
    position: "center 22%",
    kicker: { es: "Sección deportes", en: "Sports section" },
    title: { es: "Deportes", en: "Sports" },
    tagline: {
      es: "Track jackets, jerseys y sneakers de archivo para la cancha y la calle.",
      en: "Archive track jackets, jerseys and sneakers for the court and the street.",
    },
  },
  accesorios: {
    image: heroAccesorios,
    position: "center 45%",
    kicker: { es: "Sección accesorios", en: "Accessories section" },
    title: { es: "Accesorios", en: "Accessories" },
    tagline: {
      es: "Gorras, bolsos, gafas y cuero para cerrar el look.",
      en: "Caps, bags, eyewear and leather to finish the look.",
    },
  },
  nuevos: {
    image: heroNuevos,
    position: "center 30%",
    kicker: { es: "Recién llegado", en: "Just arrived" },
    title: { es: "Nuevos", en: "New" },
    tagline: {
      es: "Lo último que entró al archivo. Recién revisado, recién colgado.",
      en: "The latest to enter the archive. Freshly checked, freshly hung.",
    },
  },
  ofertas: {
    image: heroOfertas,
    position: "center 25%",
    kicker: { es: "Precios rebajados", en: "Reduced prices" },
    title: { es: "Ofertas", en: "Sale" },
    tagline: {
      es: "Descuentos en piezas únicas. Cuando se van, se van.",
      en: "Discounts on one-of-one pieces. When they're gone, they're gone.",
    },
  },
} satisfies Record<string, HeroCopy>;

export default function CategoryHero({
  category,
  count,
  sub,
}: {
  category: string;
  count: number;
  sub?: string;
}) {
  const { lang } = useLanguage();
  const copy: HeroCopy = HERO_COPY[category as keyof typeof HERO_COPY] ?? HERO_COPY.hombre;
  const categoryLabel = getCategoryLabel(category, lang);
  const subLabel = sub ? getSubLabel(category, sub, lang) : null;
  const title = subLabel ?? copy.title[lang];
  const kicker = subLabel
    ? `${categoryLabel} · ${lang === "es" ? "Subcategoría" : "Subcategory"}`
    : copy.kicker[lang];
  const titleId = subLabel ? `sub-hero-title-${category}-${sub}` : `cat-hero-title-${category}`;
  const ctaHref = subLabel ? `#catalogo-${category}-${sub}` : `#catalogo-${category}`;
  const pieceLabel =
    count === 1 ? (lang === "es" ? "pieza" : "piece") : lang === "es" ? "piezas" : "pieces";

  return (
    <section className="cat-hero" aria-labelledby={titleId}>
      <img
        className="cat-hero__img"
        src={copy.image}
        alt=""
        aria-hidden="true"
        width={1600}
        height={2000}
        style={{ objectPosition: copy.position }}
        fetchPriority="high"
      />
      <div className="cat-hero__scrim" aria-hidden="true" />
      <div className="cat-hero__inner">
        <p className="cat-hero__eyebrow">
          <span className="cat-hero__dot" aria-hidden="true" />
          {kicker}
        </p>
        <h1 id={titleId} className={`cat-hero__title ${subLabel ? "cat-hero__title--sub" : ""}`}>
          {title}
        </h1>
        <div className="cat-hero__footer">
          <p className="cat-hero__tagline">{copy.tagline[lang]}</p>
          <div className="cat-hero__side">
            <p className="cat-hero__meta">
              {count} {pieceLabel} · 1 OF 1
            </p>
            <a className="cat-hero__cta" href={ctaHref}>
              {lang === "es" ? "Ver piezas" : "Shop pieces"}
              <span aria-hidden="true">↓</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
