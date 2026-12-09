"use client";

import { AuthLayout, ResetPasswordForm } from "@ahmedashrafgaber2018/ui";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import * as React from "react";
import { env } from "@/lib/env";

function ResetPasswordInner() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const email = params.get("email") ?? "";

  return (
    <ResetPasswordForm
      LinkComponent={Link}
      token={token}
      email={email}
      signInHref="/login"
      onSubmit={async () => ({
        status: "error",
        message: `Connect reset endpoint on ${env.apiUrl} in Phase V1.`,
      })}
    />
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthLayout product="voice">
      <React.Suspense>
        <ResetPasswordInner />
      </React.Suspense>
    </AuthLayout>
  );
}
