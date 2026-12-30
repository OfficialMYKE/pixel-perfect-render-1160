export interface FirebaseProfile {
  uid: string;
  email: string;
  emailVerified: boolean;
  provider: string;
  displayName: string;
  firstName: string;
  lastName: string;
  avatarUrl: string;
}

const ALLOWED_PROVIDERS = new Set(["password", "google.com"]);
const CLOCK_SKEW_SECONDS = 60;

function claimText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function safeHttpsUrl(value: unknown): string {
  const raw = claimText(value, 512);
  if (!raw) return "";
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

// Valida las claims de un ID token de Firebase ya verificado (firma, iss, aud, exp los comprueba jose).
export function extractFirebaseProfile(
  payload: Record<string, unknown>,
  nowSeconds: number,
): FirebaseProfile | null {
  const uid = claimText(payload["sub"], 128);
  if (!uid) return null;

  const issuedAt = payload["iat"];
  if (!isFiniteNumber(issuedAt) || issuedAt > nowSeconds + CLOCK_SKEW_SECONDS) return null;

  const authTime = payload["auth_time"];
  if (!isFiniteNumber(authTime) || authTime > nowSeconds + CLOCK_SKEW_SECONDS) return null;

  const email = claimText(payload["email"], 254).toLowerCase();
  if (email.length < 3 || !email.includes("@")) return null;

  const emailVerified = payload["email_verified"];
  if (typeof emailVerified !== "boolean") return null;

  const firebaseClaim = payload["firebase"];
  const provider = claimText(
    typeof firebaseClaim === "object" && firebaseClaim !== null
      ? (firebaseClaim as Record<string, unknown>)["sign_in_provider"]
      : undefined,
    64,
  );
  if (!ALLOWED_PROVIDERS.has(provider)) return null;

  const fullName = claimText(payload["name"], 160);
  const nameParts = fullName.split(/\s+/).filter(Boolean);
  const firstName = claimText(payload["given_name"], 80) || (nameParts[0] ?? "");
  const lastName =
    claimText(payload["family_name"], 80) || nameParts.slice(1).join(" ").slice(0, 80);
  const displayName = fullName || [firstName, lastName].filter(Boolean).join(" ");

  return {
    uid,
    email,
    emailVerified,
    provider,
    displayName,
    firstName,
    lastName,
    avatarUrl: safeHttpsUrl(payload["picture"]),
  };
}
