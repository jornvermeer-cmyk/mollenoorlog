import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/components/auth/ResetPasswordPage";

export const Route = createFileRoute("/reset-password")({ ssr: false, head: () => ({ meta: [{ title: "Nieuw wachtwoord · Mollenoorlog" }] }), component: ResetPasswordPage });
