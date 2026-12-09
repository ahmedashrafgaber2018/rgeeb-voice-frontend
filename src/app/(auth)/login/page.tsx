"use client";

import { AuthLayout, LoginForm } from "@ahmedashrafgaber2018/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { env } from "@/lib/env";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  return (
    <AuthLayout product="voice">
      <LoginForm
        LinkComponent={Link}
        onSubmit={login}
        onSuccess={() => {
          // Route to Admin Portal when account manager logs in, Console when customer logs in.
          const role = document.cookie.match(/(?:^|; )voice\.auth\.role=([^;]+)/)?.[1];
          router.push(role === "admin" ? "/admin" : "/dashboard");
        }}
        forgotPasswordHref=""
        hubContactUrl={`${env.hubUrl}/contact`}
      />
    </AuthLayout>
  );
}
