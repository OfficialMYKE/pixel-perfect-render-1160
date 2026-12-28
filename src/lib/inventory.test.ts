import { describe, expect, it } from "vitest";
import { inventorySchema, imageFileError, MAX_IMAGE_BYTES, MAX_IMAGES } from "./inventory";

const product = { name: "Chaqueta vintage", description: "Algodón", category: "hombre", sub: "jackets-coats", brand: "", price: 45.5, stock: 2, sizes: ["M", "L"], images: [] };
const image = "11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222.jpg";

describe("Validación de prendas", () => {
  it("permite guardar una prenda sin fotos", () => { expect(inventorySchema.parse(product).images).toEqual([]); });
  it("permite varias imágenes hasta el máximo de doce", () => { expect(inventorySchema.parse({ ...product, images: Array(MAX_IMAGES).fill(image) }).images).toHaveLength(12); expect(inventorySchema.safeParse({ ...product, images: Array(MAX_IMAGES + 1).fill(image) }).success).toBe(false); });
  it("rechaza un tipo de prenda que no pertenece a la categoría", () => { expect(inventorySchema.safeParse({ ...product, sub: "not-a-type" }).success).toBe(false); });
  it("rechaza precios negativos o con más de dos decimales", () => { for (const price of [-1, 12.345]) expect(inventorySchema.safeParse({ ...product, price }).success).toBe(false); });
  it("rechaza existencias negativas o fraccionarias", () => { for (const stock of [-1, 1.5]) expect(inventorySchema.safeParse({ ...product, stock }).success).toBe(false); });
  it("requiere un nombre", () => { expect(inventorySchema.safeParse({ ...product, name: " " }).success).toBe(false); });
  it("admite JPG, PNG y WebP", () => { for (const type of ["image/jpeg", "image/png", "image/webp"]) expect(imageFileError({ type, size: MAX_IMAGE_BYTES })).toBeNull(); });
  it("rechaza archivos vacíos, formatos no admitidos y fotos mayores de 10 MB", () => { expect(imageFileError({ type: "image/png", size: 0 })).not.toBeNull(); expect(imageFileError({ type: "image/gif", size: 100 })).not.toBeNull(); expect(imageFileError({ type: "image/png", size: MAX_IMAGE_BYTES + 1 })).not.toBeNull(); });
});