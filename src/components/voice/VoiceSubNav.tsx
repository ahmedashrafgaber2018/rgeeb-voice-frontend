"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Activity,
  Bell,
  Users,
  Wrench,
  Plug,
  Phone,
  PhoneCall,
  BookOpen,
  Code2,
  BarChart3,
  ShoppingBag,
} from "lucide-react";
import { cn } from "@ahmedashrafgaber2018/ui";
import { filterVoiceNav } from "@/lib/voice/featureFlags";
import { useVoiceCalls } from "@/services/voice/queries";

interface NavItem {
  href: string;
  labelKey: string;
  fallback: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  /** Shows the open follow-up count. */
  inboxBadge?: boolean;
}

interface NavGroup {
  id: string;
  labelKey: string;
  fallback: string;
  items: NavItem[];
}

/**
 * Sub-navigation grouped by job-to-be-done, so 11 flat tabs read as 3 short sections:
 * operate the agent day-to-day, build it, then deploy / bill it.
 */
const NAV_GROUPS: NavGroup[] = [
  {
    id: "operate",
    labelKey: "voice.nav.groups.operate",
    fallback: "Operate",
    items: [
      {
        href: "/dashboard",
        labelKey: "voice.nav.overview",
        fallback: "Overview",
        icon: LayoutDashboard,
        exact: true,
      },
      {
        href: "/dashboard/live",
        labelKey: "voice.nav.live",
        fallback: "Live Monitor",
        icon: Activity,
      },
      {
        href: "/dashboard/inbox",
        labelKey: "voice.nav.inbox",
        fallback: "Inbox",
        icon: Bell,
        inboxBadge: true,
      },
      {
        href: "/dashboard/calls",
        labelKey: "voice.nav.calls",
        fallback: "Calls",
        icon: PhoneCall,
      },
    ],
  },
  {
    id: "build",
    labelKey: "voice.nav.groups.build",
    fallback: "Build",
    items: [
      {
        href: "/dashboard/agents",
        labelKey: "voice.nav.agents",
        fallback: "Agents",
        icon: Users,
      },
      {
        href: "/dashboard/shop-advisor",
        labelKey: "voice.nav.shopAdvisor",
        fallback: "Shop Advisor",
        icon: ShoppingBag,
      },
      {
        href: "/dashboard/knowledge",
        labelKey: "voice.nav.knowledge",
        fallback: "Knowledge",
        icon: BookOpen,
      },
      {
        href: "/dashboard/tools",
        labelKey: "voice.nav.tools",
        fallback: "Tools",
        icon: Wrench,
      },
      {
        href: "/dashboard/connectors",
        labelKey: "voice.nav.connectors",
        fallback: "Connectors",
        icon: Plug,
      },
    ],
  },
  {
    id: "deploy",
    labelKey: "voice.nav.groups.deploy",
    fallback: "Deploy",
    items: [
      {
        href: "/dashboard/numbers",
        labelKey: "voice.nav.numbers",
        fallback: "Numbers",
        icon: Phone,
      },
      {
        href: "/dashboard/install",
        labelKey: "voice.nav.install",
        fallback: "Install",
        icon: Code2,
      },
      {
        href: "/dashboard/usage",
        labelKey: "voice.nav.usage",
        fallback: "Usage",
        icon: BarChart3,
      },
    ],
  },
];

export function VoiceSubNav() {
  const pathname = usePathname();
  const { t } = useTranslation();

  // Same query key as the inbox page → shared cache, no extra request when on the inbox.
  const { data: followups } = useVoiceCalls({ needs_followup: true, per_page: 100 });
  const openFollowups = React.useMemo(
    () => (followups?.items ?? []).filter((c) => !c.handled_at).length,
    [followups?.items],
  );

  const groups = NAV_GROUPS.map((g) => ({ ...g, items: filterVoiceNav(g.items) })).filter(
    (g) => g.items.length > 0,
  );

  return (
    <nav
      aria-label={t("voice.nav.ariaLabel", "Voice Agent navigation")}
      className="scrollbar-none flex touch-pan-x items-center gap-1 overflow-x-auto border-b border-border/70 pb-2"
    >
      {groups.map((group, gi) => (
        <div
          key={group.id}
          role="group"
          aria-label={t(group.labelKey, group.fallback)}
          className={cn(
            "flex shrink-0 items-center gap-1",
            gi > 0 && "ms-1 border-s border-border/70 ps-2",
          )}
        >
          <span className="hidden pe-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70 xl:inline">
            {t(group.labelKey, group.fallback)}
          </span>
          {group.items.map((item) => {
            const isActive = item.exact ? pathname === item.href : pathname?.startsWith(item.href);
            const Icon = item.icon;
            const showBadge = item.inboxBadge && openFollowups > 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                  isActive
                    ? "border-primary/40 bg-primary/10 font-semibold text-primary"
                    : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span>{t(item.labelKey, item.fallback)}</span>
                {showBadge && (
                  <span
                    className={cn(
                      "min-w-[18px] rounded-full px-1.5 text-center text-[10px] font-bold leading-[18px]",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-primary/15 text-primary",
                    )}
                  >
                    {openFollowups > 99 ? "99+" : openFollowups}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
