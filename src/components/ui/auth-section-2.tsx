import { Button } from "@/components/ui/button";
import { useServerFn } from "@tanstack/react-start";
import { registerAccount } from "@/lib/account.functions";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Github } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { authRedirectUrl, consumeNextPath, rememberNextPath } from "@/lib/auth-redirect";
import { useAuthProviders, type SocialProvider } from "@/lib/auth-providers";
import {
  completeFirebaseGoogleRedirect,
  isFirebaseAuthEnabled,
  sendFirebasePasswordReset,
  signInWithFirebaseGoogle,
  signInWithFirebasePassword,
  signUpWithFirebasePassword,
  type FirebaseAuthOutcome,
} from "@/lib/firebase-auth-client";
import { exchangeFirebaseSession } from "@/lib/firebase-auth.functions";
import type { AuthError } from "@supabase/supabase-js";
import LegalPages from "@/components/ui/legal-pages";
import vintageStore from "@/assets/vintage-store.jpg";
import vintage01 from "@/assets/vintage-streetwear-01.jpg";
import vintage02 from "@/assets/vintage-streetwear-02.jpg";
import vintage03 from "@/assets/vintage-streetwear-03.jpg";
import vintage04 from "@/assets/vintage-streetwear-04.jpg";

const slides = [
  {
    src: vintageStore,
    caption: {
      en: "Every piece is hand-selected from vintage markets and private collections across NYC. We authenticate, restore, and curate each garment to ensure timeless quality.",
      es: "Cada pieza es seleccionada a mano de mercados vintage y colecciones privadas en NYC. Autenticamos, restauramos y curamos cada prenda para garantizar calidad atemporal.",
    },
  },
  {
    src: vintage01,
    caption: {
      en: "Our sourcing team travels to find one-of-one streetwear that tells a story. From rare deadstock to original graphic tees, each item chosen for craftsmanship.",
      es: "Nuestro equipo viaja para encontrar streetwear único que cuenta una historia. Desde deadstock raro hasta camisetas gráficas originales, cada pieza elegida por su artesanía.",
    },
  },
  {
    src: vintage02,
    caption: {
      en: "We believe in sustainable fashion through preservation. By giving new life to vintage garments, we reduce waste while offering pieces that can't be replicated.",
      es: "Creemos en la moda sostenible a través de la preservación. Al dar nueva vida a prendas vintage, reducimos desperdicio y ofrecemos piezas irrepetibles.",
    },
  },
  {
    src: vintage03,
    caption: {
      en: "From Brooklyn flea markets to estate sales, our network of trusted suppliers helps us discover hidden gems. We inspect every stitch and verify every label.",
      es: "Desde mercados de pulgas en Brooklyn hasta ventas de estate, nuestra red de proveedores nos ayuda a descubrir joyas ocultas. Inspeccionamos cada costura y verificamos cada etiqueta.",
    },
  },
  {
    src: vintage04,
    caption: {
      en: "The Authentic Vintage Store curation process combines expertise with passion. We study fashion history and maintain relationships with collectors worldwide.",
      es: "El proceso de curaduría de Authentic Vintage Store combina experiencia con pasión. Estudiamos historia de la moda y mantenemos relaciones con coleccionistas de todo el mundo.",
    },
  },
];

const FONT = "Arial, Helvetica, sans-serif";

type Tone = "error" | "success" | "info";
type AuthStatus = { tone: Tone; message: string } | null;
type BusyAction = "password" | "magic" | "oauth" | "forgot" | null;

const authCopy = {
  es: {
    or: "o",
    account: "tu cuenta",
    magic: "Enviarme un enlace de acceso",
    magicBusy: "Enviando enlace…",
    magicHint: "Sin contraseña: te enviamos un enlace de un solo uso a tu correo.",
    forgot: "¿Olvidaste tu contraseña?",
    forgotTitle: "Recuperar contraseña",
    forgotSubtitle: "Escribe tu correo y te enviaremos un enlace para crear una contraseña nueva.",
    forgotCta: "Enviar enlace",
    forgotBusy: "Enviando…",
    forgotBack: "Volver a iniciar sesión",
    forgotSent: "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.",
    signedInTitle: "Ya tienes una sesión iniciada",
    signedInAs: (email: string) => `Has iniciado sesión como ${email}.`,
    continueShopping: "Continuar en la tienda",
    favorites: "Ver mis favoritos",
    signOut: "Cerrar sesión",
    signingIn: "Iniciando sesión…",
    creating: "Creando cuenta…",
    emailTaken: "Ya existe una cuenta con este correo. Inicia sesión o recupera tu contraseña.",
    signupSessionFailed:
      "Creamos tu cuenta, pero no pudimos iniciar sesión. Entra con tu correo y contraseña.",
    magicSent:
      "Si el correo es válido, recibirás un enlace de acceso en unos segundos. Revisa también spam.",
    emailRequired: "Escribe tu correo electrónico.",
    passwordRequired: "Escribe tu contraseña.",
    passwordShort: "Usa una contraseña de al menos 8 caracteres.",
    passwordMismatch: "Las contraseñas no coinciden.",
    termsConsent: "Acepto los Términos de Servicio y la Política de Privacidad",
    invalidCredentials: "Correo o contraseña incorrectos.",
    emailUnconfirmed: "Confirma tu correo antes de iniciar sesión. Revisa tu bandeja de entrada.",
    rateLimited: "Demasiados intentos. Espera unos minutos antes de volver a intentarlo.",
    emailRateLimited:
      "Se alcanzó el límite temporal de envío de correos. Espera una hora antes de volver a intentarlo.",
    oauthNewTab:
      "Abrimos una pestaña nueva para completar el inicio de sesión con Google. Termínalo ahí y sigue navegando en esa pestaña.",
    oauthBlocked:
      "Tu navegador bloqueó la pestaña nueva. Permite las ventanas emergentes o abre la vista previa en una pestaña aparte para entrar con Google.",
    invalidEmail: "Introduce un correo electrónico válido.",
    emailNotAuthorized:
      "No pudimos enviar el correo a esa dirección en este momento. Prueba con otro correo.",
    loginFailed: "No pudimos iniciar sesión. Inténtalo de nuevo en unos instantes.",
    signupFailed:
      "No pudimos crear la cuenta. Si ya tienes una, inicia sesión o recupera tu contraseña.",
    linkFailed: "No pudimos enviar el enlace. Inténtalo de nuevo en unos instantes.",
    oauthFailed: "No pudimos conectar con ese proveedor. Inténtalo de nuevo.",
    unexpected: "Algo salió mal. Inténtalo de nuevo.",
    github: "Continuar con GitHub",
    verifyEmail:
      "Te enviamos un correo de verificación. Ábrelo y vuelve a iniciar sesión para confirmar tu cuenta.",
    differentMethod: "Ese correo ya usa otro método de acceso. Entra con Google.",
    googleBlocked:
      "Tu navegador bloqueó la ventana de Google. Permite las ventanas emergentes e inténtalo de nuevo.",
    googleClosed: "Se cerró la ventana de Google antes de terminar. Inténtalo de nuevo.",
  },
  en: {
    or: "or",
    account: "your account",
    magic: "Email me a sign-in link",
    magicBusy: "Sending link…",
    magicHint: "Passwordless: we'll email you a single-use sign-in link.",
    forgot: "Forgot password?",
    forgotTitle: "Reset password",
    forgotSubtitle: "Enter your email and we'll send you a link to set a new password.",
    forgotCta: "Send link",
    forgotBusy: "Sending…",
    forgotBack: "Back to sign in",
    forgotSent: "If that email is registered, you'll receive a link to reset your password.",
    signedInTitle: "You're already signed in",
    signedInAs: (email: string) => `You're signed in as ${email}.`,
    continueShopping: "Continue shopping",
    favorites: "View my favorites",
    signOut: "Sign out",
    signingIn: "Signing in…",
    creating: "Creating account…",
    emailTaken: "An account with this email already exists. Sign in or reset your password.",
    signupSessionFailed:
      "We created your account, but couldn't sign you in. Sign in with your email and password.",
    magicSent:
      "If that email is valid, a sign-in link will arrive in a few seconds. Check spam too.",
    emailRequired: "Enter your email address.",
    passwordRequired: "Enter your password.",
    passwordShort: "Use a password with at least 8 characters.",
    passwordMismatch: "Passwords don't match.",
    termsConsent: "I agree to the Terms of Service and Privacy Policy",
    invalidCredentials: "Invalid email or password.",
    emailUnconfirmed: "Confirm your email before signing in. Check your inbox.",
    rateLimited: "Too many attempts. Wait a few minutes and try again.",
    emailRateLimited:
      "Email sending is temporarily rate-limited. Wait about an hour before trying again.",
    oauthNewTab:
      "We opened a new tab to finish signing in with Google. Complete it there and keep browsing in that tab.",
    oauthBlocked:
      "Your browser blocked the new tab. Allow pop-ups or open the preview in its own tab to sign in with Google.",
    invalidEmail: "Enter a valid email address.",
    emailNotAuthorized: "We couldn't send email to that address right now. Try another email.",
    loginFailed: "We couldn't sign you in. Please try again in a moment.",
    signupFailed:
      "We couldn't create the account. If you already have one, sign in or reset your password.",
    linkFailed: "We couldn't send the link. Please try again in a moment.",
    oauthFailed: "We couldn't connect to that provider. Please try again.",
    unexpected: "Something went wrong. Please try again.",
    github: "Continue with GitHub",
    verifyEmail:
      "We sent you a verification email. Open it and sign in again to confirm your account.",
    differentMethod: "That email already uses another sign-in method. Continue with Google.",
    googleBlocked: "Your browser blocked the Google window. Allow pop-ups and try again.",
    googleClosed: "The Google window closed before finishing. Please try again.",
  },
} as const;

function errorDetail(error: AuthError): string {
  return `${error.message} ${error.code ?? ""} ${error.status ?? ""}`.toLowerCase();
}

function isRateLimited(error: AuthError, detail: string): boolean {
  return error.status === 429 || detail.includes("rate");
}

function rateLimitMessage(
  error: AuthError,
  detail: string,
  copy: { rateLimited: string; emailRateLimited: string },
): string | null {
  if (!isRateLimited(error, detail)) return null;
  return detail.includes("email") ? copy.emailRateLimited : copy.rateLimited;
}

function signInWithProvider(provider: SocialProvider) {
  return supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: authRedirectUrl(),
      ...(provider === "google" ? { queryParams: { prompt: "select_account" } } : {}),
    },
  });
}

type AuthCopy = (typeof authCopy)[keyof typeof authCopy];

function firebaseMessage(outcome: FirebaseAuthOutcome, copy: AuthCopy): string {
  switch (outcome.status) {
    case "verify_email":
      return copy.verifyEmail;
    case "invalid_credentials":
      return copy.invalidCredentials;
    case "invalid_email":
      return copy.invalidEmail;
    case "email_in_use":
      return copy.emailTaken;
    case "weak_password":
      return copy.passwordShort;
    case "too_many_requests":
      return copy.rateLimited;
    case "different_method":
      return copy.differentMethod;
    case "popup_blocked":
      return copy.googleBlocked;
    case "popup_closed":
      return copy.googleClosed;
    case "unexpected":
      return copy.unexpected;
    default:
      return copy.loginFailed;
  }
}

export default function AuthSectionTwo({ mode = "signup" }: { mode?: "login" | "signup" }) {
  const { t, lang } = useLanguage();
  const copy = authCopy[lang];
  const { user, loading: authLoading, signOut } = useAuth();
  const { data: providers } = useAuthProviders();
  const register = useServerFn(registerAccount);
  const exchange = useServerFn(exchangeFirebaseSession);
  const firebase = isFirebaseAuthEnabled();
  const passwordId = useId();
  const termsId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [view, setView] = useState<"main" | "forgot">("main");
  const [status, setStatus] = useState<AuthStatus>(null);
  const [busyAction, setBusyAction] = useState<BusyAction>(null);
  const oauthStartedRef = useRef(false);

  const isSignup = mode === "signup";
  const title = isSignup ? t.signup.title : t.login.title;
  const subtitle = isSignup ? t.signup.subtitle : t.login.subtitle;
  const signedIn = !authLoading && Boolean(user);
  const busy = busyAction !== null;

  const enabledProviders: SocialProvider[] = firebase
    ? ["google"]
    : (["google", "apple", "github"] as const).filter((provider) => Boolean(providers?.[provider]));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = window.setInterval(() => {
      setActiveIndex((c) => (c + 1) % slides.length);
    }, 5000);
    return () => window.clearInterval(interval);
  }, []);

  // La vista previa embebida abre esta página en una pestaña propia con ?oauth=;
  // aquí ya es una ventana de nivel superior y el proveedor puede redirigir.
  useEffect(() => {
    if (oauthStartedRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("oauth");
    if (requested !== "google" && requested !== "apple" && requested !== "github") return;
    if (firebase ? requested !== "google" : !providers?.[requested]) return;
    oauthStartedRef.current = true;
    params.delete("oauth");
    const query = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
    );
    setBusyAction("oauth");
    setStatus(null);
    if (firebase) {
      void signInWithFirebaseGoogle(exchange)
        .then((outcome) => {
          if (outcome.status === "ok") {
            window.location.replace(consumeNextPath());
            return;
          }
          if (outcome.status === "redirecting") return;
          setStatus({ tone: "error", message: firebaseMessage(outcome, copy) });
          setBusyAction(null);
        })
        .catch(() => {
          setStatus({ tone: "error", message: copy.oauthFailed });
          setBusyAction(null);
        });
      return;
    }
    signInWithProvider(requested)
      .then(({ error }) => {
        if (error) {
          setStatus({ tone: "error", message: copy.oauthFailed });
          setBusyAction(null);
        }
      })
      .catch(() => {
        setStatus({ tone: "error", message: copy.oauthFailed });
        setBusyAction(null);
      });
  }, [providers, copy, exchange, firebase]);

  // Si Firebase vuelve por redirección (ventana bloqueó la emergente), completa el canje.
  const exchangeRef = useRef(exchange);
  exchangeRef.current = exchange;
  const redirectCheckedRef = useRef(false);
  useEffect(() => {
    if (!firebase || redirectCheckedRef.current) return;
    redirectCheckedRef.current = true;
    let active = true;
    void completeFirebaseGoogleRedirect(exchangeRef.current).then((outcome) => {
      if (!active || !outcome) return;
      if (outcome.status === "ok") {
        window.location.replace(consumeNextPath());
        return;
      }
      setStatus({ tone: "error", message: firebaseMessage(outcome, copy) });
    });
    return () => {
      active = false;
    };
  }, [firebase, copy]);

  const openLegal = (id: string) => {
    document.getElementById(`legal-${id}`)?.click();
  };

  const handleOAuth = async (provider: SocialProvider) => {
    if (busy) return;
    // Google bloquea su pantalla de acceso dentro de iframes, así que en la vista
    // previa embebida continuamos en una pestaña de nivel superior.
    if (window.self !== window.top) {
      const opened = window.open(`${window.location.origin}/login?oauth=${provider}`, "_blank");
      setStatus(
        opened
          ? { tone: "info", message: copy.oauthNewTab }
          : { tone: "error", message: copy.oauthBlocked },
      );
      return;
    }
    if (firebase) {
      setBusyAction("oauth");
      setStatus(null);
      try {
        const outcome = await signInWithFirebaseGoogle(exchange);
        if (outcome.status === "ok") {
          window.location.replace(consumeNextPath());
          return;
        }
        if (outcome.status === "redirecting") return;
        setStatus({ tone: "error", message: firebaseMessage(outcome, copy) });
      } catch {
        setStatus({ tone: "error", message: copy.oauthFailed });
      }
      setBusyAction(null);
      return;
    }
    setBusyAction("oauth");
    setStatus(null);
    try {
      const { error } = await signInWithProvider(provider);
      if (error) {
        setStatus({ tone: "error", message: copy.oauthFailed });
        setBusyAction(null);
      }
    } catch {
      setStatus({ tone: "error", message: copy.oauthFailed });
      setBusyAction(null);
    }
  };

  const handleForgot = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "")
      .trim()
      .toLowerCase();
    if (!email) {
      setStatus({ tone: "error", message: copy.emailRequired });
      return;
    }
    if (firebase) {
      setBusyAction("forgot");
      setStatus(null);
      try {
        const outcome = await sendFirebasePasswordReset(email);
        setStatus(
          outcome.status === "ok"
            ? { tone: "success", message: copy.forgotSent }
            : { tone: "error", message: firebaseMessage(outcome, copy) },
        );
      } catch {
        setStatus({ tone: "error", message: copy.unexpected });
      } finally {
        setBusyAction(null);
      }
      return;
    }
    setBusyAction("forgot");
    setStatus(null);
    try {
      rememberNextPath("/reset-password");
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: authRedirectUrl(),
      });
      if (error) {
        const detail = errorDetail(error);
        setStatus({
          tone: "error",
          message:
            rateLimitMessage(error, detail, copy) ??
            (detail.includes("invalid") && detail.includes("email")
              ? copy.invalidEmail
              : copy.linkFailed),
        });
      } else {
        setStatus({ tone: "success", message: copy.forgotSent });
      }
    } catch {
      setStatus({ tone: "error", message: copy.unexpected });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const intent = submitter?.value === "magic" ? "magic" : "password";
    const data = new FormData(form);
    const email = String(data.get("email") ?? "")
      .trim()
      .toLowerCase();

    if (!email) {
      setStatus({ tone: "error", message: copy.emailRequired });
      return;
    }

    if (intent === "magic" && !firebase) {
      setBusyAction("magic");
      setStatus(null);
      try {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: authRedirectUrl(), shouldCreateUser: true },
        });
        if (error) {
          const detail = errorDetail(error);
          setStatus({
            tone: "error",
            message:
              rateLimitMessage(error, detail, copy) ??
              (detail.includes("email_address_invalid") || detail.includes("invalid format")
                ? copy.invalidEmail
                : detail.includes("not_authorized") || detail.includes("not authorized")
                  ? copy.emailNotAuthorized
                  : copy.linkFailed),
          });
        } else {
          setStatus({ tone: "success", message: copy.magicSent });
        }
      } catch {
        setStatus({ tone: "error", message: copy.unexpected });
      } finally {
        setBusyAction(null);
      }
      return;
    }

    const password = String(data.get("password") ?? "");
    if (!password) {
      setStatus({ tone: "error", message: copy.passwordRequired });
      return;
    }

    if (isSignup) {
      if (password.length < 8) {
        setStatus({ tone: "error", message: copy.passwordShort });
        return;
      }
      if (password !== String(data.get("confirmPassword") ?? "")) {
        setStatus({ tone: "error", message: copy.passwordMismatch });
        return;
      }
      setBusyAction("password");
      setStatus(null);
      try {
        if (firebase) {
          const outcome = await signUpWithFirebasePassword(exchange, {
            email,
            password,
            firstName: String(data.get("firstName") ?? "").trim(),
            lastName: String(data.get("lastName") ?? "").trim(),
          });
          if (outcome.status === "ok") {
            window.location.replace(consumeNextPath());
            return;
          }
          setStatus({
            tone: outcome.status === "verify_email" ? "info" : "error",
            message: firebaseMessage(outcome, copy),
          });
        } else {
          const result = await register({
            data: {
              email,
              password,
              firstName: String(data.get("firstName") ?? "").trim(),
              lastName: String(data.get("lastName") ?? "").trim(),
            },
          });
          if (result.status === "created") {
            const { error } = await supabase.auth.signInWithPassword({ email, password });
            if (error) {
              const detail = errorDetail(error);
              setStatus({
                tone: "error",
                message: rateLimitMessage(error, detail, copy) ?? copy.signupSessionFailed,
              });
            } else {
              window.location.replace(consumeNextPath());
              return;
            }
          } else if (result.status === "exists") {
            setStatus({ tone: "error", message: copy.emailTaken });
          } else if (result.status === "weak_password") {
            setStatus({ tone: "error", message: copy.passwordShort });
          } else if (result.status === "invalid") {
            setStatus({ tone: "error", message: copy.invalidEmail });
          } else if (result.status === "rate_limited") {
            setStatus({ tone: "error", message: copy.rateLimited });
          } else {
            setStatus({ tone: "error", message: copy.signupFailed });
          }
        }
      } catch {
        setStatus({ tone: "error", message: copy.unexpected });
      } finally {
        setBusyAction(null);
      }
      return;
    }

    setBusyAction("password");
    setStatus(null);
    try {
      if (firebase) {
        const outcome = await signInWithFirebasePassword(exchange, email, password);
        if (outcome.status === "ok") {
          window.location.replace(consumeNextPath());
          return;
        }
        setStatus({
          tone: outcome.status === "verify_email" ? "info" : "error",
          message: firebaseMessage(outcome, copy),
        });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          const detail = errorDetail(error);
          setStatus({
            tone: "error",
            message:
              rateLimitMessage(error, detail, copy) ??
              (detail.includes("not confirmed") || detail.includes("not_confirmed")
                ? copy.emailUnconfirmed
                : detail.includes("invalid") && detail.includes("email")
                  ? copy.invalidEmail
                  : detail.includes("credentials")
                    ? copy.invalidCredentials
                    : copy.loginFailed),
          });
        } else {
          window.location.replace(consumeNextPath());
          return;
        }
      }
    } catch {
      setStatus({ tone: "error", message: copy.unexpected });
    } finally {
      setBusyAction(null);
    }
  };

  const statusColor =
    status?.tone === "error"
      ? "color-mix(in oklab, var(--vintage-red), #fff 46%)"
      : status?.tone === "success"
        ? "var(--vintage-paper)"
        : "var(--vintage-fog)";

  return (
    <div
      className="auth-live"
      style={{ background: "var(--vintage-ink)", color: "var(--vintage-paper)", fontFamily: FONT }}
    >
      <LegalPages />
      {/* ── Left: Carousel ── */}
      <div className="auth-live__media">
        {slides.map((slide, i) => (
          <div
            key={i}
            className="absolute inset-0 transition-opacity duration-700 ease-in-out"
            style={{ opacity: activeIndex === i ? 1 : 0, zIndex: activeIndex === i ? 1 : 0 }}
          >
            <img
              src={slide.src}
              alt="Vintage streetwear"
              className="h-full w-full object-cover object-top"
              style={{ filter: "saturate(0.7) contrast(1.05)" }}
            />
          </div>
        ))}

        {/* Gradients */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-20 bg-gradient-to-b from-[#0a0a0a]/80 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t from-[#0a0a0a]/90 to-transparent" />

        {/* Caption */}
        <div className="absolute bottom-14 left-6 right-6 z-20 max-w-[420px]">
          <div className="flex items-start gap-3">
            <p
              className="line-clamp-3 h-[53px] flex-1 text-[11px] leading-[1.6]"
              style={{
                color: "var(--vintage-paper)",
                textShadow: "0 1px 6px rgba(0,0,0,0.9), 0 2px 12px rgba(0,0,0,0.6)",
              }}
            >
              {slides[activeIndex]?.caption[lang]}
            </p>
            <Button
              variant="editorial"
              size="editorial"
              className="grid size-8 shrink-0 place-items-center rounded-full transition-colors hover:bg-white/30"
              style={{ background: "rgba(255,255,255,0.15)", color: "var(--vintage-paper)" }}
              aria-label={lang === "es" ? "Siguiente foto" : "Next photo"}
              onClick={() => setActiveIndex((c) => (c + 1) % slides.length)}
            >
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </div>

        {/* Indicators */}
        <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 gap-2">
          {slides.map((_, i) => (
            <Button
              variant="editorial"
              size="editorial"
              key={i}
              type="button"
              onClick={() => setActiveIndex(i)}
              className="rounded-full transition-all duration-300"
              style={{
                height: "3px",
                width: activeIndex === i ? "32px" : "12px",
                background: activeIndex === i ? "#fff" : "rgba(255,255,255,0.3)",
              }}
              aria-label={`${lang === "es" ? "Foto" : "Photo"} ${i + 1}`}
              aria-pressed={activeIndex === i}
            />
          ))}
        </div>
      </div>

      {/* ── Right: Form ── */}
      <div className="auth-live__panel">
        <div className="mx-auto w-full max-w-[440px]">
          {/* Back */}
          <a
            href="/"
            className="mb-8 inline-flex items-center gap-2 text-xs uppercase tracking-widest hover:opacity-70 transition-opacity"
            style={{ color: "var(--vintage-fog)" }}
          >
            <ArrowLeft className="size-3.5" />
            {lang === "es" ? "Volver a la tienda" : "Back to store"}
          </a>

          {signedIn ? (
            <>
              <p
                className="mb-2 text-[10px] uppercase tracking-[0.12em]"
                style={{ color: "var(--vintage-fog)" }}
              >
                {t.authPanel.eyebrow}
              </p>
              <h1
                className="mb-4 text-[32px] leading-tight font-extrabold uppercase tracking-tight"
                style={{ color: "var(--vintage-paper)" }}
              >
                {copy.signedInTitle}
              </h1>
              <p
                className="mb-6 text-[13px] leading-relaxed"
                style={{ color: "var(--vintage-fog)" }}
              >
                {copy.signedInAs(user?.email ?? copy.account)}
              </p>
              <div className="auth-live__actions">
                <a
                  href="/"
                  className="auth-live__primary-link"
                  style={{ background: "var(--vintage-red)", color: "var(--vintage-paper)" }}
                >
                  {copy.continueShopping}
                </a>
                <a
                  href="/shop?favorites=true"
                  className="auth-live__secondary-link"
                  style={{ borderColor: "var(--vintage-line)", color: "var(--vintage-paper)" }}
                >
                  {copy.favorites}
                </a>
                <Button
                  variant="editorial"
                  size="editorial"
                  type="button"
                  className="auth-live__secondary-link"
                  style={{ borderColor: "var(--vintage-line)", color: "var(--vintage-paper)" }}
                  onClick={() => void signOut()}
                >
                  {copy.signOut}
                </Button>
              </div>
            </>
          ) : view === "forgot" ? (
            <>
              <p
                className="mb-2 text-[10px] uppercase tracking-[0.12em]"
                style={{ color: "var(--vintage-fog)" }}
              >
                {t.authPanel.eyebrow}
              </p>
              <h1
                className="mb-4 text-[32px] leading-tight font-extrabold uppercase tracking-tight"
                style={{ color: "var(--vintage-paper)" }}
              >
                {copy.forgotTitle}
              </h1>
              <p
                className="mb-6 text-[11px] uppercase tracking-[0.06em] leading-relaxed"
                style={{ color: "var(--vintage-fog)" }}
              >
                {copy.forgotSubtitle}
              </p>
              <form className="space-y-3" onSubmit={handleForgot}>
                <Field
                  label={t.login.email}
                  name="email"
                  type="email"
                  autoComplete="email"
                  disabled={busy}
                />
                <Button
                  variant="editorial"
                  size="editorial"
                  type="submit"
                  disabled={busy}
                  className="mt-4 flex h-12 w-full items-center justify-center rounded-lg text-base font-semibold transition-colors duration-300 disabled:opacity-60"
                  style={{ background: "var(--vintage-red)", color: "var(--vintage-paper)" }}
                >
                  {busyAction === "forgot" ? copy.forgotBusy : copy.forgotCta}
                </Button>
              </form>
              {status && (
                <p
                  className="auth-live__status"
                  role={status.tone === "error" ? "alert" : "status"}
                  style={{ color: statusColor }}
                >
                  {status.message}
                </p>
              )}
              <button
                type="button"
                className="mt-6 text-left text-xs underline underline-offset-2 hover:opacity-80"
                style={{ color: "var(--vintage-paper)" }}
                onClick={() => {
                  setView("main");
                  setStatus(null);
                }}
              >
                {copy.forgotBack}
              </button>
            </>
          ) : (
            <>
              {/* Eyebrow */}
              <p
                className="mb-2 text-[10px] uppercase tracking-[0.12em]"
                style={{ color: "var(--vintage-fog)" }}
              >
                {t.authPanel.eyebrow}
              </p>

              {/* Title */}
              <h1
                className="mb-4 text-[32px] leading-tight font-extrabold uppercase tracking-tight"
                style={{ color: "var(--vintage-paper)" }}
              >
                {title}
              </h1>

              {/* Subtitle */}
              <p
                className="mb-6 text-[11px] uppercase tracking-[0.06em] leading-relaxed"
                style={{ color: "var(--vintage-fog)" }}
              >
                {subtitle}
              </p>

              {enabledProviders.length > 0 && (
                <>
                  <div className="auth-live__social">
                    {enabledProviders.map((provider) => (
                      <SocialBtn
                        key={provider}
                        disabled={busy}
                        onClick={() => void handleOAuth(provider)}
                        icon={
                          provider === "google" ? (
                            <GoogleIcon />
                          ) : provider === "apple" ? (
                            <AppleIcon />
                          ) : (
                            <Github size={16} aria-hidden="true" />
                          )
                        }
                        label={
                          provider === "google"
                            ? t.login.google
                            : provider === "apple"
                              ? t.login.apple
                              : copy.github
                        }
                      />
                    ))}
                  </div>

                  <div className="my-5 flex items-center gap-4">
                    <div className="h-px flex-1" style={{ background: "var(--vintage-line)" }} />
                    <span className="text-xs" style={{ color: "var(--vintage-line)" }}>
                      {copy.or}
                    </span>
                    <div className="h-px flex-1" style={{ background: "var(--vintage-line)" }} />
                  </div>
                </>
              )}

              <form className="space-y-3" onSubmit={handleSubmit} noValidate={false}>
                {isSignup && (
                  <div className="auth-live__names">
                    <Field
                      label={t.signup.firstName}
                      name="firstName"
                      autoComplete="given-name"
                      maxLength={80}
                      disabled={busy}
                    />
                    <Field
                      label={t.signup.lastName}
                      name="lastName"
                      autoComplete="family-name"
                      maxLength={80}
                      disabled={busy}
                    />
                  </div>
                )}

                <Field
                  label={isSignup ? t.signup.email : t.login.email}
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  disabled={busy}
                />

                {/* Password with eye */}
                <div>
                  <label
                    htmlFor={passwordId}
                    className="mb-1.5 block text-[11px] font-medium tracking-wide"
                    style={{ color: "var(--vintage-fog)" }}
                  >
                    {isSignup ? t.signup.password : t.login.password}
                  </label>
                  <div className="relative">
                    <input
                      id={passwordId}
                      name="password"
                      required
                      minLength={isSignup ? 8 : undefined}
                      maxLength={200}
                      autoComplete={isSignup ? "new-password" : "current-password"}
                      type={showPassword ? "text" : "password"}
                      disabled={busy}
                      className="h-11 w-full rounded-lg border px-4 pr-11 text-sm outline-none transition-colors focus:border-[#666]"
                      style={{
                        borderColor: "var(--vintage-line)",
                        background: "transparent",
                        color: "var(--vintage-paper)",
                      }}
                    />
                    <Button
                      variant="editorial"
                      size="editorial"
                      type="button"
                      className="absolute right-4 top-1/2 -translate-y-1/2 transition-colors hover:opacity-70"
                      style={{ color: "var(--vintage-fog)" }}
                      aria-label={
                        lang === "es"
                          ? showPassword
                            ? "Ocultar contraseña"
                            : "Mostrar contraseña"
                          : showPassword
                            ? "Hide password"
                            : "Show password"
                      }
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </Button>
                  </div>
                </div>

                {isSignup && (
                  <Field
                    label={t.signup.confirmPassword}
                    name="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={200}
                    disabled={busy}
                  />
                )}

                {isSignup ? (
                  <div className="auth-live__consent">
                    <input
                      id={termsId}
                      name="terms"
                      type="checkbox"
                      required
                      disabled={busy}
                      aria-label={copy.termsConsent}
                    />
                    <div>
                      {t.signup.agree}{" "}
                      <button
                        type="button"
                        className="underline underline-offset-2 hover:opacity-80"
                        style={{ color: "var(--vintage-paper)" }}
                        onClick={() => openLegal("terms")}
                      >
                        {t.signup.terms}
                      </button>{" "}
                      {t.signup.and}{" "}
                      <button
                        type="button"
                        className="underline underline-offset-2 hover:opacity-80"
                        style={{ color: "var(--vintage-paper)" }}
                        onClick={() => openLegal("privacy")}
                      >
                        {t.signup.privacy}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    className="flex items-center justify-end text-xs"
                    style={{ color: "var(--vintage-fog)" }}
                  >
                    <button
                      type="button"
                      className="underline underline-offset-2 hover:opacity-80"
                      style={{ color: "var(--vintage-paper)" }}
                      onClick={() => {
                        setView("forgot");
                        setStatus(null);
                      }}
                    >
                      {copy.forgot}
                    </button>
                  </div>
                )}

                <Button
                  variant="editorial"
                  size="editorial"
                  type="submit"
                  name="intent"
                  value="password"
                  disabled={busy}
                  className="mt-4 flex h-12 w-full items-center justify-center rounded-lg text-base font-semibold transition-colors duration-300 disabled:opacity-60"
                  style={{ background: "var(--vintage-red)", color: "var(--vintage-paper)" }}
                >
                  {busyAction === "password"
                    ? isSignup
                      ? copy.creating
                      : copy.signingIn
                    : isSignup
                      ? t.signup.cta
                      : t.login.cta}
                </Button>

                {!firebase && (
                  <>
                    <Button
                      variant="editorial"
                      size="editorial"
                      type="submit"
                      name="intent"
                      value="magic"
                      formNoValidate
                      disabled={busy}
                      className="auth-live__magic"
                      style={{ color: "var(--vintage-paper)" }}
                    >
                      {busyAction === "magic" ? copy.magicBusy : copy.magic}
                    </Button>
                    <p
                      className="text-center text-[11px] leading-relaxed"
                      style={{ color: "var(--vintage-fog)" }}
                    >
                      {copy.magicHint}
                    </p>
                  </>
                )}
              </form>

              {status && (
                <p
                  className="auth-live__status"
                  role={status.tone === "error" ? "alert" : "status"}
                  style={{ color: statusColor }}
                >
                  {status.message}
                </p>
              )}

              {/* Switch */}
              <p className="mt-6 text-center text-xs" style={{ color: "var(--vintage-fog)" }}>
                {isSignup ? t.signup.hasAccount : t.login.noAccount}{" "}
                <a
                  href={isSignup ? "/login" : "/signup"}
                  className="font-bold underline underline-offset-2 hover:opacity-80"
                  style={{ color: "var(--vintage-paper)" }}
                >
                  {isSignup ? t.signup.loginLink : t.login.signupLink}
                </a>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Components ────────────────────────────────────── */

function SocialBtn({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      variant="editorial"
      size="editorial"
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="auth-live__social-button disabled:opacity-60"
      style={{
        borderColor: "var(--vintage-line)",
        background: "transparent",
        color: "var(--vintage-paper)",
      }}
    >
      <span className="shrink-0">{icon}</span>
      <span className="whitespace-nowrap">{label}</span>
    </Button>
  );
}

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  required = true,
  minLength,
  maxLength,
  disabled,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-[11px] font-medium tracking-wide"
        style={{ color: "var(--vintage-fog)" }}
      >
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        disabled={disabled}
        autoComplete={autoComplete}
        spellCheck={type === "email" ? false : undefined}
        className="h-11 w-full rounded-lg border px-4 text-sm outline-none transition-colors focus:border-[#666]"
        style={{
          borderColor: "var(--vintage-line)",
          background: "transparent",
          color: "var(--vintage-paper)",
        }}
      />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84Z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z"
        fill="#EB4335"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.05 12.54c-.03-3.02 2.47-4.47 2.58-4.54-1.41-2.06-3.6-2.34-4.38-2.37-1.86-.19-3.64 1.1-4.58 1.1-.95 0-2.42-1.07-3.98-1.04-2.05.03-3.94 1.19-4.99 3.02-2.13 3.69-.54 9.16 1.53 12.15 1.01 1.46 2.22 3.1 3.81 3.04 1.53-.06 2.11-.99 3.96-.99s2.37.99 3.99.96c1.65-.03 2.69-1.49 3.69-2.96 1.16-1.69 1.64-3.33 1.66-3.41-.04-.02-3.2-1.23-3.24-4.87ZM14.03 3.66c.84-1.02 1.41-2.43 1.25-3.84-1.21.05-2.68.81-3.55 1.83-.78.9-1.46 2.34-1.28 3.72 1.35.1 2.73-.69 3.58-1.71Z" />
    </svg>
  );
}
