import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { consumeNextPath } from "@/lib/auth-redirect";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({
    meta: [{ title: "Acceso — AVNYC" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: AuthCallback,
});

function AuthCallback() {
  const [message, setMessage] = useState("Confirmando tu acceso…");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const url = new URL(window.location.href);
        const authError =
          url.searchParams.get("error_description") || url.searchParams.get("error");
        if (authError) {
          if (active) {
            const cancelled =
              url.searchParams.get("error") === "access_denied" ||
              authError.toLowerCase().includes("access_denied") ||
              authError.toLowerCase().includes("cancel");
            setMessage(
              cancelled
                ? "Cancelaste el inicio de sesión. Cuando quieras, inténtalo de nuevo."
                : "El enlace de acceso expiró o ya fue utilizado. Solicita uno nuevo e inténtalo otra vez.",
            );
          }
          return;
        }

        const code = url.searchParams.get("code");
        const { data, error } = code
          ? await supabase.auth.exchangeCodeForSession(code)
          : await supabase.auth.getSession();
        if (error || !data.session) {
          if (active) {
            setMessage(
              "No pudimos confirmar tu acceso. Vuelve a iniciar sesión o solicita un nuevo correo.",
            );
          }
          return;
        }
        window.location.replace(consumeNextPath());
      } catch {
        if (active) {
          setMessage(
            "No pudimos confirmar tu acceso. Vuelve a iniciar sesión o solicita un nuevo correo.",
          );
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="inv-page">
      <main className="inv-main">
        <p className="inv-eyebrow">ACCESO / AVNYC</p>
        <h1>
          VERIFICANDO<span>.</span>
        </h1>
        <p role="status">{message}</p>
        <a href="/login">Volver a iniciar sesión</a>
      </main>
    </div>
  );
}
