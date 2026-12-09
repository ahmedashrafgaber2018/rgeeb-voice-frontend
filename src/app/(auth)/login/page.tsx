"use client";

import { AuthLayout, LoginForm } from "@ahmedashrafgaber2018/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { env } from "@/lib/env";

export default function LoginPage() {
  const router = useRouter();

  return (
    <AuthLayout product="voice">
      <LoginForm
        LinkComponent={Link}
        onSubmit={async () => {
          // Replaced with real voice-api.rgeeb.com auth call in Phase V1.
          return {
            status: "error",
            message: `Connect auth endpoint on ${env.apiUrl} in Phase V1.`,
          };
        }}
        onSuccess={() => router.push("/dashboard")}
        forgotPasswordHref="/forgot-password"
        hubContactUrl={`${env.hubUrl}/contact`}
      />
    </AuthLayout>
  );
}
