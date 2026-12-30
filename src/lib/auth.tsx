import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useServerFn } from "@tanstack/react-start";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { restoreFirebaseSession, signOutFirebase } from "@/lib/firebase-auth-client";
import { exchangeFirebaseSession } from "@/lib/firebase-auth.functions";

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  loading: true,
  signOut: async () => undefined,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const exchange = useServerFn(exchangeFirebaseSession);
  const exchangeRef = useRef(exchange);
  exchangeRef.current = exchange;

  useEffect(() => {
    let active = true;

    const settle = (next: Session | null) => {
      if (!active) return;
      setSession(next);
      setLoading(false);
    };

    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          settle(data.session);
          return;
        }
        if (await restoreFirebaseSession(exchangeRef.current)) {
          const restored = await supabase.auth.getSession();
          settle(restored.data.session);
          return;
        }
        settle(null);
      } catch {
        settle(null);
      }
    })();

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signOut = useCallback(async () => {
    await Promise.allSettled([supabase.auth.signOut(), signOutFirebase()]);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user: session?.user ?? null, session, loading, signOut }),
    [session, loading, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
