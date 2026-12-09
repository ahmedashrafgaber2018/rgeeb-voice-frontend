"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { ExternalLink, Loader2, Link2, Unlink } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  toast,
} from "@ahmedashrafgaber2018/ui";
import { queryKeys } from "@/lib/queryKeys";
import {
  connectZoho,
  disconnectZoho,
  fetchZohoStatus,
  type ZohoDataCenter,
} from "@/services/voiceExtrasService";
import { ApiError } from "@/lib/api";
import { useVoicePermission } from "@/hooks/useVoicePermission";

const DATA_CENTERS: Array<{ value: ZohoDataCenter; label: string }> = [
  { value: "sa", label: "Saudi Arabia (zoho.sa)" },
  { value: "com", label: "US / Global (zoho.com)" },
  { value: "eu", label: "Europe (zoho.eu)" },
  { value: "in", label: "India (zoho.in)" },
  { value: "au", label: "Australia (zoho.com.au)" },
  { value: "jp", label: "Japan (zoho.jp)" },
];

export function ZohoIntegrationCard() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  const { manage } = useVoicePermission();
  const [dc, setDc] = React.useState<ZohoDataCenter>("sa");

  const statusQuery = useQuery({
    queryKey: queryKeys.voice.zoho(),
    queryFn: fetchZohoStatus,
    retry: false,
  });

  React.useEffect(() => {
    const zohoResult = searchParams.get("zoho");
    if (zohoResult === "connected") {
      toast.success(t("voice.zoho.connectedToast", "Zoho account connected successfully"));
      qc.invalidateQueries({ queryKey: queryKeys.voice.zoho() });
    } else if (zohoResult === "failed") {
      toast.error(t("voice.zoho.failedToast", "Zoho connection failed. Please try again."));
    }
  }, [searchParams, qc, t]);

  const connectMutation = useMutation({
    mutationFn: () => connectZoho(dc),
    onSuccess: (res) => {
      if (res?.authorization_url) {
        window.location.assign(res.authorization_url);
      }
    },
    onError: (err) => {
      const msg =
        err instanceof ApiError
          ? err.status === 503
            ? t("voice.zoho.notConfigured", "Zoho signup is not configured yet by Rgeeb operations.")
            : err.message
          : t("common.somethingWentWrong", "Failed to start Zoho OAuth");
      toast.error(msg);
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: disconnectZoho,
    onSuccess: () => {
      toast.success(t("voice.zoho.disconnected", "Zoho account disconnected"));
      qc.invalidateQueries({ queryKey: queryKeys.voice.zoho() });
    },
    onError: (err) => {
      const msg = err instanceof ApiError ? err.message : t("common.somethingWentWrong", "Request failed");
      toast.error(msg);
    },
  });

  const connected = Boolean(statusQuery.data?.connected);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Link2 className="h-4 w-4 text-primary" />
              {t("voice.zoho.title", "Zoho CRM & Desk (OAuth)")}
            </CardTitle>
            <CardDescription className="text-xs mt-1">
              {t(
                "voice.zoho.desc",
                "Connect your Zoho workspace once so Voice agents can look up contacts and log support tickets.",
              )}
            </CardDescription>
          </div>
          <Badge variant={connected ? "default" : "secondary"}>
            {connected ? t("common.connected", "Connected") : t("common.notConnected", "Not connected")}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        {connected ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-muted-foreground space-y-0.5">
              {statusQuery.data?.data_center ? (
                <p className="font-medium text-foreground">
                  Data center: {statusQuery.data.data_center.toUpperCase()}
                </p>
              ) : null}
              <p>Zoho Desk: {statusQuery.data?.desk_ready ? "Ready" : "Not ready"}</p>
            </div>
            {manage ? (
              <Button
                variant="outline"
                size="sm"
                className="text-destructive hover:text-destructive"
                disabled={disconnectMutation.isPending}
                onClick={() => disconnectMutation.mutate()}
              >
                {disconnectMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 me-1.5 animate-spin" />
                ) : (
                  <Unlink className="h-3.5 w-3.5 me-1.5" />
                )}
                {t("voice.zoho.disconnect", "Disconnect Zoho")}
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1 min-w-[220px]">
              <Label className="text-xs">{t("voice.zoho.dataCenter", "Zoho Data Center")}</Label>
              <Select value={dc} onValueChange={(v) => setDc(v as ZohoDataCenter)}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DATA_CENTERS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {manage ? (
              <Button
                size="sm"
                className="h-9"
                disabled={connectMutation.isPending}
                onClick={() => connectMutation.mutate()}
              >
                {connectMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 me-1.5 animate-spin" />
                ) : (
                  <ExternalLink className="h-3.5 w-3.5 me-1.5" />
                )}
                {t("voice.zoho.connect", "Connect Zoho")}
              </Button>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
