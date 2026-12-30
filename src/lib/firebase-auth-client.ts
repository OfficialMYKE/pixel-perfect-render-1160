import type { Auth, User } from "firebase/auth";
import { supabase } from "@/integrations/supabase/client";
import type { FirebaseSessionResult } from "@/lib/firebase-auth.functions";

type FirebaseAuthApi = typeof import("firebase/auth");
type ExchangeFirebaseSession = (args: {
  data: { idToken: string };
}) => Promise<FirebaseSessionResult>;

interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  appId: string;
}

export type FirebaseAuthOutcome =
  | { status: "ok" }
  | { status: "redirecting" }
  | { status: "verify_email"; email: string }
  | { status: "invalid_credentials" }
  | { status: "invalid_email" }
  | { status: "email_in_use" }
  | { status: "weak_password" }
  | { status: "too_many_requests" }
  | { status: "different_method" }
  | { status: "popup_blocked" }
  | { status: "popup_closed" }
  | { status: "unavailable" }
  | { status: "unexpected" };

export function firebaseWebConfig(): FirebaseWebConfig | null {
  const env = import.meta.env as Record<string, string | undefined>;
  const apiKey = env["VITE_FIREBASE_API_KEY"]?.trim();
  const authDomain = env["VITE_FIREBASE_AUTH_DOMAIN"]?.trim();
  const projectId = env["VITE_FIREBASE_PROJECT_ID"]?.trim();
  const appId = env["VITE_FIREBASE_APP_ID"]?.trim();
  if (!apiKey || !authDomain || !projectId || !appId) return null;
  return { apiKey, authDomain, projectId, appId };
}

export function isFirebaseAuthEnabled(): boolean {
  return firebaseWebConfig() !== null;
}

let firebaseRuntime: Promise<{ auth: Auth; api: FirebaseAuthApi }> | null = null;

async function loadFirebase() {
  const config = firebaseWebConfig();
  if (!config) throw new Error("Firebase Auth is not configured");
  if (!firebaseRuntime) {
    firebaseRuntime = (async () => {
      const [appApi, api] = await Promise.all([import("firebase/app"), import("firebase/auth")]);
      const app =
        appApi.getApps().length > 0 ? appApi.getApp() : appApi.initializeApp({ ...config });
      return { auth: api.getAuth(app), api };
    })();
    firebaseRuntime.catch(() => {
      firebaseRuntime = null;
    });
  }
  return firebaseRuntime;
}

function firebaseErrorCode(error: unknown): string {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === "string") return code;
  }
  return "";
}

function mapFirebaseError(error: unknown): FirebaseAuthOutcome {
  switch (firebaseErrorCode(error)) {
    case "auth/invalid-email":
      return { status: "invalid_email" };
    case "auth/missing-password":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-credential":
      return { status: "invalid_credentials" };
    case "auth/email-already-in-use":
      return { status: "email_in_use" };
    case "auth/weak-password":
      return { status: "weak_password" };
    case "auth/too-many-requests":
      return { status: "too_many_requests" };
    case "auth/account-exists-with-different-credential":
      return { status: "different_method" };
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
    case "auth/user-cancelled":
      return { status: "popup_closed" };
    case "auth/popup-blocked":
    case "auth/operation-not-supported-in-this-environment":
      return { status: "popup_blocked" };
    case "auth/user-disabled":
      return { status: "unavailable" };
    default:
      console.error("[firebase-auth] unexpected Firebase error:", error);
      return { status: "unexpected" };
  }
}

async function completeBridge(
  exchange: ExchangeFirebaseSession,
  firebaseUser: User,
  api: FirebaseAuthApi,
): Promise<FirebaseAuthOutcome> {
  try {
    // Token forzado a refrescar: tras verificar el correo, la claim email_verified viaja aquí.
    const idToken = await firebaseUser.getIdToken(true);
    const result = await exchange({ data: { idToken } });
    if (result.status === "ok") {
      const { error } = await supabase.auth.verifyOtp({
        type: "magiclink",
        token_hash: result.tokenHash,
      });
      if (error) {
        console.error("[firebase-auth] Supabase session verification failed:", error.message);
        return { status: "unavailable" };
      }
      return { status: "ok" };
    }
    if (result.status === "verify_email") {
      await api.sendEmailVerification(firebaseUser).catch(() => undefined);
      return { status: "verify_email", email: firebaseUser.email ?? "" };
    }
    if (result.status === "rate_limited") return { status: "too_many_requests" };
    return { status: "unavailable" };
  } catch (error) {
    console.error("[firebase-auth] bridge exchange failed:", error);
    return { status: "unexpected" };
  }
}

function googleProvider(api: FirebaseAuthApi) {
  const provider = new api.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
}

export async function signInWithFirebasePassword(
  exchange: ExchangeFirebaseSession,
  email: string,
  password: string,
): Promise<FirebaseAuthOutcome> {
  try {
    const { auth, api } = await loadFirebase();
    const credential = await api.signInWithEmailAndPassword(auth, email, password);
    return await completeBridge(exchange, credential.user, api);
  } catch (error) {
    return mapFirebaseError(error);
  }
}

export async function signUpWithFirebasePassword(
  exchange: ExchangeFirebaseSession,
  input: { email: string; password: string; firstName?: string; lastName?: string },
): Promise<FirebaseAuthOutcome> {
  try {
    const { auth, api } = await loadFirebase();
    const credential = await api.createUserWithEmailAndPassword(auth, input.email, input.password);
    const displayName = [input.firstName?.trim(), input.lastName?.trim()].filter(Boolean).join(" ");
    if (displayName) {
      await api.updateProfile(credential.user, { displayName }).catch(() => undefined);
    }
    await api.sendEmailVerification(credential.user).catch(() => undefined);
    return await completeBridge(exchange, credential.user, api);
  } catch (error) {
    return mapFirebaseError(error);
  }
}

export async function signInWithFirebaseGoogle(
  exchange: ExchangeFirebaseSession,
): Promise<FirebaseAuthOutcome> {
  try {
    const { auth, api } = await loadFirebase();
    const credential = await api.signInWithPopup(auth, googleProvider(api));
    return await completeBridge(exchange, credential.user, api);
  } catch (error) {
    const outcome = mapFirebaseError(error);
    if (outcome.status === "popup_blocked") {
      try {
        const { auth, api } = await loadFirebase();
        await api.signInWithRedirect(auth, googleProvider(api));
        return { status: "redirecting" };
      } catch (redirectError) {
        return mapFirebaseError(redirectError);
      }
    }
    return outcome;
  }
}

export async function completeFirebaseGoogleRedirect(
  exchange: ExchangeFirebaseSession,
): Promise<FirebaseAuthOutcome | null> {
  try {
    const { auth, api } = await loadFirebase();
    const credential = await api.getRedirectResult(auth);
    if (!credential) return null;
    return await completeBridge(exchange, credential.user, api);
  } catch (error) {
    return mapFirebaseError(error);
  }
}

export async function recheckFirebaseEmailVerification(
  exchange: ExchangeFirebaseSession,
): Promise<FirebaseAuthOutcome> {
  try {
    const { auth, api } = await loadFirebase();
    const user = auth.currentUser;
    if (!user) return { status: "unavailable" };
    await user.reload();
    if (!user.emailVerified) return { status: "verify_email", email: user.email ?? "" };
    return await completeBridge(exchange, user, api);
  } catch (error) {
    return mapFirebaseError(error);
  }
}

// Si no hay sesión de Supabase pero Firebase sigue con una cuenta iniciada,
// canjea un ID token nuevo para recuperar la sesión sin pedir credenciales.
export async function restoreFirebaseSession(exchange: ExchangeFirebaseSession): Promise<boolean> {
  if (!isFirebaseAuthEnabled()) return false;
  try {
    const { auth } = await loadFirebase();
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) return false;
    const idToken = await user.getIdToken();
    const result = await exchange({ data: { idToken } });
    if (result.status !== "ok") return false;
    const { error } = await supabase.auth.verifyOtp({
      type: "magiclink",
      token_hash: result.tokenHash,
    });
    return !error;
  } catch {
    return false;
  }
}

export async function sendFirebasePasswordReset(email: string): Promise<FirebaseAuthOutcome> {
  try {
    const { auth, api } = await loadFirebase();
    await api.sendPasswordResetEmail(auth, email);
    return { status: "ok" };
  } catch (error) {
    const outcome = mapFirebaseError(error);
    // No revelar si el correo existe: con la protección anti-enumeración desactivada
    // Firebase devuelve user-not-found solo para cuentas inexistentes.
    return outcome.status === "invalid_credentials" ? { status: "ok" } : outcome;
  }
}

export async function signOutFirebase(): Promise<void> {
  if (!isFirebaseAuthEnabled()) return;
  try {
    const { auth, api } = await loadFirebase();
    await api.signOut(auth);
  } catch (error) {
    console.error("[firebase-auth] sign-out failed:", error);
  }
}
