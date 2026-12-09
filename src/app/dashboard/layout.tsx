"use client";

import { Suspense, useEffect } from "react";
import { AppShell, PermissionProvider, type NavGroup } from "@ahmedashrafgaber2018/ui";
import {
  BarChart3,
  BookOpen,
  Bot,
  Code2,
  Inbox,
  LayoutDashboard,
  Mic2,
  Phone,
  PhoneCall,
  Plug,
  Radio,
  Rocket,
  ShoppingBag,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/AuthContext";
import { useVoiceInboxCount } from "@/hooks/voice/useVoiceInboxCount";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();
  const { user, loading, logout } = useAuth();
  const inboxCount = useVoiceInboxCount();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    } else if (!loading && user?.type === "admin") {
      router.replace("/admin");
    }
  }, [loading, user, router]);

  const nav: NavGroup[] = [
    {
      id: "operations",
      label: t("nav.groupOperations"),
      items: [
        { id: "overview", label: t("nav.overview"), href: "/dashboard", icon: <LayoutDashboard /> },
        { id: "live", label: t("nav.live"), href: "/dashboard/live", icon: <Radio /> },
        { id: "calls", label: t("nav.calls"), href: "/dashboard/calls", icon: <PhoneCall /> },
        {
          id: "inbox",
          label: t("nav.inbox"),
          href: "/dashboard/inbox",
          icon: <Inbox />,
          badge: inboxCount > 0 ? inboxCount : undefined,
        },
      ],
    },
    {
      id: "build",
      label: t("nav.groupBuild"),
      items: [
        { id: "agents", label: t("nav.agents"), href: "/dashboard/agents", icon: <Bot /> },
        { id: "shop-advisor", label: t("nav.shopAdvisor"), href: "/dashboard/shop-advisor", icon: <ShoppingBag /> },
        { id: "knowledge", label: t("nav.knowledge"), href: "/dashboard/knowledge", icon: <BookOpen /> },
        { id: "tools", label: t("nav.tools"), href: "/dashboard/tools", icon: <Wrench /> },
        { id: "voices", label: t("nav.voices", "Cloned Voices"), href: "/dashboard/voices", icon: <Mic2 /> },
        { id: "numbers", label: t("nav.numbers"), href: "/dashboard/numbers", icon: <Phone /> },
        { id: "connectors", label: t("nav.connectors"), href: "/dashboard/connectors", icon: <Plug /> },
      ],
    },
    {
      id: "workspace",
      label: t("nav.groupWorkspace"),
      items: [
        { id: "install", label: t("nav.install"), href: "/dashboard/install", icon: <Code2 /> },
        { id: "usage", label: t("nav.usage"), href: "/dashboard/usage", icon: <BarChart3 /> },
        { id: "onboarding", label: t("nav.onboarding"), href: "/dashboard/onboarding", icon: <Rocket /> },
      ],
    },
  ];

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <PermissionProvider permissions={user?.permissions ?? []}>
      <AppShell
        product="voice"
        nav={nav}
        activeHref={pathname}
        LinkComponent={Link}
        collapseStorageKey="voice.sidebar.collapsed"
        user={user ? { name: user.name, email: user.email } : undefined}
        onLogout={handleLogout}
      >
        <Suspense fallback={null}>{children}</Suspense>
      </AppShell>
    </PermissionProvider>
  );
}
