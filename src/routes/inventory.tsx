import { createFileRoute } from "@tanstack/react-router";
import InventoryPage from "@/components/inventory/inventory-page";

export const Route = createFileRoute("/inventory")({
  validateSearch: (s: Record<string, unknown>): { q?: string; page?: number } => ({
    ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"].slice(0, 160) } : {}),
    ...(Number(s["page"]) > 0 ? { page: Math.floor(Number(s["page"])) } : {}),
  }),
  head: () => ({ meta: [
    { title: "Inventario — AVNYC" },
    { name: "description", content: "Administración privada de prendas y fotografías de AVNYC." },
    { property: "og:title", content: "Inventario — AVNYC" },
    { property: "og:description", content: "Administración privada de prendas y fotografías." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: InventoryPage,
});
