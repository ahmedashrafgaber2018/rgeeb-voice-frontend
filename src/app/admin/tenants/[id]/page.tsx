"use client";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  PageHeader,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  StatCard,
  Textarea,
  toast,
  useCan,
} from "@ahmedashrafgaber2018/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, KeyRound, RefreshCw, ShieldAlert, XCircle } from "lucide-react";
import { useParams } from "next/navigation";
import * as React from "react";
import { adminVoiceService, type VoicePlanKey } from "@/services/adminVoiceService";

export default function AdminTenantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const canUpdate = useCan("admin.voice.update");

  const [domainInput, setDomainInput] = React.useState("");
  const [checkedDomain, setCheckedDomain] = React.useState<string | undefined>(undefined);

  const [planOpen, setPlanOpen] = React.useState(false);
  const [plan, setPlan] = React.useState<VoicePlanKey>("growth");
  const [paidThrough, setPaidThrough] = React.useState("");

  const [statusOpen, setStatusOpen] = React.useState(false);
  const [reason, setReason] = React.useState("");

  const [passOpen, setPassOpen] = React.useState(false);
  const [newPassword, setNewPassword] = React.useState("");

  const { data: tenant, isLoading } = useQuery({
    queryKey: ["admin", "voice", "tenant", id, checkedDomain],
    queryFn: () => adminVoiceService.getTenant(id, checkedDomain),
    enabled: Boolean(id),
  });

  React.useEffect(() => {
    if (tenant) {
      setPlan(tenant.plan);
      setPaidThrough(tenant.paid_through ?? new Date().toISOString().slice(0, 10));
    }
  }, [tenant]);

  const planMutation = useMutation({
    mutationFn: () => adminVoiceService.updateTenantPlan(id, plan, paidThrough),
    onSuccess: () => {
      toast.success("Plan updated");
      setPlanOpen(false);
      void qc.invalidateQueries({ queryKey: ["admin", "voice", "tenant", id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const nextStatus: "active" | "suspended" = tenant?.status === "suspended" ? "active" : "suspended";
  const statusMutation = useMutation({
    mutationFn: () => adminVoiceService.updateTenantStatus(id, nextStatus, reason.trim()),
    onSuccess: () => {
      toast.success(`Tenant ${nextStatus}`);
      setStatusOpen(false);
      setReason("");
      void qc.invalidateQueries({ queryKey: ["admin", "voice", "tenant", id] });
      // last_push starts as pending right after the response; re-check shortly after.
      setTimeout(() => void qc.invalidateQueries({ queryKey: ["admin", "voice", "tenant", id] }), 2500);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const passwordMutation = useMutation({
    mutationFn: () => adminVoiceService.resetCustomerPassword(tenant!.client_id, newPassword),
    onSuccess: () => {
      toast.success("Password reset — customer signed out everywhere");
      setPassOpen(false);
      setNewPassword("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading || !tenant) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-4 w-72" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-32 rounded-lg" />
            <Skeleton className="h-9 w-36 rounded-lg" />
            <Skeleton className="h-9 w-24 rounded-lg" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="space-y-2.5 p-5">
                <Skeleton className="h-3.5 w-20" />
                <Skeleton className="h-7 w-24" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-36" />
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-10 w-full rounded-lg" />
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  const checks = [
    ["Tenant active", tenant.support_checks.tenant_active],
    ["Active publishable key", tenant.support_checks.has_active_key],
    ["Active agent", tenant.support_checks.has_active_agent],
    ["Ready document", tenant.support_checks.has_ready_document],
    ["Minutes remaining", tenant.support_checks.minutes_remaining],
    ["Last push delivered", tenant.support_checks.last_push_delivered],
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader
        title={tenant.client_name}
        description={`Tenant ${tenant.tenant_id} · Client #${tenant.client_id}`}
        actions={
          canUpdate ? (
            <>
              <Button variant="outline" onClick={() => setPassOpen(true)}>
                <KeyRound /> Reset password
              </Button>
              <Button variant="outline" onClick={() => setPlanOpen(true)}>
                <RefreshCw /> Renew / Change plan
              </Button>
              <Button
                variant={tenant.status === "suspended" ? "default" : "destructive"}
                onClick={() => setStatusOpen(true)}
              >
                <ShieldAlert /> {tenant.status === "suspended" ? "Reactivate" : "Suspend"}
              </Button>
            </>
          ) : undefined
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Plan" value={tenant.plan} hint={`Paid through ${tenant.paid_through ?? "—"}`} />
        <StatCard
          label="Status"
          value={tenant.status}
          hint={tenant.suspension_source ? `Source: ${tenant.suspension_source}` : undefined}
        />
        <StatCard label="Minutes" value={`${tenant.minutes_used} / ${tenant.minutes_included}`} hint={`${tenant.minutes_left} left`} />
        <StatCard
          label="Documents"
          value={String(tenant.documents.ready)}
          hint={`${tenant.documents.processing} processing · ${tenant.documents.failed} failed`}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Support Checks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {checks.map(([label, ok]) => (
              <div key={label} className="flex items-center gap-2 rounded-lg border p-3 text-sm">
                {ok ? (
                  <CheckCircle2 className="text-status-success size-4 shrink-0" />
                ) : (
                  <XCircle className="text-status-danger size-4 shrink-0" />
                )}
                <span>{label}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-end gap-2 border-t pt-4">
            <div className="grid gap-1.5">
              <Label htmlFor="check-domain">Check a website domain</Label>
              <Input
                id="check-domain"
                placeholder="shop.example.com"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                className="w-64"
              />
            </div>
            <Button variant="outline" onClick={() => setCheckedDomain(domainInput.trim() || undefined)}>
              Check
            </Button>
            {tenant.support_checks.allowed_domain_matches !== null && (
              <Badge variant={tenant.support_checks.allowed_domain_matches ? "secondary" : "destructive"}>
                {tenant.support_checks.allowed_domain_matches ? "Allowed" : "Blocked"}
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Keys ({tenant.keys.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {tenant.keys.map((k) => (
              <div key={k.id} className="flex items-center justify-between rounded-lg border p-2.5">
                <code className="text-xs">{k.prefix}…</code>
                <span className="text-muted-foreground text-xs">
                  {k.allowed_domains.length ? k.allowed_domains.join(", ") : "Any domain"}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Agents ({tenant.agents.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {tenant.agents.map((a) => (
              <div key={a.agent_id} className="flex items-center justify-between rounded-lg border p-2.5">
                <span className="font-medium">{a.name}</span>
                <div className="flex gap-1.5">
                  {a.is_default && <Badge variant="outline">Default</Badge>}
                  <Badge variant={a.is_active ? "secondary" : "destructive"}>{a.is_active ? "Active" : "Off"}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Plan dialog */}
      <Dialog open={planOpen} onOpenChange={setPlanOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Renew / Change Plan</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>Plan</Label>
              <Select value={plan} onValueChange={(v) => setPlan(v as VoicePlanKey)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="starter">Starter</SelectItem>
                  <SelectItem value="growth">Growth</SelectItem>
                  <SelectItem value="scale">Scale</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="edit-paid">Paid through</Label>
              <Input id="edit-paid" type="date" value={paidThrough} onChange={(e) => setPaidThrough(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPlanOpen(false)}>Cancel</Button>
            <Button disabled={planMutation.isPending} onClick={() => planMutation.mutate()}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status dialog */}
      <Dialog open={statusOpen} onOpenChange={setStatusOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{nextStatus === "suspended" ? "Suspend tenant" : "Reactivate tenant"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor="status-reason" required>Reason (max 500 chars)</Label>
            <Textarea id="status-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusOpen(false)}>Cancel</Button>
            <Button
              variant={nextStatus === "suspended" ? "destructive" : "default"}
              disabled={statusMutation.isPending || !reason.trim()}
              onClick={() => statusMutation.mutate()}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset password dialog */}
      <Dialog open={passOpen} onOpenChange={setPassOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Reset Customer Password</DialogTitle></DialogHeader>
          <div className="grid gap-1.5">
            <Label htmlFor="new-pass" required>New password (8–72 chars)</Label>
            <Input id="new-pass" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPassOpen(false)}>Cancel</Button>
            <Button disabled={passwordMutation.isPending || newPassword.length < 8} onClick={() => passwordMutation.mutate()}>
              Reset & sign out everywhere
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
