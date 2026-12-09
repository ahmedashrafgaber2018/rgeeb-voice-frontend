"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Plug, Check, ArrowRight, Settings } from "lucide-react";
import { Card } from "@ahmedashrafgaber2018/ui";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import Link from "next/link";
import type { VoiceConnector } from "@/types/voice";
import { describeConnectorReason } from "@/lib/voice/connectorReasons";

export interface ConnectorCardProps {
  connector: VoiceConnector;
  isInstalled: boolean;
  onInstall: () => void;
  onConfigure: () => void;
  canManage?: boolean;
}

export function ConnectorCard({
  connector,
  isInstalled,
  onInstall,
  onConfigure,
  canManage = false,
}: ConnectorCardProps) {
  const { t } = useTranslation();
  const reason = describeConnectorReason(connector.unavailable_reason);

  const categoryLabels: Record<VoiceConnector["category"], string> = {
    pos: t("voice.connectors.categories.pos", "Point of Sale (POS)"),
    calendar: t("voice.connectors.categories.calendar", "Calendar & Scheduling"),
    messaging: t("voice.connectors.categories.messaging", "Messaging & SMS"),
    crm: t("voice.connectors.categories.crm", "CRM & Leads"),
    commerce: t("voice.connectors.categories.commerce", "E-Commerce"),
  };

  return (
    <Card className="p-5 border-border/60 hover:border-border transition-all flex flex-col justify-between space-y-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
              {connector.logo_url ? (
                <img
                  src={connector.logo_url}
                  alt={connector.name}
                  className="w-7 h-7 object-contain"
                />
              ) : (
                <Plug className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="font-semibold text-sm text-foreground">{connector.name}</h3>
              <Badge variant="secondary" className="text-[10px] font-medium mt-0.5">
                {categoryLabels[connector.category] || connector.category}
              </Badge>
            </div>
          </div>

          {isInstalled && (
            <Badge
              variant="outline"
              className="text-[10px] font-semibold border-status-success/30 text-status-success bg-status-success/10"
            >
              <Check className="w-3 h-3 me-1" />
              {t("voice.connectors.installed", "Installed")}
            </Badge>
          )}
        </div>

        <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
          {connector.description}
        </p>

        {connector.available === false && (
          <p
            className="text-[11px] text-status-warning bg-status-warning/10 px-2.5 py-1 rounded-md border border-status-warning/20 flex flex-wrap items-center gap-x-2 gap-y-0.5"
            title={
              reason.kind === "unknown" ? (connector.unavailable_reason ?? undefined) : undefined
            }
          >
            <span>{t(reason.messageKey, reason.messageFallback)}</span>
            {reason.actionHref && reason.actionKey && (
              <Link
                href={reason.actionHref}
                className="font-semibold underline underline-offset-2 hover:opacity-80"
              >
                {t(reason.actionKey, reason.actionFallback ?? "")}
              </Link>
            )}
          </p>
        )}
      </div>

      <div className="pt-3 border-t border-border/40 flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground">
          {connector.fields.length} {t("voice.connectors.configFields", "configurable fields")}
        </span>

        {isInstalled ? (
          <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5" onClick={onConfigure}>
            <Settings className="w-3.5 h-3.5" />
            <span>{t("voice.connectors.configure", "Configure")}</span>
          </Button>
        ) : connector.available === false ? (
          <Button size="sm" variant="outline" className="h-8 text-xs gap-1.5 opacity-60" disabled>
            <span>{t("voice.connectors.unavailable", "Unavailable")}</span>
          </Button>
        ) : (
          <Button
            size="sm"
            className="h-8 text-xs gap-1.5"
            disabled={!canManage}
            onClick={onInstall}
          >
            <span>{t("voice.connectors.install", "Install Connector")}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </Button>
        )}
      </div>
    </Card>
  );
}
