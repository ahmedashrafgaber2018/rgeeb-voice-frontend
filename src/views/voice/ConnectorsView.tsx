"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Plug, Search, Info } from "lucide-react";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Tabs, TabsList, TabsTrigger } from "@ahmedashrafgaber2018/ui";
import { Card } from "@ahmedashrafgaber2018/ui";
import { ConnectorCard } from "@/components/voice/ConnectorCard";
import { ConnectorInstallDialog } from "@/components/voice/ConnectorInstallDialog";
import { ZohoIntegrationCard } from "@/components/voice/ZohoIntegrationCard";
import { useVoiceConnectors, useVoiceTools, useVoiceMutations } from "@/services/voice/queries";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { useRouter } from "next/navigation";
import type { VoiceConnector } from "@/types/voice";

export function ConnectorsView() {
  const { t } = useTranslation();
  const router = useRouter();
  const { canManage } = useVoicePermission();

  const { data: connectors = [], isLoading } = useVoiceConnectors();
  const { data: tools = [] } = useVoiceTools();
  const { installConnector } = useVoiceMutations();

  const [activeCategory, setActiveCategory] = React.useState<string>("all");
  const [search, setSearch] = React.useState("");
  const [selectedConnector, setSelectedConnector] = React.useState<VoiceConnector | null>(null);

  // Map existing tools to check if a connector is already installed
  const installedKeys = new Set(tools.map((tool) => tool.name.toLowerCase()));

  const filteredConnectors = connectors.filter((c) => {
    if (activeCategory !== "all" && c.category !== activeCategory) {
      return false;
    }
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {t("voice.connectors.title", "Connectors Gallery")}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
          {t(
            "voice.connectors.subtitle",
            "One-click integrations with your business tools, POS systems, calendars, and CRMs.",
          )}
        </p>
      </div>

      {/* Zoho OAuth Workspace Integration */}
      <React.Suspense fallback={null}>
        <ZohoIntegrationCard />
      </React.Suspense>

      {/* Reinstall notice: templates changed on the 2026-10-18 backend release */}
      <div
        role="note"
        className="flex items-start gap-2 rounded-xl border border-status-warning/25 bg-status-warning/10 px-3.5 py-2.5 text-xs text-foreground"
      >
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          {t(
            "voice.connectors.reinstallNotice",
            "Tools installed before this release from Foodics order status (or any connector whose template changed) must be deleted and installed again to get the new parameters. Deleting a tool removes it from every agent, so attach the new tool to your agents afterwards.",
          )}
        </span>
      </div>

      {/* Filter and Category Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Tabs value={activeCategory} onValueChange={setActiveCategory} className="w-full sm:w-auto">
          <TabsList className="h-auto min-h-10 w-full sm:w-auto overflow-x-auto no-scrollbar scroll-smooth justify-start inline-flex gap-1 bg-muted/60 p-1 rounded-xl">
            <TabsTrigger value="all" className="shrink-0 text-xs px-3 py-1.5">
              {t("common.all", "All")}
            </TabsTrigger>
            <TabsTrigger value="pos" className="shrink-0 text-xs px-3 py-1.5">
              {t("voice.connectors.categories.pos", "POS")}
            </TabsTrigger>
            <TabsTrigger value="calendar" className="shrink-0 text-xs px-3 py-1.5">
              {t("voice.connectors.categories.calendar", "Calendar")}
            </TabsTrigger>
            <TabsTrigger value="messaging" className="shrink-0 text-xs px-3 py-1.5">
              {t("voice.connectors.categories.messaging", "Messaging")}
            </TabsTrigger>
            <TabsTrigger value="crm" className="shrink-0 text-xs px-3 py-1.5">
              {t("voice.connectors.categories.crm", "CRM")}
            </TabsTrigger>
            <TabsTrigger value="commerce" className="shrink-0 text-xs px-3 py-1.5">
              {t("voice.connectors.categories.commerce", "Commerce")}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute start-3 top-2.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("voice.connectors.searchPlaceholder", "Search connectors...")}
            className="ps-9 h-9 text-xs bg-background dark:bg-card border-border dark:border-border/70"
          />
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="h-48 rounded-xl bg-muted/40 dark:bg-muted/20 animate-pulse border border-border/40" />
          <div className="h-48 rounded-xl bg-muted/40 dark:bg-muted/20 animate-pulse border border-border/40" />
          <div className="h-48 rounded-xl bg-muted/40 dark:bg-muted/20 animate-pulse border border-border/40" />
        </div>
      ) : filteredConnectors.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-border/80 dark:border-border/60 dark:bg-card/40 flex flex-col items-center justify-center">
          <Plug className="w-8 h-8 text-muted-foreground opacity-50 mb-2" />
          <h3 className="font-semibold text-foreground text-sm">
            {t("voice.connectors.noMatches", "No connectors found")}
          </h3>
          <p className="text-xs text-muted-foreground mt-1">
            {t(
              "voice.connectors.tryDifferentFilter",
              "Try adjusting your search terms or category filter.",
            )}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredConnectors.map((connector) => {
            const isInstalled = installedKeys.has(connector.key.toLowerCase());
            const matchedTool = tools.find(
              (t) => t.name.toLowerCase() === connector.key.toLowerCase(),
            );

            return (
              <ConnectorCard
                key={connector.key}
                connector={connector}
                isInstalled={isInstalled}
                canManage={canManage}
                onInstall={() => setSelectedConnector(connector)}
                onConfigure={() => {
                  if (matchedTool) {
                    router.push(`/dashboard/tools/${matchedTool.tool_id}`);
                  }
                }}
              />
            );
          })}
        </div>
      )}

      {/* Install Dialog */}
      <ConnectorInstallDialog
        open={!!selectedConnector}
        onOpenChange={(open) => {
          if (!open) setSelectedConnector(null);
        }}
        connector={selectedConnector}
        onInstall={(fields) => {
          if (!selectedConnector) {
            return Promise.reject(new Error("no connector selected"));
          }
          // Body is exactly {"fields": {...}} — the backend builds the locked tool template itself.
          return installConnector.mutateAsync({ key: selectedConnector.key, fields });
        }}
      />
    </div>
  );
}

export default ConnectorsView;
