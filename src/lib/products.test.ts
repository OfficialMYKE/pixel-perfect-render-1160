import { describe, expect, it } from "vitest";

import { mergeCatalog, products, getByCategory, getFeatured, searchProducts } from "./products";
import type { Product } from "./products";

function live(overrides: Partial<Product>): Product {
  return {
    slug: "chaqueta-demo",
    name: { en: "Demo Jacket", es: "Chaqueta Demo" },
    category: "hombre",
    sub: "jackets-coats",
    tags: ["new"],
    price: 100,
    sizes: ["M"],
    condition: "Excellent",
    brand: "Demo Brand",
    images: ["https://example.test/1.jpg"],
    description: { en: "Demo", es: "Demo" },
    ...overrides,
  };
}

describe("mergeCatalog", () => {
  it("returns the static archive unchanged when there is no live inventory", () => {
    expect(mergeCatalog([])).toEqual(products);
  });

  it("puts live inventory before the static archive", () => {
    const merged = mergeCatalog([live({})]);
    expect(merged[0]?.slug).toBe("chaqueta-demo");
    expect(merged).toHaveLength(products.length + 1);
  });

  it("suffixes live slugs that collide with the static archive", () => {
    const merged = mergeCatalog([live({ slug: products[0]!.slug })]);
    const collision = merged.find((p) => p.slug.startsWith(products[0]!.slug));
    expect(collision?.slug).toBe(`${products[0]!.slug}-2`);
    expect(new Set(merged.map((p) => p.slug)).size).toBe(merged.length);
  });

  it("keeps duplicate live slugs unique among themselves", () => {
    const merged = mergeCatalog([live({}), live({})]);
    const slugs = merged.map((p) => p.slug);
    expect(slugs).toContain("chaqueta-demo");
    expect(slugs).toContain("chaqueta-demo-2");
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe("helpers with an explicit catalog", () => {
  it("filters live products by category", () => {
    const merged = mergeCatalog([live({ category: "mujer", sub: "dresses-sets" })]);
    expect(getByCategory("mujer", merged).some((p) => p.slug === "chaqueta-demo")).toBe(true);
  });

  it("includes fresh live products in featured and search", () => {
    const merged = mergeCatalog([live({})]);
    expect(getFeatured(20, merged).some((p) => p.slug === "chaqueta-demo")).toBe(true);
    expect(searchProducts("demo brand", merged).some((p) => p.slug === "chaqueta-demo")).toBe(true);
  });
});
