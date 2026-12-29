import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";

export default function InventoryAccess() {
  const cache = useQueryClient();
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function social(provider: "google" | "lovable") {
    setBusy(true); setMessage("");
    try {
      if (provider === "google") {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${window.location.origin}/inventory`,
            queryParams: { prompt: "select_account" },
          },
        });
        if (error) setMessage(`No se pudo iniciar sesión con Google: ${error.message}`);
        return;
      }

      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/inventory` });
      if (result.error) setMessage(`No se pudo iniciar sesión: ${result.error.message}`);
      if (!result.redirected) await cache.invalidateQueries({ queryKey: ["inventory-session"] });
    } catch (error) {
      setMessage(error instanceof Error ? `No se pudo iniciar sesión: ${error.message}` : "No se pudo iniciar sesión.");
    }
    finally { setBusy(false); }
  }
  return <section className="inv-access">
    <p className="inv-eyebrow">ACCESO PRIVADO / AVNYC</p>
    <h2>{signup ? "CREAR CUENTA" : "ENTRAR AL ARCHIVO"}</h2>
    <p>Solo las cuentas autorizadas pueden gestionar prendas. Registrarte no concede permisos de administrador.</p>
    <div className="inv-social">
      <Button variant="outline" disabled={busy} onClick={() => social("google")} className="inv-google">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
        Continuar con Google
      </Button>
      <Button variant="outline" className="inv-provider" disabled={busy} onClick={() => social("lovable")}><LovableMark className="size-[18px]"/>Continuar con Lovable</Button>
    </div>
    <form onSubmit={async e => {
      e.preventDefault(); const form = new FormData(e.currentTarget); setBusy(true); setMessage("");
      const email = String(form.get("email")); const password = String(form.get("password"));
      try {
        if (signup) {
          const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/inventory` } });
          if (error) setMessage("No se pudo crear la cuenta. Comprueba el correo y usa una contraseña segura.");
          else if (!data.session) setMessage("Revisa tu correo y confirma tu cuenta antes de entrar.");
        } else {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) setMessage("No pudimos iniciar sesión. Comprueba tus datos y la confirmación del correo.");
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
