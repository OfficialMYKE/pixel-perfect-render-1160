import { Heart } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { currentPath, rememberNextPath } from "@/lib/auth-redirect";
import { useFavorites } from "@/lib/favorites";
import { useLanguage } from "@/lib/i18n";

export default function FavoriteButton({
  slug,
  name,
  className = "",
}: {
  slug: string;
  name: string;
  className?: string;
}) {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { slugs, toggle, pending } = useFavorites();
  const { lang } = useLanguage();
  const saved = Boolean(user) && slugs.includes(slug);
  const busy = pending.has(slug);

  const label = authLoading
    ? lang === "es"
      ? `Comprobando sesión para guardar ${name}`
      : `Checking your session to save ${name}`
    : !user
      ? lang === "es"
        ? `Inicia sesión para guardar ${name} en favoritos`
        : `Sign in to save ${name} to favorites`
      : saved
        ? lang === "es"
          ? `Quitar ${name} de favoritos`
          : `Remove ${name} from favorites`
        : lang === "es"
          ? `Guardar ${name} en favoritos`
          : `Save ${name} to favorites`;

  return (
    <button
      type="button"
      className={`fav-btn ${saved ? "is-saved" : ""} ${className}`}
      aria-label={label}
      title={label}
      aria-pressed={saved}
      aria-busy={busy || undefined}
      disabled={authLoading || busy}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (authLoading || busy) return;
        if (!user) {
          rememberNextPath(currentPath());
          void navigate({ to: "/login" });
          return;
        }
        void toggle(slug);
      }}
    >
      <Heart
        size={18}
        strokeWidth={1.7}
        fill={saved ? "currentColor" : "none"}
        aria-hidden="true"
      />
    </button>
  );
}
