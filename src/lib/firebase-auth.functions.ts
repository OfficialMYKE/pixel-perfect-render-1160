import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { z } from "zod";
import { extractFirebaseProfile } from "@/lib/firebase-claims";

export type FirebaseSessionResult =
  | { status: "ok"; tokenHash: string }
  | { status: "verify_email" }
  | { status: "invalid_token" }
  | { status: "rate_limited" }
  | { status: "unavailable" };

const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS_PER_WINDOW = 30;
const attemptsByAddress = new Map<string, number[]>();

function clientAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-real-ip") ??
    forwarded?.split(",")[0]?.trim() ??
    "unknown"
  );
}

function takeAttempt(address: string): boolean {
  const now = Date.now();
  const recent = (attemptsByAddress.get(address) ?? []).filter(
    (time) => now - time < ATTEMPT_WINDOW_MS,
  );
  if (recent.length >= MAX_ATTEMPTS_PER_WINDOW) {
    attemptsByAddress.set(address, recent);
    return false;
  }
  recent.push(now);
  attemptsByAddress.set(address, recent);
  if (attemptsByAddress.size > 5000) {
    for (const [key, times] of attemptsByAddress) {
      if (!times.some((time) => now - time < ATTEMPT_WINDOW_MS)) attemptsByAddress.delete(key);
    }
  }
  return true;
}

function serverEnv(name: string): string | undefined {
  const viteEnv = import.meta.env as Record<string, string | undefined>;
  const fromVite = viteEnv[name]?.trim();
  if (fromVite) return fromVite;
  const nodeEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env;
  return nodeEnv?.[name]?.trim() || undefined;
}

function firebaseProjectId(): string | undefined {
  return serverEnv("FIREBASE_PROJECT_ID") ?? serverEnv("VITE_FIREBASE_PROJECT_ID");
}

let firebaseJwks: ReturnType<typeof createRemoteJWKSet> | undefined;

function googleSecureTokenKeys() {
  firebaseJwks ??= createRemoteJWKSet(
    new URL(
      "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
    ),
  );
  return firebaseJwks;
}

async function verifyFirebaseIdToken(idToken: string, projectId: string) {
  try {
    const { payload } = await jwtVerify(idToken, googleSecureTokenKeys(), {
      issuer: `https://securetoken.google.com/${projectId}`,
      audience: projectId,
      algorithms: ["RS256"],
    });
    return payload as Record<string, unknown>;
  } catch {
    return null;
  }
}

// Canjea un ID token de Firebase (ya verificado) por una sesión de Supabase
// usando la tabla puente account_identities. Solo el servidor conoce el service role.
export const exchangeFirebaseSession = createServerFn({ method: "POST" })
  .inputValidator(z.object({ idToken: z.string().min(20).max(4096) }))
  .handler(async ({ data }): Promise<FirebaseSessionResult> => {
    if (!takeAttempt(clientAddress(getRequest()))) return { status: "rate_limited" };

    const projectId = firebaseProjectId();
    if (!projectId) {
      console.error("[firebase-auth] FIREBASE_PROJECT_ID / VITE_FIREBASE_PROJECT_ID is not set");
      return { status: "unavailable" };
    }

    const payload = await verifyFirebaseIdToken(data.idToken, projectId);
    const profile = payload ? extractFirebaseProfile(payload, Math.floor(Date.now() / 1000)) : null;
    if (!profile) return { status: "invalid_token" };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let userId: string | null = null;

    const mapped = await supabaseAdmin
      .from("account_identities")
      .select("user_id")
      .eq("firebase_uid", profile.uid)
      .maybeSingle();
    if (mapped.error) {
      console.error("[firebase-auth] identity lookup failed:", mapped.error.message);
      return { status: "unavailable" };
    }
    userId = mapped.data?.user_id ?? null;

    if (userId) {
      const existing = await supabaseAdmin.auth.admin.getUserById(userId);
      if (existing.error || !existing.data.user) {
        // La cuenta de Supabase ya no existe: se elimina el vínculo vencido y se reintenta.
        const dropped = await supabaseAdmin
          .from("account_identities")
          .delete()
          .eq("firebase_uid", profile.uid);
        if (dropped.error) {
          console.error("[firebase-auth] stale identity cleanup failed:", dropped.error.message);
          return { status: "unavailable" };
        }
        userId = null;
      }
    }

    if (!userId) {
      const lookup = await supabaseAdmin.rpc("account_user_id_by_email", {
        p_email: profile.email,
      });
      if (lookup.error) {
        console.error("[firebase-auth] email lookup failed:", lookup.error.message);
        return { status: "unavailable" };
      }
      const existingId = (lookup.data as string | null) ?? null;

      if (existingId) {
        // Vincular una cuenta de Supabase existente solo con el correo verificado:
        // evita que alguien se apropie de una cuenta ajena registrándose sin verificar.
        if (!profile.emailVerified) return { status: "verify_email" };
        userId = existingId;
      } else {
        const created = await supabaseAdmin.auth.admin.createUser({
          email: profile.email,
          email_confirm: true,
          user_metadata: {
            first_name: profile.firstName,
            last_name: profile.lastName,
            name: profile.displayName,
            avatar_url: profile.avatarUrl,
            firebase_uid: profile.uid,
            firebase_provider: profile.provider,
          },
        });
        if (created.error || !created.data.user) {
          const retry = await supabaseAdmin.rpc("account_user_id_by_email", {
            p_email: profile.email,
          });
          const retryId = (retry.data as string | null) ?? null;
          if (retryId && profile.emailVerified) {
            userId = retryId;
          } else {
            console.error("[firebase-auth] createUser failed:", created.error?.message);
            return { status: "unavailable" };
          }
        } else {
          userId = created.data.user.id;
        }
      }

      const linked = await supabaseAdmin
        .from("account_identities")
        .insert({
          firebase_uid: profile.uid,
          user_id: userId,
          email: profile.email,
          provider: profile.provider,
          email_verified: profile.emailVerified,
        })
        .select("user_id")
        .single();
      if (linked.error) {
        // Otra solicitud en paralelo pudo crear el vínculo; si no existe, es un conflicto real.
        const again = await supabaseAdmin
          .from("account_identities")
          .select("user_id")
          .eq("firebase_uid", profile.uid)
          .maybeSingle();
        if (again.data?.user_id) {
          userId = again.data.user_id;
        } else {
          console.error("[firebase-auth] identity link failed:", linked.error.message);
          return { status: "unavailable" };
        }
      } else {
        userId = linked.data.user_id;
      }
    }

    const account = await supabaseAdmin.auth.admin.getUserById(userId);
    const accountEmail = account.data.user?.email;
    if (account.error || !accountEmail) {
      console.error("[firebase-auth] account lookup failed:", account.error?.message);
      return { status: "unavailable" };
    }

    const touched = await supabaseAdmin
      .from("account_identities")
      .update({
        email: profile.email,
        provider: profile.provider,
        email_verified: profile.emailVerified,
        last_login_at: new Date().toISOString(),
      })
      .eq("firebase_uid", profile.uid);
    if (touched.error) {
      console.error("[firebase-auth] identity refresh failed:", touched.error.message);
    }

    // El token de un solo uso se canjea en el navegador con verifyOtp; nunca se envía correo.
    const link = await supabaseAdmin.auth.admin.generateLink({
      type: "magiclink",
      email: accountEmail,
    });
    const tokenHash = link.data.properties?.hashed_token;
    if (link.error || !tokenHash) {
      console.error("[firebase-auth] session link failed:", link.error?.message);
      return { status: "unavailable" };
    }

    return { status: "ok", tokenHash };
  });
