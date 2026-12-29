const NEXT_KEY = "avnyc-auth-next";

export function safeNextPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  return value;
}

export function authRedirectUrl(): string {
  const proxy = import.meta.env["VITE_DEV_SUPABASE_REDIRECT_URL"] as string | undefined;
  return proxy || `${window.location.origin}/auth/callback`;
}

export function rememberNextPath(path: string) {
  const safe = safeNextPath(path);
  if (!safe) return;
  try {
    sessionStorage.setItem(NEXT_KEY, safe);
  } catch {
    // Storage can be blocked in embedded previews; the default destination still works.
  }
}

export function consumeNextPath(): string {
  let stored: string | null = null;
  try {
    stored = sessionStorage.getItem(NEXT_KEY);
    sessionStorage.removeItem(NEXT_KEY);
  } catch {
    // Ignore blocked storage and fall back to the query string.
  }
  const fromStorage = safeNextPath(stored);
  if (fromStorage) return fromStorage;
  if (typeof window !== "undefined") {
    const fromQuery = safeNextPath(new URLSearchParams(window.location.search).get("next"));
    if (fromQuery) return fromQuery;
  }
  return "/";
}

export function currentPath(): string {
  return `${window.location.pathname}${window.location.search}${window.location.hash}`;
}
