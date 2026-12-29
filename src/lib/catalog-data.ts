import { queryOptions, useQuery } from "@tanstack/react-query";
import { listPublicProducts } from "./catalog.functions";
import { mergeCatalog, products, type Product } from "./products";

export const PUBLIC_CATALOG_QUERY_KEY = ["public-catalog"] as const;

/** Live inventory merged with the static archive. Loaders prefetch it for SSR;
 * components read the same cache, so the client never re-fetches on hydration. */
export function publicCatalogQueryOptions() {
  return queryOptions({
    queryKey: PUBLIC_CATALOG_QUERY_KEY,
    queryFn: async () => {
      try {
        return mergeCatalog(await listPublicProducts());
      } catch (error) {
        console.warn("Catálogo en vivo no disponible; mostrando el archivo estático.", error);
        return mergeCatalog([]);
      }
    },
    staleTime: 60_000,
    gcTime: 30 * 60_000,
  });
}

/** Merged catalog for shared UI (navbar, cart, recommendations). Falls back to
 * the static archive while the live query is still pending. */
export function useCatalog(): Product[] {
  const { data } = useQuery(publicCatalogQueryOptions());
  return data ?? products;
}
