import { ResetPasswordTokenForm } from "@/components/reset-password-token-form";

export const metadata = { title: "Choose a new password", robots: { index: false, follow: false } };

export default function ResetPasswordPage() {
  return <ResetPasswordTokenForm />;
}
