"use client";

import * as React from "react";
import type { TFunction } from "i18next";
import { ExternalLink, X } from "lucide-react";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@ahmedashrafgaber2018/ui";
import type { ShopCardDetail } from "@/types/shopAdvisor";
import { isSafeWebUrl } from "./types";

export interface HostedProductModalProps {
  t: TFunction;
  dir: "rtl" | "ltr";
  openCard: ShopCardDetail | null;
  callCurrency: string;
  onClose: () => void;
}

export function HostedProductModal({
  t,
  dir,
  openCard,
  callCurrency,
  onClose,
}: HostedProductModalProps) {
  return (
    <Dialog open={!!openCard} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md p-5" dir={dir}>
        {openCard && (
          <div className="space-y-4">
            <DialogHeader className="text-start">
              <div className="flex items-start justify-between gap-2">
                <DialogTitle className="text-lg font-bold" dir="auto">
                  {openCard.title}
                </DialogTitle>
              </div>
              {openCard.category && (
                <Badge variant="secondary" className="w-fit text-xs">
                  {openCard.category}
                </Badge>
              )}
            </DialogHeader>

            {openCard.image_url && openCard.image_url.startsWith("https://") && (
              <div className="w-full aspect-video rounded-lg overflow-hidden bg-muted">
                <img
                  src={openCard.image_url}
                  alt={openCard.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {openCard.description && (
              <p className="text-sm text-muted-foreground leading-relaxed" dir="auto">
                {openCard.description}
              </p>
            )}

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("voice.shopPublic.options", "Options & Prices")}
              </h4>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pe-1">
                {openCard.options.map((opt) => (
                  <div
                    key={opt.id}
                    className="flex items-center justify-between py-1.5 px-3 rounded-md bg-muted/50 text-xs"
                  >
                    <span className="font-medium text-foreground" dir="auto">
                      {opt.name || openCard.title}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-primary" dir="ltr">
                      {opt.price} {callCurrency}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                <X className="w-4 h-4 me-1" />
                {t("voice.shopPublic.close", "Close")}
              </Button>
              {isSafeWebUrl(openCard.url) && (
                <Button
                  type="button"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => {
                    window.open(openCard.url, "_blank", "noopener,noreferrer");
                  }}
                >
                  <ExternalLink className="w-4 h-4" />
                  {t("voice.shopPublic.viewAtStore", "View at store")}
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
