import { useQuery } from "@tanstack/react-query";

export type SocialProvider = "google" | "apple" | "github";

interface AuthProviderSettings {
  google: boolean;
  apple: boolean;
  github: boolean;
}

const NONE: AuthProviderSettings = { google: false, apple: false, github: false };

export function useAuthProviders() {
  return useQuery({
    queryKey: ["auth-provider-settings"],
    enabled: typeof window !== "undefined",
    staleTime: 10 * 60_000,
    retry: false,
    queryFn: async (): Promise<AuthProviderSettings> => {
      const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
      const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;
      if (!url || !key) return NONE;
      try {
        const response = await fetch(`${url.replace(/\/+$/, "")}/auth/v1/settings`, {
          headers: { apikey: key },
        });
        if (!response.ok) return NONE;
        const data = (await response.json()) as {
          external?: Partial<Record<SocialProvider, boolean>>;
        };
        return {
          google: Boolean(data.external?.google),
          apple: Boolean(data.external?.apple),
          github: Boolean(data.external?.github),
        };
      } catch {
        return NONE;
      }
    },
  });
}
