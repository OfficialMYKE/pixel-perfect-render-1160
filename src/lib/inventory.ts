import { z } from "zod";
import { NAV_SUBS } from "@/lib/catalog";

export const IMAGE_BUCKET = "product-images";
export const MAX_IMAGES = 12;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const inventorySchema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre de la prenda.").max(160),
  description: z.string().trim().max(5000),
  category: z.enum(["hombre", "mujer", "ninos", "deportes", "accesorios"]),
  sub: z.string().min(1, "Selecciona el tipo de prenda."),
  brand: z.string().trim().max(160),
  price: z.number().finite().min(0).max(9999999999.99).refine(v => Math.abs(v * 100 - Math.round(v * 100)) < 0.0001, "Usa como máximo dos decimales."),
  stock: z.number().int().min(0).max(2147483647),
  sizes: z.array(z.string().trim().min(1).max(30)).max(30),
  images: z.array(z.string().regex(/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|png|webp)$/)).max(MAX_IMAGES),
}).superRefine((v, ctx) => {
  if (!NAV_SUBS[v.category]?.flatMap(g => g.items).some(i => i.slug === v.sub))
    ctx.addIssue({ code: "custom", path: ["sub"], message: "El tipo de prenda no pertenece a esta categoría." });
});
export type InventoryInput = z.infer<typeof inventorySchema>;
export function imageFileError(file: Pick<File, "type" | "size">): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return "Solo se admiten JPG, PNG o WebP.";
  if (file.size > MAX_IMAGE_BYTES) return "Cada foto debe pesar como máximo 10 MB.";
  if (!file.size) return "La foto está vacía.";
  return null;
}
