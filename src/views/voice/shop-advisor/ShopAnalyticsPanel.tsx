"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { BarChart3, Eye, MousePointerClick, Target } from "lucide-react";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Skeleton } from "@ahmedashrafgaber2018/ui";
import { cn } from "@ahmedashrafgaber2018/ui";
import { voiceLocale } from "@/lib/voice/format";
import { isAr } from "@/lib/i18n";
import { ratePct, shopAnalyticsRange } from "@/lib/voice/shopAdvisor";
import { useShopAnalytics } from "@/services/voice/shopAdvisorQueries";

const PRESETS = [7, 30, 90] as const;

/** Read-only product analytics — written by the voice service, never recorded by the console. */
export function ShopAnalyticsPanel() {
  const { t, i18n } = useTranslation();
  const locale = voiceLocale(isAr(i18n));
  const [days, setDays] = React.useState<(typeof PRESETS)[number]>(30);
  // Recompute the window only when the preset changes (stable query key).
  const range = React.useMemo(() => shopAnalyticsRange(days), [days]);
  const { data, isLoading, isError, refetch, isFetching } = useShopAnalytics(range);

  const fmt = (n: number) => n.toLocaleString(locale);
  const totals = data?.totals ?? { product_shown: 0, product_focused: 0, product_opened: 0 };
  const maxShown = Math.max(1, ...(data?.products ?? []).map((p) => p.product_shown));

  const tiles = [
    {
      key: "shown",
      icon: Eye,
      label: t("voice.shop.analytics.shown", "Shown"),
      hint: t("voice.shop.analytics.shownHint", "The assistant brought the product up"),
      value: totals.product_shown,
      rate: null as number | null,
    },
    {
      key: "focused",
      icon: Target,
      label: t("voice.shop.analytics.focused", "Focused"),
      hint: t("voice.shop.analytics.focusedHint", "Focused on one option or detail"),
      value: totals.product_focused,
      rate: ratePct(totals.product_focused, totals.product_shown),
    },
    {
      key: "opened",
      icon: MousePointerClick,
      label: t("voice.shop.analytics.opened", "Opened"),
      hint: t("voice.shop.analytics.openedHint", "Caller was sent to the product link"),
      value: totals.product_opened,
      rate: ratePct(totals.product_opened, totals.product_shown),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-primary" />
          <h3 className="font-semibold text-sm">
            {t("voice.shop.analytics.title", "Product analytics")}
          </h3>
        </div>
        <div className="inline-flex rounded-lg border border-border p-0.5" role="group">
          {PRESETS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              aria-pressed={days === d}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                days === d
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              {t("voice.shop.analytics.lastDays", "Last {{count}} days", { count: d })}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {tiles.map((tile) => (
          <div key={tile.key} className="rounded-2xl border border-border bg-card p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <tile.icon className="w-3.5 h-3.5 text-primary" />
                {tile.label}
              </span>
              {tile.rate !== null && !isLoading && (
                <span className="tabular-nums">{tile.rate}%</span>
              )}
            </div>
            {isLoading ? (
              <Skeleton className="mt-2 h-7 w-16" />
            ) : (
              <p className="mt-1 text-2xl font-bold tabular-nums">{fmt(tile.value)}</p>
            )}
            <p className="mt-0.5 text-[11px] text-muted-foreground">{tile.hint}</p>
          </div>
        ))}
      </div>

      {isError ? (
        <div className="rounded-2xl border border-dashed border-destructive/40 p-8 text-center space-y-3">
          <p className="text-sm text-destructive">
            {t("voice.shop.analytics.loadFailed", "Could not load analytics.")}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            {t("common.retry", "Retry")}
          </Button>
        </div>
      ) : isLoading ? (
        <Skeleton className="h-48 w-full rounded-2xl" />
      ) : !data || data.products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          {t(
            "voice.shop.analytics.empty",
            "No product activity in this period yet. It appears after callers talk to the assistant.",
          )}
        </div>
      ) : (
        <div
          className={cn(
            "rounded-2xl border border-border bg-card overflow-hidden shadow-xs",
            isFetching && "opacity-70",
          )}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 text-start font-semibold">
                    {t("voice.shop.product.title", "Title")}
                  </th>
                  <th className="px-4 py-2.5 text-end font-semibold">
                    {t("voice.shop.analytics.shown", "Shown")}
                  </th>
                  <th className="px-4 py-2.5 text-end font-semibold">
                    {t("voice.shop.analytics.focused", "Focused")}
                  </th>
                  <th className="px-4 py-2.5 text-end font-semibold">
                    {t("voice.shop.analytics.opened", "Opened")}
                  </th>
                  <th className="px-4 py-2.5 text-end font-semibold">
                    {t("voice.shop.analytics.openRate", "Open rate")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.products.map((p, i) => (
                  <tr
                    key={`${p.product_id ?? "deleted"}-${p.title}-${i}`}
                    className={cn(p.deleted && "text-muted-foreground")}
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="truncate max-w-[16rem]" dir="auto">
                          {p.title}
                        </span>
                        {p.deleted && (
                          <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                            {t("voice.shop.analytics.deleted", "Deleted")}
                          </Badge>
                        )}
                      </div>
                      <div className="mt-1 h-1 w-full max-w-[16rem] rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary/70"
                          style={{ width: `${Math.round((p.product_shown / maxShown) * 100)}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-end tabular-nums">{fmt(p.product_shown)}</td>
                    <td className="px-4 py-2.5 text-end tabular-nums">{fmt(p.product_focused)}</td>
                    <td className="px-4 py-2.5 text-end tabular-nums">{fmt(p.product_opened)}</td>
                    <td className="px-4 py-2.5 text-end tabular-nums">
                      {ratePct(p.product_opened, p.product_shown)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.products.length >= 100 && (
            <p className="border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
              {t(
                "voice.shop.analytics.top100",
                "Showing the top 100 products. Totals include every product.",
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
