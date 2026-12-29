import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import ProductCard from "@/components/ui/product-card";
import { getByCategory, getSubsForCategory, type Product } from "@/lib/products";
import { useCatalog } from "@/lib/catalog-data";
import { getCategoryLabel, getSubLabel } from "@/lib/catalog";
import { useLanguage } from "@/lib/i18n";
import { availableSizes, brandCounts, filterArchive, type ShopSort } from "@/lib/shop-filter";

const CONDITIONS: Product["condition"][] = ["Deadstock", "Excellent", "Very Good", "Good"];
const CONDITION_LABELS: Record<Product["condition"], { es: string; en: string }> = {
  Deadstock: { es: "Deadstock", en: "Deadstock" },
  Excellent: { es: "Excelente", en: "Excellent" },
  "Very Good": { es: "Muy bueno", en: "Very good" },
  Good: { es: "Bueno", en: "Good" },
};
const GRID_COLUMNS = [2, 3, 4] as const;
type GridColumns = (typeof GRID_COLUMNS)[number];

function toggleValue<T extends string>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export default function CategoryCatalog({ category }: { category: string }) {
  const { lang } = useLanguage();
  const catalog = useCatalog();
  const title = getCategoryLabel(category, lang);

  const allItems = useMemo(() => getByCategory(category, catalog), [category, catalog]);
  const subSlugs = useMemo(() => getSubsForCategory(category, catalog), [category, catalog]);
  const sizeOptions = useMemo(() => availableSizes(allItems), [allItems]);
  const conditionOptions = useMemo(
    () => CONDITIONS.filter((condition) => allItems.some((p) => p.condition === condition)),
    [allItems],
  );
  const brandOptions = useMemo(() => brandCounts(allItems), [allItems]);
  const subCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of allItems) counts.set(p.sub, (counts.get(p.sub) ?? 0) + 1);
    return counts;
  }, [allItems]);

  const [query, setQuery] = useState("");
  const [subs, setSubs] = useState<string[]>([]);
  const [sizes, setSizes] = useState<string[]>([]);
  const [conditions, setConditions] = useState<string[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [sort, setSort] = useState<ShopSort>("featured");
  const [cols, setCols] = useState<GridColumns>(4);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    setQuery("");
    setSubs([]);
    setSizes([]);
    setConditions([]);
    setBrands([]);
    setSort("featured");
    setFiltersOpen(false);
  }, [category]);

  const visible = useMemo(
    () =>
      filterArchive(allItems, {
        query,
        category: "all",
        favoritesOnly: false,
        favorites: [],
        sort,
        sizes,
        types: subs,
        brands,
        conditions,
      }),
    [allItems, query, sort, sizes, subs, brands, conditions],
  );

  const activeCount =
    subs.length + sizes.length + conditions.length + brands.length + (query.trim() ? 1 : 0);

  const clearFilters = () => {
    setQuery("");
    setSubs([]);
    setSizes([]);
    setConditions([]);
    setBrands([]);
  };

  const text =
    lang === "es"
      ? {
          refine: "Refinar por",
          count: (n: number) => `${n} ${n === 1 ? "pieza" : "piezas"}`,
          search: `Buscar en ${title}…`,
          searchLabel: `Buscar prendas dentro de ${title}`,
          category: "Categoría",
          size: "Talla",
          condition: "Condición",
          brand: "Marca",
          clear: "Limpiar filtros",
          clearAll: "Limpiar todo",
          clearOne: (label: string) => `Quitar filtro ${label}`,
          sortBy: "Ordenar por",
          sortFeatured: "Recomendado",
          sortDiscount: "Mayor descuento",
          sortAsc: "Precio: menor a mayor",
          sortDesc: "Precio: mayor a menor",
          columns: "Columnas de la cuadrícula",
          columnsLabel: (n: number) => `${n} columnas`,
          all: `Todo ${title}`,
          shop: "Tienda",
          home: "Inicio",
          filters: "Filtros",
          empty: "No hay piezas con esos filtros.",
          viewAll: "Ver todo",
        }
      : {
          refine: "Refine by",
          count: (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`,
          search: `Search within ${title}…`,
          searchLabel: `Search garments within ${title}`,
          category: "Category",
          size: "Size",
          condition: "Condition",
          brand: "Brand",
          clear: "Clear filters",
          clearAll: "Clear all",
          clearOne: (label: string) => `Remove filter ${label}`,
          sortBy: "Sort by",
          sortFeatured: "Recommended",
          sortDiscount: "Biggest discount",
          sortAsc: "Price: low to high",
          sortDesc: "Price: high to low",
          columns: "Grid columns",
          columnsLabel: (n: number) => `${n} columns`,
          all: `All ${title}`,
          shop: "Shop",
          home: "Home",
          filters: "Filters",
          empty: "No pieces match those filters.",
          viewAll: "View all",
        };

  const isSpecial = category === "nuevos" || category === "ofertas";
  const barTitle = isSpecial ? title : text.all;

  const activeFilters: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (query.trim()) {
    activeFilters.push({
      key: "query",
      label: `“${query.trim()}”`,
      onRemove: () => setQuery(""),
    });
  }
  for (const sub of subs) {
    activeFilters.push({
      key: `sub-${sub}`,
      label: getSubLabel(category, sub, lang),
      onRemove: () => setSubs((prev) => prev.filter((value) => value !== sub)),
    });
  }
  for (const size of sizes) {
    activeFilters.push({
      key: `size-${size}`,
      label: `${text.size}: ${size}`,
      onRemove: () => setSizes((prev) => prev.filter((value) => value !== size)),
    });
  }
  for (const condition of conditions) {
    activeFilters.push({
      key: `condition-${condition}`,
      label: `${text.condition}: ${CONDITION_LABELS[condition as Product["condition"]][lang]}`,
      onRemove: () => setConditions((prev) => prev.filter((value) => value !== condition)),
    });
  }
  for (const brand of brands) {
    activeFilters.push({
      key: `brand-${brand}`,
      label: `${text.brand}: ${brand}`,
      onRemove: () => setBrands((prev) => prev.filter((value) => value !== brand)),
    });
  }

  return (
    <div id={`catalogo-${category}`} className="cat-layout">
      <div className="cat-mobile-bar">
        <button
          type="button"
          className="cat-filters-toggle"
          aria-expanded={filtersOpen}
          aria-controls="catalogo-filtros"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          {filtersOpen ? (lang === "es" ? "Ocultar filtros" : "Hide filters") : text.filters}
          {activeCount > 0 ? ` (${activeCount})` : ""}
        </button>
      </div>

      <aside
        id="catalogo-filtros"
        className={`cat-filters ${filtersOpen ? "is-open" : ""}`}
        aria-label={text.refine}
      >
        <div className="cat-filters__head">
          <h2 className="cat-filters__title">{text.refine}</h2>
          <p className="cat-filters__count">{text.count(allItems.length)}</p>
        </div>

        <label className="cat-filters__search">
          <Search size={16} strokeWidth={1.5} aria-hidden="true" />
          <span className="visually-hidden">{text.searchLabel}</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={text.search}
          />
        </label>

        {subSlugs.length > 0 && (
          <details className="cat-group" open>
            <summary>{text.category}</summary>
            <ul className="cat-group__list">
              {subSlugs.map((sub) => (
                <li key={sub}>
                  <label className="cat-check">
                    <input
                      type="checkbox"
                      checked={subs.includes(sub)}
                      onChange={() => setSubs((prev) => toggleValue(prev, sub))}
                    />
                    <span className="cat-check__label">{getSubLabel(category, sub, lang)}</span>
                    <span className="cat-check__count" aria-hidden="true">
                      {subCounts.get(sub) ?? 0}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </details>
        )}

        {sizeOptions.length > 0 && (
          <details className="cat-group" open>
            <summary>{text.size}</summary>
            <div className="cat-sizes" role="group" aria-label={text.size}>
              {sizeOptions.map((size) => {
                const active = sizes.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    className={`cat-size ${active ? "is-active" : ""}`}
                    aria-pressed={active}
                    onClick={() => setSizes((prev) => toggleValue(prev, size))}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </details>
        )}

        {conditionOptions.length > 0 && (
          <details className="cat-group" open>
            <summary>{text.condition}</summary>
            <ul className="cat-group__list">
              {conditionOptions.map((condition) => (
                <li key={condition}>
                  <label className="cat-check">
                    <input
                      type="checkbox"
                      checked={conditions.includes(condition)}
                      onChange={() => setConditions((prev) => toggleValue(prev, condition))}
                    />
                    <span className="cat-check__label">{CONDITION_LABELS[condition][lang]}</span>
                    <span className="cat-check__count" aria-hidden="true">
                      {allItems.filter((p) => p.condition === condition).length}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </details>
        )}

        {brandOptions.length > 0 && (
          <details className="cat-group" open>
            <summary>{text.brand}</summary>
            <ul className="cat-group__list">
              {brandOptions.map(({ brand, count }) => (
                <li key={brand}>
                  <label className="cat-check">
                    <input
                      type="checkbox"
                      checked={brands.includes(brand)}
                      onChange={() => setBrands((prev) => toggleValue(prev, brand))}
                    />
                    <span className="cat-check__label">{brand}</span>
                    <span className="cat-check__count" aria-hidden="true">
                      {count}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </details>
        )}
      </aside>

      <div className="cat-main">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">{text.home}</Link>
          <span aria-hidden="true"> / </span>
          <Link to="/shop">{text.shop}</Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{title}</span>
        </nav>

        <div className="cat-bar">
          <div className="cat-bar__lead">
            <h2 className="cat-bar__title">{barTitle}</h2>
            <p className="cat-bar__count" aria-live="polite">
              {text.count(visible.length)}
            </p>
          </div>
          <div className="cat-bar__tools">
            <label className="cat-sort">
              <span>{text.sortBy}</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as ShopSort)}>
                <option value="featured">{text.sortFeatured}</option>
                <option value="discount">{text.sortDiscount}</option>
                <option value="price-asc">{text.sortAsc}</option>
                <option value="price-desc">{text.sortDesc}</option>
              </select>
            </label>
            <div className="cat-cols" role="group" aria-label={text.columns}>
              {GRID_COLUMNS.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`cat-cols__btn ${cols === n ? "is-active" : ""}`}
                  aria-pressed={cols === n}
                  aria-label={text.columnsLabel(n)}
                  onClick={() => setCols(n)}
                >
                  {Array.from({ length: n }).map((_, index) => (
                    <span key={index} aria-hidden="true" />
                  ))}
                </button>
              ))}
            </div>
          </div>
        </div>

        {activeFilters.length > 0 && (
          <div className="cat-active">
            {activeFilters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                className="cat-active__chip"
                aria-label={text.clearOne(filter.label)}
                onClick={filter.onRemove}
              >
                {filter.label}
                <X size={12} strokeWidth={1.5} aria-hidden="true" />
              </button>
            ))}
            <button type="button" className="cat-clear" onClick={clearFilters}>
              {text.clearAll}
            </button>
          </div>
        )}

        {visible.length === 0 ? (
          <div className="empty-state">
            <p>{text.empty}</p>
            <button type="button" className="btn btn--outline" onClick={clearFilters}>
              {text.clear}
            </button>
          </div>
        ) : (
          <div className={`cat-grid cat-grid--cols-${cols}`}>
            {visible.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
