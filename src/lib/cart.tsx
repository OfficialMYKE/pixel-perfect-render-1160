import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { products, type Product } from "@/lib/products";
import { publicCatalogQueryOptions } from "@/lib/catalog-data";
import { useAuth } from "@/lib/auth";

export interface CartLine {
  slug: string;
  size: string;
  qty: number;
}

interface CartContextValue {
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (slug: string, size: string, qty?: number) => void;
  setQty: (slug: string, size: string, qty: number) => void;
  remove: (slug: string, size: string) => void;
  clear: () => void;
  detailedLines: Array<{ line: CartLine; product: Product }>;
}

const STORAGE_PREFIX = "avnyc-cart";

const CartContext = createContext<CartContextValue | null>(null);

function readStored(storageKey: string): CartLine[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Shape-only check: slugs are validated once the live catalog loads, so
    // inventory-backed cart lines survive a reload before the fetch resolves.
    return parsed.filter(
      (l): l is CartLine =>
        typeof l?.slug === "string" &&
        typeof l?.size === "string" &&
        typeof l?.qty === "number" &&
        l.qty > 0,
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const { data: catalog } = useQuery(publicCatalogQueryOptions());
  const storageKey = user ? `${STORAGE_PREFIX}:${user.id}` : null;

  useEffect(() => {
    if (authLoading) return;
    if (!storageKey) {
      setLines([]);
      setLoadedKey(null);
      return;
    }
    setLines(readStored(storageKey));
    setLoadedKey(storageKey);
  }, [authLoading, storageKey]);

  useEffect(() => {
    if (authLoading || !storageKey || loadedKey !== storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(lines));
    } catch {
      // storage full or unavailable — ignore
    }
  }, [lines, authLoading, storageKey, loadedKey]);

  const add = useCallback(
    (slug: string, size: string, qty = 1) => {
      if (!user) return;
      setLines((prev) => {
        const idx = prev.findIndex((l) => l.slug === slug && l.size === size);
        if (idx >= 0 && prev[idx]) {
          const current = prev[idx];
          const next = [...prev];
          next[idx] = {
            slug: current.slug,
            size: current.size,
            qty: Math.min(99, current.qty + qty),
          };
          return next;
        }
        return [...prev, { slug, size, qty }];
      });
    },
    [user],
  );

  const setQty = useCallback((slug: string, size: string, qty: number) => {
    setLines((prev) => {
      if (qty <= 0) return prev.filter((l) => !(l.slug === slug && l.size === size));
      return prev.map((l) =>
        l.slug === slug && l.size === size ? { ...l, qty: Math.min(99, qty) } : l,
      );
    });
  }, []);

  const remove = useCallback((slug: string, size: string) => {
    setLines((prev) => prev.filter((l) => !(l.slug === slug && l.size === size)));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<CartContextValue>(() => {
    const list = catalog ?? products;
    // Once the catalog is loaded, drop lines whose product no longer exists
    // (deleted inventory or stale storage). While pending, keep everything.
    const resolvable = catalog ? lines.filter((l) => catalog.some((p) => p.slug === l.slug)) : lines;
    const detailedLines = resolvable
      .map((line) => {
        const product = list.find((p) => p.slug === line.slug);
        return product ? { line, product } : null;
      })
      .filter((x): x is { line: CartLine; product: Product } => x !== null);

    const count = resolvable.reduce((sum, l) => sum + l.qty, 0);
    const subtotal = detailedLines.reduce(
      (sum, { line, product }) => sum + product.price * line.qty,
      0,
    );

    return { lines, count, subtotal, add, setQty, remove, clear, detailedLines };
  }, [lines, catalog, add, setQty, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
