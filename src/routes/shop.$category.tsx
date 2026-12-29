import { createFileRoute, Link, notFound, Outlet, useRouterState } from "@tanstack/react-router";
import SiteChrome from "@/components/ui/site-chrome";
import ProductCard from "@/components/ui/product-card";
import Recommendations from "@/components/ui/recommendations";
import { getByCategory, getSubsForCategory, isValidCategory } from "@/lib/products";
import { publicCatalogQueryOptions, useCatalog } from "@/lib/catalog-data";
import { getCategoryLabel, getRecommendations, getSubLabel } from "@/lib/catalog";
import { useLanguage } from "@/lib/i18n";

export const Route = createFileRoute("/shop/$category")({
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
      { title: `${getCategoryLabel(params.category, "en")} — Authentic Vintage Store` },
      {
        name: "description",
        content: `Explore ${getCategoryLabel(params.category, "en")} vintage clothing, prices and available sizes.`,
      },
      {
        property: "og:title",
        content: `${getCategoryLabel(params.category, "en")} — Authentic Vintage Store`,
      },
      {
        property: "og:description",
        content: `Explore ${getCategoryLabel(params.category, "en")} vintage clothing, prices and available sizes.`,
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CategoryPage,
});

function CategoryPage() {
  const { category } = Route.useParams();
  const { lang } = useLanguage();
  const catalog = useCatalog();
  const items = getByCategory(category, catalog);
  const title = getCategoryLabel(category, lang);
  const subs = getSubsForCategory(category, catalog);
  const childActive = useRouterState({
    select: (state) => state.matches.at(-1)?.routeId === "/shop/$category/$sub",
  });
  if (childActive) return <Outlet />;

  return (
    <SiteChrome>
      <div className="page">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/shop">{lang === "es" ? "Tienda" : "Shop"}</Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">{title}</span>
        </nav>

        <header className="page__head">
          <p className="page__eyebrow">{title}</p>
          <h1 className="page__title">{title}</h1>
          <p className="page__sub">
            {items.length}{" "}
            {items.length === 1
              ? lang === "es"
                ? "pieza"
                : "piece"
              : lang === "es"
                ? "piezas"
                : "pieces"}
          </p>
        </header>

        {subs.length > 0 && (
          <div className="chip-row">
            {subs.map((sub) => (
              <Link key={sub} to="/shop/$category/$sub" params={{ category, sub }} className="chip">
                {getSubLabel(category, sub, lang)}
              </Link>
            ))}
          </div>
        )}

        {items.length === 0 ? (
          <div className="empty-state">
            <p>
              {lang === "es"
                ? "No hay piezas en esta categoría todavía."
                : "No pieces in this category yet."}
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

        <Recommendations
          targets={getRecommendations(category)}
          headingId="category-recs-title"
          title={lang === "es" ? "Sigue explorando" : "Keep exploring"}
        />
      </div>
    </SiteChrome>
  );
}
