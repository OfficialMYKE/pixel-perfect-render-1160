import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { registerAccount } from "@/lib/account.functions";
import { rememberNextPath } from "@/lib/auth-redirect";
import { Button } from "@/components/ui/button";

export default function InventoryAccess() {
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
