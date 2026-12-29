import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

function redirectUrl() {
  return import.meta.env["VITE_DEV_SUPABASE_REDIRECT_URL"] || `${window.location.origin}/auth/callback`;
}

export default function InventoryAccess() {
  const cache = useQueryClient();
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  return <section className="inv-access">
    <p className="inv-eyebrow">ACCESO PRIVADO / AVNYC</p>
    <h2>{signup ? "CREAR CUENTA" : "ENTRAR AL ARCHIVO"}</h2>
    <p>Solo el correo autorizado del administrador puede gestionar prendas. Crear una cuenta no concede permisos.</p>
    <form onSubmit={async e => {
      e.preventDefault(); const form = new FormData(e.currentTarget); setBusy(true); setMessage("");
      const email = String(form.get("email")).trim(); const password = String(form.get("password"));
      try {
        if (signup) {
          const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirectUrl() } });
          if (error) {
            const detail = error.message.toLowerCase();
            setMessage(detail.includes("rate") ? "Demasiados intentos. Espera unos minutos antes de volver a intentarlo." : detail.includes("password") ? "Usa una contraseña de al menos 8 caracteres." : "No se pudo crear la cuenta. Comprueba el correo e inténtalo de nuevo.");
          } else if (!data.session) setMessage("Revisa tu correo y confirma tu cuenta antes de entrar.");
        } else {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) {
            const detail = error.message.toLowerCase();
            if (detail.includes("not confirmed")) setMessage("Confirma tu correo antes de iniciar sesión.");
            else if (detail.includes("rate")) setMessage("Demasiados intentos. Espera unos minutos antes de volver a intentarlo.");
            else setMessage("No pudimos iniciar sesión. Comprueba tus datos y la confirmación del correo.");
          }
        }
        await cache.invalidateQueries({ queryKey: ["inventory-session"] });
      } catch { setMessage("No hay conexión. Inténtalo de nuevo."); }
      finally { setBusy(false); }
    }}>
      <label>Correo electrónico<input name="email" type="email" required autoComplete="email" /></label>
      <label>Contraseña<input name="password" type="password" required minLength={signup ? 8 : 1} autoComplete={signup ? "new-password" : "current-password"} /></label>
      <Button variant="editorial" className="inv-primary" type="submit" disabled={busy}>{busy ? "Espera…" : signup ? "Crear cuenta" : "Entrar"}</Button>
    </form>
    <Button variant="editorial" className="inv-text-button" disabled={busy} onClick={() => { setSignup(!signup); setMessage(""); }}>{signup ? "Ya tengo una cuenta" : "Crear una cuenta"}</Button>
    {message && <p role="status">{message}</p>}
  </section>;
}
