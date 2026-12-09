"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  KeyRound,
  Globe,
  Trash2,
  Clock,
  ShieldAlert,
  Edit2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@ahmedashrafgaber2018/ui";
import { DomainsEditor } from "@/components/voice/DomainsEditor";
import { formatDateTime } from "@/lib/voice/format";
import { isAr } from "@/lib/i18n";
import type { VoiceApiKey } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface KeysTableProps {
  keys: VoiceApiKey[];
  canManage: boolean;
  onEditDomains: (keyId: string, domains: string[]) => Promise<void>;
  onRevoke: (keyId: string) => Promise<void>;
  isLoading?: boolean;
  className?: string;
}

export function KeysTable({
  keys,
  canManage,
  onEditDomains,
  onRevoke,
  isLoading = false,
  className,
}: KeysTableProps) {
  const { t, i18n } = useTranslation();
  const isArabic = isAr(i18n);

  const [editingKey, setEditingKey] = useState<VoiceApiKey | null>(null);
  const [editingDomains, setEditingDomains] = useState<string[]>([]);
  const [isUpdatingDomains, setIsUpdatingDomains] = useState(false);

  const [revokingKey, setRevokingKey] = useState<VoiceApiKey | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);

  // Check how many non-revoked keys exist
  const activeKeysCount = keys.filter((k) => !k.revoked_at).length;

  const handleStartEdit = (key: VoiceApiKey) => {
    setEditingKey(key);
    setEditingDomains([...key.allowed_domains]);
  };

  const handleSaveDomains = async () => {
    if (!editingKey) return;
    setIsUpdatingDomains(true);
    try {
      await onEditDomains(editingKey.id, editingDomains);
      setEditingKey(null);
    } finally {
      setIsUpdatingDomains(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokingKey) return;
    setIsRevoking(true);
    try {
      await onRevoke(revokingKey.id);
      setRevokingKey(null);
    } finally {
      setIsRevoking(false);
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Mobile Card View (< md) */}
      <div className="md:hidden space-y-3">
        {keys.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-6 text-center text-xs text-muted-foreground shadow-xs">
            {t("voice.install.noKeys", "No API keys created yet.")}
          </div>
        ) : (
          keys.map((k) => {
            const isRevoked = !!k.revoked_at;
            return (
              <div
                key={k.id}
                className={cn(
                  "rounded-xl border border-border bg-card p-4 space-y-3 shadow-xs transition-colors",
                  isRevoked ? "bg-muted/20 opacity-60" : "hover:border-primary/30",
                )}
              >
                {/* Header: Prefix & Status */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono text-sm font-semibold text-foreground">
                    <KeyRound className="w-4 h-4 text-primary shrink-0" />
                    <span>{k.prefix}••••••••</span>
                  </div>
                  {isRevoked ? (
                    <Badge variant="destructive" className="text-[10px] py-0 px-1.5 shrink-0">
                      {t("voice.install.revoked", "Revoked")}
                    </Badge>
                  ) : (
                    <Badge
                      variant="secondary"
                      className="text-[10px] py-0 px-1.5 bg-status-success/10 text-status-success border-status-success/20 shrink-0"
                    >
                      {t("common.active", "Active")}
                    </Badge>
                  )}
                </div>

                {/* Allowed Domains */}
                <div className="space-y-1">
                  <span className="text-[11px] text-muted-foreground font-medium">
                    {t("voice.install.domains", "Allowed Domains")}:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {k.allowed_domains.length > 0 ? (
                      k.allowed_domains.map((dom) => (
                        <Badge
                          key={dom}
                          variant="outline"
                          className="text-[10px] py-0 px-1.5 font-mono"
                        >
                          {dom}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-muted-foreground text-xs italic">
                        {t("voice.install.allDomains", "All domains (unrestricted)")}
                      </span>
                    )}
                  </div>
                </div>

                {/* Last Used & Actions */}
                <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
                  <div className="text-muted-foreground">
                    <span>{t("voice.install.lastUsed", "Last Used")}: </span>
                    <span className="font-medium text-foreground">
                      {k.last_used_at
                        ? formatDateTime(k.last_used_at, isArabic ? "ar-SA" : "en-US")
                        : t("common.never", "Never")}
                    </span>
                  </div>

                  {canManage && !isRevoked && (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleStartEdit(k)}
                        className="h-7 text-xs gap-1"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>{t("voice.install.editDomains", "Edit")}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setRevokingKey(k)}
                        className="h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{t("voice.install.revoke", "Revoke")}</span>
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop/Tablet Table View (>= md) */}
      <div className="hidden md:block rounded-xl border border-border bg-card overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-start">
            <thead className="bg-muted/40 border-b border-border text-muted-foreground font-semibold">
              <tr>
                <th className="py-3 px-4 text-start">
                  {t("voice.install.keyPrefix", "Key Prefix")}
                </th>
                <th className="py-3 px-4 text-start">
                  {t("voice.install.domains", "Allowed Domains")}
                </th>
                <th className="py-3 px-4 text-start">{t("voice.install.lastUsed", "Last Used")}</th>
                <th className="py-3 px-4 text-start">{t("common.status", "Status")}</th>
                {canManage && (
                  <th className="py-3 px-4 text-end">{t("common.actions", "Actions")}</th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {keys.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 5 : 4}
                    className="py-8 text-center text-xs text-muted-foreground"
                  >
                    {t("voice.install.noKeys", "No API keys created yet.")}
                  </td>
                </tr>
              ) : (
                keys.map((k) => {
                  const isRevoked = !!k.revoked_at;
                  return (
                    <tr
                      key={k.id}
                      className={cn(
                        "transition-colors",
                        isRevoked ? "bg-muted/20 opacity-60" : "hover:bg-muted/30",
                      )}
                    >
                      <td className="py-3.5 px-4 font-mono font-medium text-foreground">
                        <div className="flex items-center gap-2">
                          <KeyRound className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span>{k.prefix}••••••••</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {k.allowed_domains.length > 0 ? (
                            k.allowed_domains.map((dom) => (
                              <Badge
                                key={dom}
                                variant="outline"
                                className="text-[10px] py-0 px-1.5 font-mono"
                              >
                                {dom}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-muted-foreground text-xs italic">
                              {t("voice.install.allDomains", "All domains (unrestricted)")}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-muted-foreground text-xs">
                        {k.last_used_at
                          ? formatDateTime(k.last_used_at, isArabic ? "ar-SA" : "en-US")
                          : t("common.never", "Never")}
                      </td>

                      <td className="py-3.5 px-4">
                        {isRevoked ? (
                          <Badge variant="destructive" className="text-[10px] py-0 px-1.5">
                            {t("voice.install.revoked", "Revoked")}
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="text-[10px] py-0 px-1.5 bg-status-success/10 text-status-success border-status-success/20"
                          >
                            {t("common.active", "Active")}
                          </Badge>
                        )}
                      </td>

                      {canManage && (
                        <td className="py-3.5 px-4 text-end">
                          {!isRevoked && (
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleStartEdit(k)}
                                className="h-7 text-xs gap-1"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">
                                  {t("voice.install.editDomains", "Edit Domains")}
                                </span>
                              </Button>

                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setRevokingKey(k)}
                                className="h-7 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">
                                  {t("voice.install.revoke", "Revoke")}
                                </span>
                              </Button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Domains Dialog */}
      <Dialog open={!!editingKey} onOpenChange={(val) => !val && setEditingKey(null)}>
        <DialogContent className="max-w-md sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle>{t("voice.install.editDomainsTitle", "Edit Allowed Domains")}</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {t(
                "voice.install.editDomainsHint",
                "Key {{prefix}}: specify domains allowed to use this key.",
                { prefix: editingKey?.prefix },
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="py-2">
            <DomainsEditor value={editingDomains} onChange={setEditingDomains} />
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingKey(null)}
              disabled={isUpdatingDomains}
            >
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              type="button"
              onClick={handleSaveDomains}
              disabled={isUpdatingDomains}
              className="gap-2"
            >
              {isUpdatingDomains && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{t("common.save", "Save Changes")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Key Dialog */}
      <Dialog open={!!revokingKey} onOpenChange={(val) => !val && setRevokingKey(null)}>
        <DialogContent className="max-w-md sm:rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-2 text-destructive mb-1">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              <DialogTitle>{t("voice.install.revokeTitle", "Revoke API Key")}</DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              {activeKeysCount <= 1 ? (
                <span className="text-status-warning font-medium">
                  {t(
                    "voice.install.lastKeyBlocked",
                    "Create another key before revoking the last active one. Otherwise your website widget will stop working immediately.",
                  )}
                </span>
              ) : (
                t(
                  "voice.install.revokeConfirm",
                  "Are you sure you want to revoke key {{prefix}}? Any website using it will lose access immediately.",
                  { prefix: revokingKey?.prefix },
                )
              )}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRevokingKey(null)}
              disabled={isRevoking}
            >
              {t("common.cancel", "Cancel")}
            </Button>

            <Button
              type="button"
              variant="destructive"
              disabled={isRevoking || activeKeysCount <= 1}
              onClick={handleConfirmRevoke}
              className="gap-2"
            >
              {isRevoking && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{t("voice.install.revokeKeyCta", "Revoke key")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
