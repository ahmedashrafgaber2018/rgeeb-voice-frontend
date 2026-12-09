"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  AlertCircle,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Package,
  Settings2,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Skeleton } from "@ahmedashrafgaber2018/ui";
import { Switch } from "@ahmedashrafgaber2018/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@ahmedashrafgaber2018/ui";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ahmedashrafgaber2018/ui";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { useVoiceAgents, useVoiceTenant } from "@/services/voice/queries";
import { useShopAdvisor, useShopAdvisorMutations } from "@/services/voice/shopAdvisorQueries";
import { shopErrorMessage, shopErrorStatus } from "@/lib/voice/shopAdvisor";
import { cn } from "@ahmedashrafgaber2018/ui";
import type { ShopAdvisorCreateInput, ShopAdvisorUpdateInput } from "@/types/shopAdvisor";
import { ShopAdvisorSettingsForm } from "./ShopAdvisorSettingsForm";
import { ShopCatalogPanel } from "./ShopCatalogPanel";
import { ShopAnalyticsPanel } from "./ShopAnalyticsPanel";

type TabKey = "catalog" | "settings" | "analytics";

/**
 * Voice console → Shop Advisor. One advisor per workspace: `404` on GET is the create form,
 * there is no picker and no publish step (every save is live for the next call).
 */
export function ShopAdvisorView() {
  const { t } = useTranslation();
  const { manage } = useVoicePermission();
  const advisorQuery = useShopAdvisor();
  const { data: tenant } = useVoiceTenant();
  const { data: agentsData, isLoading: voicesLoading } = useVoiceAgents();
  const m = useShopAdvisorMutations();
  const [tab, setTab] = React.useState<TabKey>("catalog");
  const [copied, setCopied] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleteConfirm, setDeleteConfirm] = React.useState("");

  const advisor = advisorQuery.data;
  const voices = agentsData?.voices ?? [];
  const maxCallLimit = tenant?.limits?.max_call_seconds ?? 300;
  const hostedOrigin = typeof window !== "undefined" ? window.location.origin : "";
  const generic = t("errors.generic", "Something went wrong. Please try again.");

  const handleCreate = async (input: ShopAdvisorCreateInput) => {
    try {
      await m.createAdvisor.mutateAsync(input);
      toast.success(t("voice.shop.created", "Shop Advisor created. Add products to start."));
      setTab("catalog");
    } catch (err) {
      toast.error(shopErrorMessage(err, generic));
      // "already has a Shop Advisor" → one exists: reload instead of offering a second.
      if (shopErrorStatus(err) === 400) void advisorQuery.refetch();
    }
  };

  const handleUpdate = async (input: ShopAdvisorUpdateInput) => {
    try {
      await m.updateAdvisor.mutateAsync(input);
      toast.success(t("voice.shop.saved", "Saved — live on the next call."));
    } catch (err) {
      toast.error(shopErrorMessage(err, generic));
    }
  };

  const toggleActive = async (next: boolean) => {
    try {
      await m.updateAdvisor.mutateAsync({ is_active: next });
      toast.success(
        next
          ? t("voice.shop.activated", "Assistant is taking calls.")
          : t("voice.shop.paused", "Assistant paused. The public page is offline."),
      );
    } catch (err) {
      toast.error(shopErrorMessage(err, generic));
    }
  };

  const copyLink = async () => {
    if (!advisor?.hosted_url) return;
    try {
      await navigator.clipboard.writeText(advisor.hosted_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error(t("common.copyFailed", "Could not copy"));
    }
  };

  const handleDelete = async () => {
    try {
      await m.deleteAdvisor.mutateAsync();
      toast.success(t("voice.shop.deleted", "Shop Advisor deleted. Call history is kept."));
      setDeleteOpen(false);
      setDeleteConfirm("");
    } catch (err) {
      toast.error(shopErrorMessage(err, generic));
    }
  };

  const header = (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">
        {t("voice.shop.title", "Shop Advisor")}
      </h1>
      <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
        {t(
          "voice.shop.subtitle",
          "A voice shopping assistant that knows your products, sizes and prices — shared as one link.",
        )}
      </p>
    </div>
  );

  // ── loading ──
  if (advisorQuery.isLoading) {
    return (
      <div className="space-y-6">
        {header}
        {/* Advisor status + hosted link card skeleton */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-2">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-3.5 w-64" />
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-24 rounded-lg" />
              <Skeleton className="h-8 w-28 rounded-lg" />
            </div>
          </div>
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
        {/* Tabs bar + catalog table skeleton */}
        <div className="space-y-4">
          <div className="flex gap-2">
            <Skeleton className="h-9 w-28 rounded-lg" />
            <Skeleton className="h-9 w-28 rounded-lg" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
          <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-2">
                <div className="flex items-center gap-3 flex-1">
                  <Skeleton className="h-11 w-11 rounded-lg shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                </div>
                <Skeleton className="h-5 w-20 rounded-md" />
                <Skeleton className="h-8 w-20 rounded-md" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── errors other than "none yet" (403 add-on missing, 400 not provisioned, network) ──
  if (advisorQuery.isError) {
    return (
      <div className="space-y-6">
        {header}
        <div
          className="rounded-2xl border border-dashed border-destructive/40 bg-card p-10 text-center space-y-3"
          role="alert"
        >
          <AlertCircle className="w-10 h-10 mx-auto text-destructive" />
          <p className="text-sm text-foreground">{shopErrorMessage(advisorQuery.error, generic)}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => advisorQuery.refetch()}
            disabled={advisorQuery.isFetching}
          >
            {t("common.retry", "Retry")}
          </Button>
        </div>
      </div>
    );
  }

  // ── empty state: create ──
  if (!advisor) {
    return (
      <div className="space-y-6">
        {header}
        <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card p-5 sm:p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 shrink-0 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-lg font-bold">
                {t("voice.shop.emptyTitle", "Create your Shop Advisor")}
              </h2>
              <ol className="grid gap-1.5 text-xs text-muted-foreground sm:grid-cols-3">
                <li>① {t("voice.shop.step1", "Name it and pick a voice and link")}</li>
                <li>② {t("voice.shop.step2", "Add products or import them from Excel / CSV")}</li>
                <li>③ {t("voice.shop.step3", "Share the link — customers just tap and talk")}</li>
              </ol>
              <p className="text-[11px] text-muted-foreground/80 pt-1 border-t border-border/50">
                {t(
                  "voice.shop.stepNote",
                  "Note: The CSV / Excel import button and product catalog will appear in the Catalog tab immediately after creating the advisor.",
                )}
              </p>
            </div>
          </div>
        </div>
        {voicesLoading ? (
          <Skeleton className="h-72 w-full rounded-2xl" />
        ) : (
          <ShopAdvisorSettingsForm
            mode="create"
            voices={voices}
            maxCallLimit={maxCallLimit}
            hostedOrigin={hostedOrigin}
            canManage={manage}
            isPending={m.createAdvisor.isPending}
            onCreate={handleCreate}
          />
        )}
      </div>
    );
  }

  // ── existing advisor ──
  return (
    <div className="space-y-6">
      {header}

      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-11 h-11 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-bold text-foreground truncate" dir="auto">
                  {advisor.name}
                </p>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px]",
                    advisor.is_active
                      ? "border-status-success/30 bg-status-success/10 text-status-success"
                      : "border-border text-muted-foreground",
                  )}
                >
                  {advisor.is_active
                    ? t("voice.shop.live", "Live")
                    : t("voice.shop.pausedBadge", "Paused")}
                </Badge>
              </div>
              <a
                href={advisor.hosted_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-1 text-xs text-muted-foreground hover:text-primary"
                dir="ltr"
              >
                <span className="truncate">{advisor.hosted_url}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => void copyLink()}
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-status-success" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? t("common.copied", "Copied") : t("voice.shop.copyLink", "Copy link")}
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <a href={advisor.hosted_url} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-3.5 h-3.5" />
                {t("voice.shop.tryIt", "Try it")}
              </a>
            </Button>
            {manage && (
              <label className="flex items-center gap-2 rounded-lg border border-border px-2.5 py-1.5 text-xs">
                <Switch
                  checked={advisor.is_active}
                  onCheckedChange={(v) => void toggleActive(v)}
                  disabled={m.updateAdvisor.isPending}
                  aria-label={t("voice.shop.settings.active", "Accept calls")}
                />
                {t("voice.shop.settings.active", "Accept calls")}
              </label>
            )}
          </div>
        </div>
        {!advisor.is_active && (
          <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-status-warning/10 px-3 py-2 text-xs text-foreground">
            <AlertCircle className="w-4 h-4 text-status-warning shrink-0" />
            {t(
              "voice.shop.pausedHint",
              "Paused: the public link shows “unavailable” and no new calls start. Your catalog is kept.",
            )}
          </p>
        )}
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)}>
        <TabsList>
          <TabsTrigger value="catalog" className="gap-1.5">
            <Package className="w-4 h-4" />
            {t("voice.shop.tabs.catalog", "Catalog")}
          </TabsTrigger>
          <TabsTrigger value="settings" className="gap-1.5">
            <Settings2 className="w-4 h-4" />
            {t("voice.shop.tabs.settings", "Settings")}
          </TabsTrigger>
          <TabsTrigger value="analytics" className="gap-1.5">
            <BarChart3 className="w-4 h-4" />
            {t("voice.shop.tabs.analytics", "Analytics")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="mt-5">
          <ShopCatalogPanel canManage={manage} />
        </TabsContent>

        <TabsContent value="settings" className="mt-5 space-y-6">
          <ShopAdvisorSettingsForm
            mode="edit"
            initial={advisor}
            voices={voices}
            maxCallLimit={maxCallLimit}
            hostedOrigin={hostedOrigin}
            canManage={manage}
            isPending={m.updateAdvisor.isPending}
            onUpdate={handleUpdate}
          />
          {manage && (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-sm text-destructive">
                  {t("voice.shop.deleteTitle", "Delete Shop Advisor")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t(
                    "voice.shop.deleteHint",
                    "Removes the assistant, catalog, products and product analytics. Call history and usage stay.",
                  )}
                </p>
              </div>
              <Button
                variant="destructive"
                size="sm"
                className="gap-1.5 shrink-0"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="w-4 h-4" />
                {t("common.delete", "Delete")}
              </Button>
            </div>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="mt-5">
          <ShopAnalyticsPanel />
        </TabsContent>
      </Tabs>

      <Dialog
        open={deleteOpen}
        onOpenChange={(o) => {
          setDeleteOpen(o);
          if (!o) setDeleteConfirm("");
        }}
      >
        <DialogContent className="sm:max-w-md sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="w-5 h-5" />
              {t("voice.shop.deleteTitle", "Delete Shop Advisor")}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {t(
                "voice.shop.deleteConfirm",
                "This deletes every product and its analytics. Type {{slug}} to confirm.",
                {
                  slug: advisor.slug,
                },
              )}
            </DialogDescription>
          </DialogHeader>
          <Input
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            dir="ltr"
            className="font-mono"
            placeholder={advisor.slug}
            aria-label={t("voice.shop.deleteTitle", "Delete Shop Advisor")}
          />
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              disabled={m.deleteAdvisor.isPending}
            >
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => void handleDelete()}
              disabled={m.deleteAdvisor.isPending || deleteConfirm.trim() !== advisor.slug}
              className="gap-2"
            >
              {m.deleteAdvisor.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {t("common.delete", "Delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ShopAdvisorView;
