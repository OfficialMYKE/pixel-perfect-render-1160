import { useId, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";

const copyByLang = {
  es: {
    eyebrow: "CUENTA / AVNYC",
    title: "Nueva contraseña",
    subtitle: "Escribe una contraseña nueva para tu cuenta.",
    password: "Contraseña nueva",
    confirm: "Confirma la contraseña",
    cta: "Guardar contraseña",
    busy: "Guardando…",
    checking: "Comprobando enlace…",
    successTitle: "Contraseña actualizada",
    successBody: "Tu contraseña se guardó correctamente. Ya puedes seguir en la tienda.",
    continue: "Continuar en la tienda",
    invalidTitle: "Enlace no válido",
    invalidBody: "Este enlace expiró o ya se usó. Solicita uno nuevo desde la pantalla de acceso.",
    request: "Solicitar un enlace nuevo",
    back: "Volver a la tienda",
    short: "Usa una contraseña de al menos 8 caracteres.",
    mismatch: "Las contraseñas no coinciden.",
    rate: "Demasiados intentos. Espera unos minutos antes de volver a intentarlo.",
    failed: "No pudimos guardar la contraseña. Inténtalo de nuevo.",
    unexpected: "Algo salió mal. Inténtalo de nuevo.",
  },
  en: {
    eyebrow: "ACCOUNT / AVNYC",
    title: "New password",
    subtitle: "Choose a new password for your account.",
    password: "New password",
    confirm: "Confirm password",
    cta: "Save password",
    busy: "Saving…",
    checking: "Checking your link…",
    successTitle: "Password updated",
    successBody: "Your password was saved. You can keep shopping now.",
    continue: "Continue shopping",
    invalidTitle: "Invalid link",
    invalidBody: "This link expired or was already used. Request a new one from the sign-in screen.",
    request: "Request a new link",
    back: "Back to store",
    short: "Use a password with at least 8 characters.",
    mismatch: "Passwords don't match.",
    rate: "Too many attempts. Wait a few minutes and try again.",
    failed: "We couldn't save your password. Please try again.",
    unexpected: "Something went wrong. Please try again.",
  },
} as const;

export default function ResetPasswordForm() {
  const { lang } = useLanguage();
  const copy = copyByLang[lang];
  const { user, loading } = useAuth();
  const passwordId = useId();
  const confirmId = useId();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [status, setStatus] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    if (password.length < 8) {
      setStatus(copy.short);
      return;
    }
    if (password !== String(data.get("confirmPassword") ?? "")) {
      setStatus(copy.mismatch);
      return;
    }
    setBusy(true);
    setStatus("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        const detail = `${error.message} ${error.code ?? ""} ${error.status ?? ""}`.toLowerCase();
        setStatus(
          error.status === 429 || detail.includes("rate")
            ? copy.rate
            : detail.includes("password")
              ? copy.short
              : copy.failed,
        );
      } else {
        setDone(true);
      }
    } catch {
      setStatus(copy.unexpected);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="auth-live auth-live--single"
      style={{
        background: "var(--vintage-ink)",
        color: "var(--vintage-paper)",
        fontFamily: "Arial, Helvetica, sans-serif",
      }}
    >
      <div className="auth-live__panel">
        <div className="mx-auto w-full max-w-[440px]">
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-2 text-xs uppercase tracking-widest hover:opacity-70 transition-opacity"
            style={{ color: "var(--vintage-fog)" }}
          >
            <ArrowLeft className="size-3.5" />
            {copy.back}
          </Link>

          <p
            className="mb-2 text-[10px] uppercase tracking-[0.12em]"
            style={{ color: "var(--vintage-fog)" }}
          >
            {copy.eyebrow}
          </p>

          {loading ? (
            <p role="status" style={{ color: "var(--vintage-fog)" }}>
              {copy.checking}
            </p>
          ) : done ? (
            <>
              <h1 className="mb-4 text-[32px] leading-tight font-extrabold uppercase tracking-tight">
                {copy.successTitle}
              </h1>
              <p className="mb-6 text-[13px] leading-relaxed" style={{ color: "var(--vintage-fog)" }}>
                {copy.successBody}
              </p>
              <Link
                to="/"
                className="auth-live__primary-link"
                style={{ background: "var(--vintage-red)", color: "var(--vintage-paper)" }}
              >
                {copy.continue}
              </Link>
            </>
          ) : !user ? (
            <>
              <h1 className="mb-4 text-[32px] leading-tight font-extrabold uppercase tracking-tight">
                {copy.invalidTitle}
              </h1>
              <p className="mb-6 text-[13px] leading-relaxed" style={{ color: "var(--vintage-fog)" }}>
                {copy.invalidBody}
              </p>
              <Link
                to="/login"
                className="auth-live__primary-link"
                style={{ background: "var(--vintage-red)", color: "var(--vintage-paper)" }}
              >
                {copy.request}
              </Link>
            </>
          ) : (
            <>
              <h1 className="mb-4 text-[32px] leading-tight font-extrabold uppercase tracking-tight">
                {copy.title}
              </h1>
              <p className="mb-6 text-[11px] uppercase tracking-[0.06em] leading-relaxed" style={{ color: "var(--vintage-fog)" }}>
                {copy.subtitle}
              </p>
              <form className="space-y-3" onSubmit={handleSubmit}>
                <div>
                  <label
                    htmlFor={passwordId}
                    className="mb-1.5 block text-[11px] font-medium tracking-wide"
                    style={{ color: "var(--vintage-fog)" }}
                  >
                    {copy.password}
                  </label>
                  <input
                    id={passwordId}
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    maxLength={200}
                    autoComplete="new-password"
                    disabled={busy}
                    className="h-11 w-full rounded-lg border px-4 text-sm outline-none transition-colors focus:border-[#666]"
                    style={{
                      borderColor: "var(--vintage-line)",
                      background: "transparent",
                      color: "var(--vintage-paper)",
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor={confirmId}
                    className="mb-1.5 block text-[11px] font-medium tracking-wide"
                    style={{ color: "var(--vintage-fog)" }}
                  >
                    {copy.confirm}
                  </label>
                  <input
                    id={confirmId}
                    name="confirmPassword"
                    type="password"
                    required
                    minLength={8}
                    maxLength={200}
                    autoComplete="new-password"
                    disabled={busy}
                    className="h-11 w-full rounded-lg border px-4 text-sm outline-none transition-colors focus:border-[#666]"
                    style={{
                      borderColor: "var(--vintage-line)",
                      background: "transparent",
                      color: "var(--vintage-paper)",
                    }}
                  />
                </div>
                <Button
                  variant="editorial"
                  size="editorial"
                  type="submit"
                  disabled={busy}
                  className="mt-4 flex h-12 w-full items-center justify-center rounded-lg text-base font-semibold transition-colors duration-300 disabled:opacity-60"
                  style={{ background: "var(--vintage-red)", color: "var(--vintage-paper)" }}
                >
                  {busy ? copy.busy : copy.cta}
                </Button>
              </form>
              {status && (
                <p
                  className="auth-live__status"
                  role="alert"
                  style={{ color: "color-mix(in oklab, var(--vintage-red), #fff 46%)" }}
                >
                  {status}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
