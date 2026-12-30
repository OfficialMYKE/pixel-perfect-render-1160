import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { registerAccount } from "@/lib/account.functions";
import { rememberNextPath } from "@/lib/auth-redirect";
import {
  completeFirebaseGoogleRedirect,
  isFirebaseAuthEnabled,
  recheckFirebaseEmailVerification,
  sendFirebasePasswordReset,
  signInWithFirebaseGoogle,
  signInWithFirebasePassword,
  signUpWithFirebasePassword,
  type FirebaseAuthOutcome,
} from "@/lib/firebase-auth-client";
import { exchangeFirebaseSession } from "@/lib/firebase-auth.functions";
import { Button } from "@/components/ui/button";

export default function InventoryAccess() {
  if (!isFirebaseAuthEnabled()) return <LegacyAccess />;
  return <FirebaseAccess allowSignup={import.meta.env.DEV} googleEnabled={import.meta.env.DEV} />;
}

type Mode = "signin" | "signup" | "reset";

const MODE_COPY: Record<Mode, { title: string; submit: string }> = {
  signin: { title: "ENTRAR AL ARCHIVO", submit: "Entrar" },
  signup: { title: "CREAR CUENTA", submit: "Crear cuenta" },
  reset: { title: "RECUPERAR CONTRASEÑA", submit: "Enviar enlace" },
};

const VERIFIED_ELSEWHERE_MESSAGE =
  "Te enviamos un correo de verificación. Ábrelo y vuelve a entrar.";

function authMessage(outcome: FirebaseAuthOutcome): string {
  switch (outcome.status) {
    case "invalid_credentials":
      return "No pudimos iniciar sesión. Comprueba tus datos e inténtalo de nuevo.";
    case "invalid_email":
      return "Comprueba el correo e inténtalo de nuevo.";
    case "email_in_use":
      return "Ya existe una cuenta con ese correo. Prueba a entrar con tu contraseña.";
    case "weak_password":
      return "Usa una contraseña de al menos 8 caracteres.";
    case "too_many_requests":
      return "Demasiados intentos. Espera unos minutos antes de volver a intentarlo.";
    case "different_method":
      return "Ese correo ya usa otro método de acceso. Entra con el botón de Google.";
    case "popup_blocked":
      return "El navegador bloqueó la ventana de Google. Permite las ventanas emergentes e inténtalo de nuevo.";
    case "popup_closed":
      return "Se cerró la ventana de Google antes de terminar. Inténtalo de nuevo.";
    case "redirecting":
      return "Redirigiendo a Google…";
    case "verify_email":
      return VERIFIED_ELSEWHERE_MESSAGE;
    default:
      return "No pudimos completar el acceso. Inténtalo de nuevo.";
  }
}

function FirebaseAccess({
  allowSignup,
  googleEnabled,
}: {
  allowSignup: boolean;
  googleEnabled: boolean;
}) {
  const cache = useQueryClient();
  const exchange = useServerFn(exchangeFirebaseSession);
  const [mode, setMode] = useState<Mode>("signin");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");

  useEffect(() => {
    let active = true;
    void completeFirebaseGoogleRedirect(exchange).then(async (outcome) => {
      if (!active || !outcome) return;
      if (outcome.status === "ok") {
        await cache.invalidateQueries({ queryKey: ["inventory-session"] });
      } else if (outcome.status === "verify_email") {
        setMessage(VERIFIED_ELSEWHERE_MESSAGE);
      } else {
        setMessage(authMessage(outcome));
      }
    });
    return () => {
      active = false;
    };
  }, [cache, exchange]);

  async function refreshSession() {
    await cache.invalidateQueries({ queryKey: ["inventory-session"] });
  }

  function switchMode(next: Mode) {
    setMode(next);
    setMessage("");
    setPendingEmail("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "")
      .trim()
      .toLowerCase();
    const password = String(form.get("password") ?? "");
    setBusy(true);
    setMessage("");
    try {
      if (mode === "reset") {
        const outcome = await sendFirebasePasswordReset(email);
        setMessage(
          outcome.status === "ok"
            ? "Si existe una cuenta con ese correo, te enviamos un enlace para restablecer la contraseña."
            : authMessage(outcome),
        );
        return;
      }
      const outcome =
        mode === "signup"
          ? await signUpWithFirebasePassword(exchange, {
              email,
              password,
              firstName: String(form.get("firstName") ?? ""),
              lastName: String(form.get("lastName") ?? ""),
            })
          : await signInWithFirebasePassword(exchange, email, password);
      if (outcome.status === "ok") {
        await refreshSession();
      } else if (outcome.status === "verify_email") {
        setPendingEmail(outcome.email || email);
      } else {
        setMessage(authMessage(outcome));
      }
    } catch {
      setMessage("No hay conexión. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setBusy(true);
    setMessage("");
    try {
      const outcome = await signInWithFirebaseGoogle(exchange);
      if (outcome.status === "ok") {
        await refreshSession();
      } else {
        setMessage(authMessage(outcome));
      }
    } catch {
      setMessage("No hay conexión. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckVerified() {
    setBusy(true);
    setMessage("");
    try {
      const outcome = await recheckFirebaseEmailVerification(exchange);
      if (outcome.status === "ok") {
        setPendingEmail("");
        await refreshSession();
      } else if (outcome.status === "verify_email") {
        setMessage("Aún no aparece como verificado. Revisa tu correo y espera unos segundos.");
      } else {
        setMessage(authMessage(outcome));
      }
    } catch {
      setMessage("No hay conexión. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  const copy = MODE_COPY[mode];

  return (
    <section className="inv-access">
      <p className="inv-eyebrow">ACCESO PRIVADO / AVNYC</p>
      <h2>{copy.title}</h2>
      <p>
        Solo el correo autorizado del administrador puede gestionar prendas. Crear una cuenta no
        concede permisos.
      </p>
      {pendingEmail && (
        <div className="inv-verify" role="status">
          <p>
            Te enviamos un correo de verificación a <strong>{pendingEmail}</strong>. Ábrelo y luego
            confirma aquí.
          </p>
          <Button
            variant="editorial"
            className="inv-primary"
            disabled={busy}
            onClick={() => void handleCheckVerified()}
          >
            {busy ? "Espera…" : "Ya verifiqué mi correo"}
          </Button>
        </div>
      )}
      {googleEnabled && mode !== "reset" && (
        <>
          <Button
            variant="editorial"
            className="inv-primary"
            type="button"
            disabled={busy}
            onClick={() => void handleGoogle()}
          >
            Continuar con Google
          </Button>
          <p className="inv-auth-divider">o con correo electrónico</p>
        </>
      )}
      <form onSubmit={(event) => void handleSubmit(event)}>
        {mode === "signup" && (
          <div className="inv-auth-row">
            <label>
              Nombre
              <input name="firstName" type="text" autoComplete="given-name" maxLength={80} />
            </label>
            <label>
              Apellidos
              <input name="lastName" type="text" autoComplete="family-name" maxLength={80} />
            </label>
          </div>
        )}
        <label>
          Correo electrónico
          <input name="email" type="email" required autoComplete="email" />
        </label>
        {mode !== "reset" && (
          <label>
            Contraseña
            <input
              name="password"
              type="password"
              required
              minLength={mode === "signup" ? 8 : 1}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
            />
          </label>
        )}
        <Button variant="editorial" className="inv-primary" type="submit" disabled={busy}>
          {busy ? "Espera…" : copy.submit}
        </Button>
      </form>
      <div className="inv-auth-links">
        {mode === "signin" && (
          <Button
            variant="editorial"
            className="inv-text-button"
            disabled={busy}
            onClick={() => switchMode("reset")}
          >
            ¿Olvidaste tu contraseña?
          </Button>
        )}
        {mode !== "signin" && (
          <Button
            variant="editorial"
            className="inv-text-button"
            disabled={busy}
            onClick={() => switchMode("signin")}
          >
            Volver a entrar
          </Button>
        )}
        {allowSignup && mode !== "signup" && (
          <Button
            variant="editorial"
            className="inv-text-button"
            disabled={busy}
            onClick={() => switchMode("signup")}
          >
            Crear una cuenta
          </Button>
        )}
      </div>
      {message && <p role="status">{message}</p>}
    </section>
  );
}

function LegacyAccess() {
  const cache = useQueryClient();
  const register = useServerFn(registerAccount);
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <section className="inv-access">
      <p className="inv-eyebrow">ACCESO PRIVADO / AVNYC</p>
      <h2>{signup ? "CREAR CUENTA" : "ENTRAR AL ARCHIVO"}</h2>
      <p>
        Solo el correo autorizado del administrador puede gestionar prendas. Crear una cuenta no
        concede permisos.
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          setBusy(true);
          setMessage("");
          const email = String(form.get("email")).trim().toLowerCase();
          const password = String(form.get("password"));
          try {
            if (signup) {
              rememberNextPath("/inventory");
              const result = await register({ data: { email, password } });
              if (result.status === "created") {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error)
                  setMessage(
                    "Creamos la cuenta, pero no pudimos iniciar sesión. Inténtalo de nuevo.",
                  );
              } else if (result.status === "exists")
                setMessage(
                  "Ya existe una cuenta con ese correo. Prueba a entrar con tu contraseña.",
                );
              else if (result.status === "weak_password")
                setMessage("Usa una contraseña de al menos 8 caracteres.");
              else if (result.status === "invalid")
                setMessage("Comprueba el correo e inténtalo de nuevo.");
              else if (result.status === "rate_limited")
                setMessage(
                  "Demasiados intentos. Espera unos minutos antes de volver a intentarlo.",
                );
              else
                setMessage("No se pudo crear la cuenta. Comprueba el correo e inténtalo de nuevo.");
            } else {
              const { error } = await supabase.auth.signInWithPassword({ email, password });
              if (error) {
                const detail = error.message.toLowerCase();
                if (detail.includes("not confirmed"))
                  setMessage("Confirma tu correo antes de iniciar sesión.");
                else if (detail.includes("rate"))
                  setMessage(
                    "Demasiados intentos. Espera unos minutos antes de volver a intentarlo.",
                  );
                else
                  setMessage(
                    "No pudimos iniciar sesión. Comprueba tus datos e inténtalo de nuevo.",
                  );
              }
            }
            await cache.invalidateQueries({ queryKey: ["inventory-session"] });
          } catch {
            setMessage("No hay conexión. Inténtalo de nuevo.");
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Correo electrónico
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <label>
          Contraseña
          <input
            name="password"
            type="password"
            required
            minLength={signup ? 8 : 1}
            autoComplete={signup ? "new-password" : "current-password"}
          />
        </label>
        <Button variant="editorial" className="inv-primary" type="submit" disabled={busy}>
          {busy ? "Espera…" : signup ? "Crear cuenta" : "Entrar"}
        </Button>
      </form>
      <Button
        variant="editorial"
        className="inv-text-button"
        disabled={busy}
        onClick={() => {
          setSignup(!signup);
          setMessage("");
        }}
      >
        {signup ? "Ya tengo una cuenta" : "Crear una cuenta"}
      </Button>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
