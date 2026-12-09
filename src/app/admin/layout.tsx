"use client";

import { AppShell, PermissionProvider, type NavGroup } from "@ahmedashrafgaber2018/ui";
import { Activity, Building2, Plug } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();
  const { user, logout } = useAuth();

  const nav: NavGroup[] = [
    {
      id: "admin",
      label: t("admin.portalLabel", "Voice Admin"),
      items: [
        { id: "tenants", label: t("admin.customers", "Customers"), href: "/admin", icon: <Building2 />, permission: "admin.voice.read" },
        { id: "health", label: t("admin.health", "System Health"), href: "/admin/health", icon: <Activity />, permission: "admin.voice.read" },
        { id: "zoho", label: t("admin.zohoApp", "Zoho App"), href: "/admin/zoho", icon: <Plug />, permission: "admin.voice.read" },
      ],
    },
  ];

  return (
    <PermissionProvider permissions={user?.permissions ?? ["admin.voice.read", "admin.voice.update"]}>
      <AppShell
        product="voice"
        nav={nav}
        activeHref={pathname}
        user={user ? { name: user.name, email: user.email, role: "Admin" } : undefined}
        LinkComponent={Link}
        collapseStorageKey="voice.admin.sidebar.collapsed"
        onLogout={async () => {
          await logout();
          router.push("/login");
        }}
      >
        {children}
      </AppShell>
    </PermissionProvider>
  );
}
