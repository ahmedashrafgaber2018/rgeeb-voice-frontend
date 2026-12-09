"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Phone, Plus, Search } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Card } from "@ahmedashrafgaber2018/ui";
import { NumberCard } from "@/components/voice/NumberCard";
import { BuyNumberDialog } from "@/components/voice/BuyNumberDialog";
import { AddOwnNumberDialog } from "@/components/voice/AddOwnNumberDialog";
import { useVoiceNumbers, useVoiceAgents, useVoiceMutations } from "@/services/voice/queries";
import { useVoicePermission } from "@/hooks/useVoicePermission";
import { voiceFeature } from "@/lib/voice/featureFlags";

export function NumbersView() {
  const { t } = useTranslation();
  const { canManage } = useVoicePermission();
  // Carrier search/purchase/release APIs do not exist yet (board + carrier decisions pending):
  // numbers are provisioned by Rqeeb operations; the console only lists and assigns them.
  const canBuy = voiceFeature("numbersBuy") && canManage;
  const { data: numbers = [], isLoading: isLoadingNumbers } = useVoiceNumbers();
  const { data: agentsData } = useVoiceAgents();
  const { buyNumber, updateNumber, releaseNumber } = useVoiceMutations();

  const [buyDialogOpen, setBuyDialogOpen] = React.useState(false);
  const [ownDialogOpen, setOwnDialogOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");

  const agents = agentsData?.agents || [];

  const filteredNumbers = numbers.filter((num) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      num.e164.toLowerCase().includes(q) ||
      (num.agent_name && num.agent_name.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {t("voice.numbers.title", "Phone Numbers")}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {t(
              "voice.numbers.subtitle",
              "Manage Saudi telephone DID numbers connected to your Voice AI agents.",
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManage && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setOwnDialogOpen(true)}
              className="gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{t("voice.numbers.connectOwn", "Connect Own Number")}</span>
            </Button>
          )}
          {canBuy && (
            <Button
              size="sm"
              onClick={() => setBuyDialogOpen(true)}
              className="gap-1.5 shadow-sm w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" />
              <span>{t("voice.numbers.get", "Get a Number")}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 absolute start-3 top-2.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("voice.numbers.searchPlaceholder", "Search by number or agent...")}
            className="ps-9 h-9 text-xs bg-background dark:bg-card border-border dark:border-border/70"
          />
        </div>
      </div>

      {/* Numbers Grid */}
      {isLoadingNumbers ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-36 rounded-xl bg-muted/40 dark:bg-muted/20 animate-pulse border border-border/40" />
          <div className="h-36 rounded-xl bg-muted/40 dark:bg-muted/20 animate-pulse border border-border/40" />
        </div>
      ) : filteredNumbers.length === 0 ? (
        <Card className="p-12 text-center border-dashed border-border/80 dark:border-border/60 dark:bg-card/40 flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-full bg-primary/10 dark:bg-primary/20 text-primary flex items-center justify-center mb-3">
            <Phone className="w-6 h-6 opacity-60" />
          </div>
          <h3 className="font-semibold text-foreground text-sm">
            {search
              ? t("voice.numbers.noMatches", "No phone numbers match your search")
              : t("voice.numbers.none", "No Phone Numbers Assigned")}
          </h3>
          <p className="text-xs text-muted-foreground max-w-md mt-1 mb-4">
            {canBuy
              ? t(
                  "voice.numbers.noneHint",
                  "Connect a Saudi telephone number (+966) to enable callers to reach your AI agent directly via cellular or landline.",
                )
              : t(
                  "voice.numbers.provisionedByOps",
                  "Phone numbers are provisioned by Rgeeb operations. Contact support to get a Saudi number; once it is assigned to your account it appears here and you can attach it to an agent.",
                )}
          </p>
          {canBuy && !search && (
            <Button
              size="sm"
              onClick={() => setBuyDialogOpen(true)}
              className="gap-1.5 w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" />
              <span>{t("voice.numbers.get", "Get your first number")}</span>
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNumbers.map((num) => (
            <NumberCard
              key={num.id}
              number={num}
              agents={agents}
              disabled={!canManage}
              onAssignAgent={async (agentId) => {
                await updateNumber.mutateAsync({ id: num.id, agent_id: agentId });
              }}
              onRelease={
                canBuy
                  ? async () => {
                      await releaseNumber.mutateAsync(num.id);
                    }
                  : undefined
              }
            />
          ))}
        </div>
      )}

      {/* Connect Own Phone Number (Inbound SIP) */}
      <AddOwnNumberDialog
        open={ownDialogOpen}
        onOpenChange={setOwnDialogOpen}
        agents={agents}
      />

      {/* Buy Number Dialog — only when the carrier purchase API is enabled */}
      {canBuy && (
        <BuyNumberDialog
          open={buyDialogOpen}
          onOpenChange={setBuyDialogOpen}
          agents={agents}
          onNumberPurchased={async (payload) => {
            return await buyNumber.mutateAsync(payload);
          }}
        />
      )}
    </div>
  );
}

export default NumbersView;
