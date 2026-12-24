import { Button } from "@/components/ui/button";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import SiteChrome from "@/components/ui/site-chrome";
import ProductCard from "@/components/ui/product-card";
import { products, CATEGORIES, type Category } from "@/lib/products";
import { getCategoryLabel } from "@/lib/catalog";
import { Search } from "lucide-react";
import { filterArchive } from "@/lib/shop-filter";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/shop/")({
  validateSearch: (search: Record<string, unknown>): { q?: string; brand?: string } => ({
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {}),
    ...(typeof search["brand"] === "string" && search["brand"] ? { brand: search["brand"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Shop All \u2014 Authentic Vintage Store" },
      {
        name: "description",
        content:
          "Browse the full Authentic Vintage Store archive of one-of-one vintage streetwear.",
      },
      { property: "og:title", content: "Shop All \u2014 Authentic Vintage Store" },
      {
        property: "og:description",
        content:
          "Browse the full Authentic Vintage Store archive of one-of-one vintage streetwear.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ShopPage,
});

type Sort = "featured" | "price-asc" | "price-desc";

function ShopPage() {
  const { lang } = useLanguage();
  const search = Route.useSearch();
  const [query, setQuery] = useState(search.q ?? "");
  const [brand, setBrand] = useState(search.brand ?? "");
  useEffect(() => {
    setQuery(search.q ?? "");
    setBrand(search.brand ?? "");
  }, [search.q, search.brand]);
  const [category, setCategory] = useState<Category | "all">("all");
  const [sort, setSort] = useState<Sort>("featured");

  const visible = useMemo(
    () =>
      filterArchive(products, {
        query,
        category,
        sort,
        favoritesOnly: false,
        favorites: [],
        brands: brand ? [brand] : [],
      }),
    [category, sort, query, brand],
  );

  return (
    <SiteChrome>
      <div className="page">
        <header className="page__head">
          <p className="page__eyebrow">ARCHIVE</p>
          <h1 className="page__title">{lang === "es" ? "Todo el archivo" : "The full archive"}</h1>
          <p className="page__sub">
            {lang === "es"
              ? "Piezas únicas seleccionadas a mano. Cuando se van, se van."
              : "One-of-one pieces, hand-selected. When they're gone, they're gone."}
          </p>
        </header>

        <label className="archive-search">
          <Search size={18} aria-hidden="true" />
          <span className="visually-hidden">
            {lang === "es" ? "Buscar prendas" : "Search garments"}
          </span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={lang === "es" ? "Buscar prendas o marcas…" : "Search garments or brands…"}
          />
        </label>
        {brand && (
          <div className="archive-selected-brand">
            <span>
              {lang === "es" ? "Marca" : "Brand"}: {brand}
            </span>
            <Button variant="editorial" size="editorial" onClick={() => setBrand("")}>
              {lang === "es" ? "Quitar filtro" : "Clear filter"}
            </Button>
          </div>
        )}
        <div className="shop-toolbar">
          <div
            className="shop-toolbar__filters"
            role="group"
            aria-label={lang === "es" ? "Filtrar por categoría" : "Filter by category"}
          >
            {(["all", ...CATEGORIES] as const).map((c) => (
              <Button
                variant="editorial"
                size="editorial"
                key={c}
                className={`chip ${category === c ? "is-active" : ""}`}
                onClick={() => setCategory(c)}
                aria-pressed={category === c}
              >
                {c === "all" ? (lang === "es" ? "Todo" : "All") : getCategoryLabel(c, lang)}
              </Button>
            ))}
          </div>
          <label className="shop-toolbar__sort">
            <span>{lang === "es" ? "Ordenar" : "Sort"}</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="featured">{lang === "es" ? "Destacados" : "Featured"}</option>
              <option value="price-asc">
                {lang === "es" ? "Precio: menor" : "Price: low to high"}
              </option>
              <option value="price-desc">
                {lang === "es" ? "Precio: mayor" : "Price: high to low"}
              </option>
            </select>
          </label>
        </div>

        <p className="shop-count" aria-live="polite">
          {visible.length}{" "}
          {visible.length === 1
            ? lang === "es"
              ? "pieza"
              : "piece"
            : lang === "es"
              ? "piezas"
              : "pieces"}
        </p>

        {visible.length === 0 ? (
          <div className="empty-state">
            <p>
              {lang === "es"
                ? "No encontramos prendas con esos filtros."
                : "No pieces match those filters."}
            </p>
            <Button
              variant="editorial"
              size="editorial"
              onClick={() => {
                setQuery("");
                setBrand("");
                setCategory("all");
              }}
              className="btn btn--outline"
            >
              {lang === "es" ? "Ver todo" : "View all"}
            </Button>
          </div>
        ) : (
          <div className="product-grid">
            {visible.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        )}
      </div>
    </SiteChrome>
  );
}
