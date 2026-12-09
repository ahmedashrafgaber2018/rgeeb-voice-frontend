"use client";

import { Badge, Button, Card, CardContent, Input, Label, PageHeader, Skeleton, toast, useCan } from "@ahmedashrafgaber2018/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import { adminVoiceService } from "@/services/adminVoiceService";

export default function AdminZohoPage() {
  const qc = useQueryClient();
  const canUpdate = useCan("admin.voice.update");
  const { data, isLoading } = useQuery({ queryKey: ["admin", "voice", "zoho"], queryFn: () => adminVoiceService.getZohoApp() });

  const [clientId, setClientId] = React.useState("");
  const [clientSecret, setClientSecret] = React.useState("");
  const [redirectUri, setRedirectUri] = React.useState("");
  const [frontendRedirect, setFrontendRedirect] = React.useState("");
  const [scopes, setScopes] = React.useState("");

  React.useEffect(() => {
    if (data) {
      setClientId(data.client_id ?? "");
      setRedirectUri(data.redirect_uri ?? "");
      setFrontendRedirect(data.frontend_redirect ?? "");
      setScopes(data.scopes ?? "");
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      adminVoiceService.updateZohoApp({
        client_id: clientId.trim(),
        client_secret: clientSecret.trim() || undefined,
        redirect_uri: redirectUri.trim(),
        frontend_redirect: frontendRedirect.trim(),
        scopes: scopes.trim(),
      }),
    onSuccess: () => {
      toast.success("Zoho app settings saved");
      setClientSecret("");
      void qc.invalidateQueries({ queryKey: ["admin", "voice", "zoho"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Zoho App Configuration"
        description="Shared Zoho OAuth application used by all Voice customers"
        actions={
          <Badge variant={data?.configured ? "secondary" : "outline"}>
            {data?.configured ? "Configured" : "Not configured"}
          </Badge>
        }
      />

      <Card className="max-w-2xl">
        {isLoading ? (
          <CardContent className="grid gap-4 p-6">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="grid gap-1.5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-10 w-full rounded-md" />
              </div>
            ))}
            <Skeleton className="h-9 w-24 rounded-md" />
          </CardContent>
        ) : (
        <CardContent className="grid gap-4 p-6">
          <div className="grid gap-1.5">
            <Label htmlFor="z-cid" required>Client ID</Label>
            <Input id="z-cid" value={clientId} onChange={(e) => setClientId(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="z-csec">
              Client Secret {data?.secret_set ? "(saved — leave blank to keep)" : ""}
            </Label>
            <Input
              id="z-csec"
              type="password"
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
              placeholder={data?.secret_set ? "••••••••••••" : ""}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="z-redir" required>Redirect URI</Label>
            <Input
              id="z-redir"
              value={redirectUri}
              onChange={(e) => setRedirectUri(e.target.value)}
              placeholder="https://voice-api.rgeeb.com/api/customer/voice/zoho/callback"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="z-fredir" required>Frontend Redirect</Label>
            <Input
              id="z-fredir"
              value={frontendRedirect}
              onChange={(e) => setFrontendRedirect(e.target.value)}
              placeholder="https://voice.rgeeb.com/dashboard/connectors"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="z-scopes" required>Scopes (comma-separated)</Label>
            <Input id="z-scopes" value={scopes} onChange={(e) => setScopes(e.target.value)} />
          </div>
          {canUpdate && (
            <div className="pt-2">
              <Button disabled={saveMutation.isPending} onClick={() => saveMutation.mutate()}>
                Save Zoho App
              </Button>
            </div>
          )}
        </CardContent>
        )}
      </Card>
    </div>
  );
}
