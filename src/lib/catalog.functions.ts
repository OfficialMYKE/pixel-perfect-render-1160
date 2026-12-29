import { createServerFn } from "@tanstack/react-start";
import type { Tables } from "@/integrations/supabase/types";
import { slugify } from "./catalog";
import { IMAGE_BUCKET } from "./inventory";
import type { Category, Product } from "./products";

type Row = Tables<"inventory_products">;

const MAX_PRODUCTS = 200;
const SIGNED_URL_TTL_SECONDS = 7 * 24 * 60 * 60;
const SIGN_CHUNK_SIZE = 100;
const NEW_TAG_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;
const CACHE_TTL_MS = 60_000;

let catalogCache: { at: number; products: Product[] } | null = null;

/** Drops the in-process cache so admin saves show up immediately. */
export function invalidatePublicCatalogCache() {
  catalogCache = null;
}

function toProduct(row: Row, signedUrls: Map<string, string>): Product {
  const images = row.images
    .map((path) => signedUrls.get(path))
    .filter((url): url is string => Boolean(url));
  const created = Date.parse(row.created_at);
  const isNew = Number.isFinite(created) && Date.now() - created < NEW_TAG_WINDOW_MS;
  const description = row.description.trim() || row.name;
  return {
    slug: slugify(row.name) || `pieza-${row.id.slice(0, 8)}`,
    name: { en: row.name, es: row.name },
    category: row.category as Category,
    sub: row.sub,
    tags: isNew ? ["new"] : [],
    price: Number(row.price),
    stock: row.stock,
    sizes: row.sizes,
    condition: "Excellent",
    brand: row.brand.trim() || "Private Label",
    images,
    description: { en: description, es: description },
  };
}

/** Public, unauthenticated read of the live inventory, mapped to the store
 * catalog shape with signed image URLs. Service-role client: RLS only lets
 * admins read this table, so the public site can't use the anon key. */
export const listPublicProducts = createServerFn({ method: "GET" }).handler(async () => {
  if (catalogCache && Date.now() - catalogCache.at < CACHE_TTL_MS) return catalogCache.products;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("inventory_products")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id")
    .limit(MAX_PRODUCTS);
  if (error) throw new Error("No pudimos cargar el catálogo.");
  const rows = (data ?? []).filter((row) => row.images.length > 0);
  const paths = [...new Set(rows.flatMap((row) => row.images))];
  const signedUrls = new Map<string, string>();
  for (let i = 0; i < paths.length; i += SIGN_CHUNK_SIZE) {
    const chunk = paths.slice(i, i + SIGN_CHUNK_SIZE);
    const { data: signed, error: signError } = await supabaseAdmin.storage
      .from(IMAGE_BUCKET)
      .createSignedUrls(chunk, SIGNED_URL_TTL_SECONDS);
    if (signError) throw new Error("No pudimos firmar las fotos del catálogo.");
    for (const item of signed ?? []) {
      if (item.signedUrl && item.path && !item.error) signedUrls.set(item.path, item.signedUrl);
    }
  }
  const products = rows.map((row) => toProduct(row, signedUrls)).filter((p) => p.images.length > 0);
  catalogCache = { at: Date.now(), products };
  return products;
});
