"use client";

import { AuthLayout, ForgotPasswordForm } from "@ahmedashrafgaber2018/ui";
import Link from "next/link";
import { env } from "@/lib/env";

export default function ForgotPasswordPage() {
  return (
    <AuthLayout product="voice">
      <ForgotPasswordForm
        LinkComponent={Link}
        backHref="/login"
        onSubmit={async () => ({
          status: "error",
          message: `Connect password reset endpoint on ${env.apiUrl} in Phase V1.`,
        })}
      />
    </AuthLayout>
  );
}
