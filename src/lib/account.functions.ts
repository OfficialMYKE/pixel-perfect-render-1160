import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

export type RegisterAccountResult =
  | { status: "created" }
  | { status: "exists" }
  | { status: "invalid" }
  | { status: "weak_password" }
  | { status: "rate_limited" }
  | { status: "unavailable" };

const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS_PER_WINDOW = 12;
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

export const registerAccount = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      email: z.string().max(254),
      password: z.string().min(1).max(200),
      firstName: z.string().max(80).optional(),
      lastName: z.string().max(80).optional(),
    }),
  )
  .handler(async ({ data }): Promise<RegisterAccountResult> => {
    const email = data.email.trim().toLowerCase();
    if (!z.email().safeParse(email).success) return { status: "invalid" };
    if (data.password.length < 8) return { status: "weak_password" };
    if (!takeAttempt(clientAddress(getRequest()))) return { status: "rate_limited" };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const lookup = await supabaseAdmin.rpc("account_email_exists", { p_email: email });
    if (lookup.error) {
      console.error("[account] email lookup failed:", lookup.error.message);
      return { status: "unavailable" };
    }
    if (lookup.data === true) return { status: "exists" };

    const created = await supabaseAdmin.auth.admin.createUser({
      email,
      password: data.password,
      email_confirm: true,
      user_metadata: {
        first_name: data.firstName?.trim() ?? "",
        last_name: data.lastName?.trim() ?? "",
      },
    });
    if (created.error) {
      const detail = `${created.error.message} ${created.error.code ?? ""}`.toLowerCase();
      if (
        detail.includes("already") ||
        detail.includes("exists") ||
        detail.includes("registered")
      ) {
        return { status: "exists" };
      }
      if (detail.includes("password")) return { status: "weak_password" };
      if (detail.includes("email") && detail.includes("invalid")) return { status: "invalid" };
      console.error("[account] create failed:", created.error.message);
      return { status: "unavailable" };
    }
    return { status: "created" };
  });
