"use client";

import { AppShell, PermissionProvider, type NavGroup } from "@ahmedashrafgaber2018/ui";
import {
  BarChart3,
  BookOpen,
  Bot,
  Code2,
  Inbox,
  LayoutDashboard,
  Phone,
  PhoneCall,
  Plug,
  Radio,
  Rocket,
  Settings,
  ShoppingBag,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();

  const nav: NavGroup[] = [
    {
      id: "operations",
      label: t("nav.groupOperations"),
      items: [
        { id: "overview", label: t("nav.overview"), href: "/dashboard", icon: <LayoutDashboard /> },
        { id: "live", label: t("nav.live"), href: "/dashboard/live", icon: <Radio /> },
        { id: "calls", label: t("nav.calls"), href: "/dashboard/calls", icon: <PhoneCall /> },
        { id: "inbox", label: t("nav.inbox"), href: "/dashboard/inbox", icon: <Inbox /> },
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
        { id: "settings", label: t("nav.settings"), href: "/dashboard/settings", icon: <Settings /> },
      ],
    },
  ];

  return (
    <PermissionProvider permissions={["*"]}>
      <AppShell
        product="voice"
        nav={nav}
        activeHref={pathname}
        LinkComponent={Link}
        collapseStorageKey="voice.sidebar.collapsed"
        onLogout={() => router.push("/login")}
      >
        {children}
      </AppShell>
    </PermissionProvider>
  );
}
