import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({ meta: [
    { title: "Acceso — AVNYC" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: AuthCallback,
});

function AuthCallback() {
  const [message, setMessage] = useState("Confirmando tu acceso…");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const code = new URL(window.location.href).searchParams.get("code");
        const { data, error } = code
          ? await supabase.auth.exchangeCodeForSession(code)
          : await supabase.auth.getSession();
        if (error || !data.session) {
          if (active) setMessage("No pudimos confirmar tu acceso. Vuelve a iniciar sesión o solicita un nuevo correo.");
          return;
        }
        window.location.replace("/inventory");
      } catch {
        if (active) setMessage("No pudimos confirmar tu acceso. Vuelve a iniciar sesión o solicita un nuevo correo.");
      }
    })();
    return () => { active = false; };
  }, []);

  return <div className="inv-page"><main className="inv-main">
    <p className="inv-eyebrow">ACCESO PRIVADO / AVNYC</p>
    <h1>VERIFICANDO<span>.</span></h1>
    <p role="status">{message}</p>
    <a href="/inventory">Ir al inventario</a>
  </main></div>;
}
