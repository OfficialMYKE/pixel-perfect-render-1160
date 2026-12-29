import { useEffect } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import SiteChrome from "@/components/ui/site-chrome";
import CategoryHero from "@/components/ui/category-hero";
import ProductCard from "@/components/ui/product-card";
import Recommendations from "@/components/ui/recommendations";
import { getBySub, isValidCategory } from "@/lib/products";
import { publicCatalogQueryOptions, useCatalog } from "@/lib/catalog-data";
import { getCategoryLabel, getRecommendations, getSubLabel } from "@/lib/catalog";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/shop/$category/$sub")({
  loader: ({ context, params }) => {
    const valid =
      isValidCategory(params.category) ||
      params.category === "nuevos" ||
      params.category === "ofertas";
    if (!valid) throw notFound();
    return context.queryClient.query(publicCatalogQueryOptions());
  },
  head: ({ params }) => ({
    meta: [
      { title: `${getSubLabel(params.category, params.sub, "en")} — Authentic Vintage Store` },
      {
        name: "description",
        content: `Browse ${getSubLabel(params.category, params.sub, "en")} in the ${getCategoryLabel(params.category, "en")} vintage archive.`,
      },
      {
        property: "og:title",
        content: `${getSubLabel(params.category, params.sub, "en")} — Authentic Vintage Store`,
      },
      {
        property: "og:description",
        content: `Browse ${getSubLabel(params.category, params.sub, "en")} in the ${getCategoryLabel(params.category, "en")} vintage archive.`,
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SubCategoryPage,
});

function SubCategoryPage() {
  const { category, sub } = Route.useParams();
  const { lang } = useLanguage();
  const catalog = useCatalog();
  const items = getBySub(category, sub, catalog);
  const title = getSubLabel(category, sub, lang);
  const categoryLabel = getCategoryLabel(category, lang);
  const recommendations = getRecommendations(sub);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [category, sub]);

  const pieceLabel =
    items.length === 1 ? (lang === "es" ? "pieza" : "piece") : lang === "es" ? "piezas" : "pieces";

  return (
    <SiteChrome>
      <CategoryHero category={category} sub={sub} count={items.length} />
      <div className="page cat-page">
        <div id={`catalogo-${category}-${sub}`} className="sub-catalog">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/shop">{lang === "es" ? "Tienda" : "Shop"}</Link>
            <span aria-hidden="true"> / </span>
            <Link to="/shop/$category" params={{ category }}>
              {categoryLabel}
            </Link>
            <span aria-hidden="true"> / </span>
            <span aria-current="page">{title}</span>
          </nav>

          <div className="cat-bar">
            <div className="cat-bar__lead">
              <h2 className="cat-bar__title">{lang === "es" ? `Todo ${title}` : `All ${title}`}</h2>
              <p className="cat-bar__count" aria-live="polite">
                {items.length} {pieceLabel}
              </p>
            </div>
            <div className="cat-bar__tools">
              <Link to="/shop/$category" params={{ category }} className="btn btn--outline">
                {lang === "es" ? `Ver todo ${categoryLabel}` : `View all ${categoryLabel}`}
              </Link>
            </div>
          </div>

          {items.length === 0 ? (
            <div className="empty-state">
              <p>
                {lang === "es"
                  ? "No hay piezas en esta subcategoría. Explora el archivo completo."
                  : "No pieces in this subcategory. Explore the full archive."}
              </p>
              <Link to="/shop" className="btn btn--outline">
                {lang === "es" ? "Ver todo" : "View all"}
              </Link>
            </div>
          ) : (
            <div className="product-grid">
              {items.map((p) => (
                <ProductCard key={p.slug} product={p} />
              ))}
            </div>
          )}
        </div>

        <Recommendations
          targets={recommendations}
          headingId="sub-recs-title"
          title={
            items.length === 0
              ? lang === "es"
                ? "Prueba estas categorías"
                : "Try these categories"
              : undefined
          }
        />
      </div>
    </SiteChrome>
  );
}
