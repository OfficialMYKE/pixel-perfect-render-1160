import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

interface FavoritesContextValue {
  slugs: string[];
  loading: boolean;
  pending: ReadonlySet<string>;
  toggle: (slug: string) => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue>({
  slugs: [],
  loading: false,
  pending: new Set(),
  toggle: async () => undefined,
});

function isDuplicate(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [slugs, setSlugs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setSlugs([]);
      setPending(new Set());
      setLoading(false);
      return;
    }

    let active = true;
    const userId = user.id;
    setLoading(true);
    void supabase
      .from("favorites")
      .select("product_slug")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        setSlugs(error ? [] : (data ?? []).map((row) => row.product_slug));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, authLoading]);

  const toggle = useCallback(
    async (slug: string) => {
      if (!user || pending.has(slug)) return;
      const userId = user.id;
      const wasSaved = slugs.includes(slug);

      setSlugs((current) =>
        wasSaved ? current.filter((item) => item !== slug) : [...current, slug],
      );
      setPending((current) => new Set(current).add(slug));

      const rollback = () =>
        setSlugs((current) =>
          wasSaved
            ? current.includes(slug)
              ? current
              : [...current, slug]
            : current.filter((item) => item !== slug),
        );

      try {
        const { error } = wasSaved
          ? await supabase
              .from("favorites")
              .delete()
              .eq("user_id", userId)
              .eq("product_slug", slug)
          : await supabase.from("favorites").insert({ user_id: userId, product_slug: slug });
        if (error && !isDuplicate(error)) rollback();
      } catch {
        rollback();
      } finally {
        setPending((current) => {
          const next = new Set(current);
          next.delete(slug);
          return next;
        });
      }
    },
    [user, slugs, pending],
  );

  const value = useMemo<FavoritesContextValue>(
    () => ({ slugs, loading, pending, toggle }),
    [slugs, loading, pending, toggle],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export const useFavorites = () => useContext(FavoritesContext);
