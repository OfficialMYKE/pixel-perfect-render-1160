import { useEffect } from "react";
import { createFileRoute, notFound, Outlet, useRouterState } from "@tanstack/react-router";
import SiteChrome from "@/components/ui/site-chrome";
import CategoryHero from "@/components/ui/category-hero";
import CategoryCatalog from "@/components/ui/category-catalog";
import Recommendations from "@/components/ui/recommendations";
import { getByCategory, isValidCategory } from "@/lib/products";
import { publicCatalogQueryOptions, useCatalog } from "@/lib/catalog-data";
import { getCategoryLabel, getRecommendations } from "@/lib/catalog";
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
  const childActive = useRouterState({
    select: (state) => state.matches.at(-1)?.routeId === "/shop/$category/$sub",
  });

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [category]);

  if (childActive) return <Outlet />;

  return (
    <SiteChrome>
      <CategoryHero category={category} count={items.length} />
      <div className="page cat-page">
        <CategoryCatalog category={category} />
        <Recommendations
          targets={getRecommendations(category)}
          headingId="category-recs-title"
          title={lang === "es" ? "Sigue explorando" : "Keep exploring"}
        />
      </div>
    </SiteChrome>
  );
}
