import { AuthShell } from "@/components/auth-shell";
import { ResetPasswordTokenForm } from "@/components/reset-password-token-form";

export const metadata = { title: "Choose a new password", robots: { index: false, follow: false } };

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Pick something you have not used before."
    >
      <ResetPasswordTokenForm />
    </AuthShell>
  );
}
