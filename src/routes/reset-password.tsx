import { createFileRoute } from "@tanstack/react-router";
import ResetPasswordForm from "@/components/ui/reset-password-form";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nueva contraseña — Authentic Vintage Store" },
      { name: "description", content: "Crea una contraseña nueva para tu cuenta de Authentic Vintage Store." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
