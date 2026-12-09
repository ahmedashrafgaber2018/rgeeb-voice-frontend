"use client";

import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  Input,
  Label,
  PageHeader,
  SearchInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  toast,
  useCan,
  useDebounce,
} from "@ahmedashrafgaber2018/ui";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { adminVoiceService, type VoicePlanKey } from "@/services/adminVoiceService";

export default function AdminTenantsPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const qc = useQueryClient();
  const canUpdate = useCan("admin.voice.update");

  const [keyword, setKeyword] = React.useState("");
  const debouncedKeyword = useDebounce(keyword, 300);
  const [status, setStatus] = React.useState<string>("all");
  const [plan, setPlan] = React.useState<string>("all");
  const [page, setPage] = React.useState(1);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [crmClientId, setCrmClientId] = React.useState("");
  const [nameAr, setNameAr] = React.useState("");
  const [nameEn, setNameEn] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [newPlan, setNewPlan] = React.useState<VoicePlanKey>("growth");
  const [paidThrough, setPaidThrough] = React.useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "voice", "tenants", status, plan, debouncedKeyword, page],
    queryFn: () =>
      adminVoiceService.listTenants({
        status: status === "all" ? undefined : status,
        plan: plan === "all" ? undefined : plan,
        keyword: debouncedKeyword || undefined,
        page,
        per_page: 15,
      }),
    placeholderData: keepPreviousData,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminVoiceService.createCustomer({
        crm_client_id: Number(crmClientId),
        name_ar: nameAr.trim() || undefined,
        name_en: nameEn.trim() || undefined,
        email: email.trim(),
        password,
        plan: newPlan,
        paid_through: paidThrough,
      }),
    onSuccess: (created) => {
      toast.success(t("admin.customerCreated", "Customer created"));
      setCreateOpen(false);
      void qc.invalidateQueries({ queryKey: ["admin", "voice", "tenants"] });
      router.push(`/admin/tenants/${created.tenant_id}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const rows = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t("admin.customers", "Customers")}
        description={t("admin.customersSubtitle", "Voice Agent subscriptions and account management")}
        actions={
          canUpdate ? (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus /> {t("admin.newCustomer", "New customer")}
            </Button>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 p-4">
          <SearchInput
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            onClear={() => setKeyword("")}
            placeholder={t("admin.searchCustomers", "Search by name or email…")}
            className="w-64"
          />
          <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("admin.allStatuses", "All statuses")}</SelectItem>
              <SelectItem value="active">active</SelectItem>
              <SelectItem value="past_due">past_due</SelectItem>
              <SelectItem value="suspended">suspended</SelectItem>
            </SelectContent>
          </Select>
          <Select value={plan} onValueChange={(v) => { setPlan(v); setPage(1); }}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Plan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("admin.allPlans", "All plans")}</SelectItem>
              <SelectItem value="starter">starter</SelectItem>
              <SelectItem value="growth">growth</SelectItem>
              <SelectItem value="scale">scale</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {!isLoading && rows.length === 0 ? (
            <EmptyState title={t("admin.noCustomers", "No customers found")} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("admin.colName", "Customer")}</TableHead>
                  <TableHead>{t("admin.colPlan", "Plan")}</TableHead>
                  <TableHead>{t("admin.colStatus", "Status")}</TableHead>
                  <TableHead>{t("admin.colPaidThrough", "Paid through")}</TableHead>
                  <TableHead>{t("admin.colMinutes", "Minutes")}</TableHead>
                  <TableHead>{t("admin.colAgentsKeys", "Agents / Keys")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell><Skeleton className="h-4 w-36" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                        <TableCell><Skeleton className="h-5 w-16 rounded-full" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                        <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                      </TableRow>
                    ))
                  : rows.map((row) => (
                  <TableRow key={row.tenant_id}>
                    <TableCell className="font-medium">
                      <Link href={`/admin/tenants/${row.tenant_id}`} className="text-primary hover:underline">
                        {row.client_name}
                      </Link>
                    </TableCell>
                    <TableCell className="capitalize">{row.plan}</TableCell>
                    <TableCell>
                      <Badge variant={row.status === "active" ? "secondary" : "destructive"}>
                        {row.status}
                        {row.suspension_source ? ` (${row.suspension_source})` : ""}
                      </Badge>
                    </TableCell>
                    <TableCell>{row.paid_through ?? "—"}</TableCell>
                    <TableCell className="tabular-nums">
                      {row.minutes_used} / {row.minutes_included}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {row.agents_count} / {row.keys_count}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {pagination && pagination.total_pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {pagination.current_page} / {pagination.total_pages} ({pagination.total})
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pagination.total_pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("admin.newCustomer", "New customer")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="crm-id" required>CRM Client ID</Label>
              <Input id="crm-id" type="number" value={crmClientId} onChange={(e) => setCrmClientId(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="name-ar">Name (AR)</Label>
                <Input id="name-ar" value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="name-en">Name (EN)</Label>
                <Input id="name-en" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cust-email" required>Email</Label>
              <Input id="cust-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="cust-pass" required>Temporary Password (8–72 chars)</Label>
              <Input id="cust-pass" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label required>Plan</Label>
                <Select value={newPlan} onValueChange={(v) => setNewPlan(v as VoicePlanKey)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="starter">Starter</SelectItem>
                    <SelectItem value="growth">Growth</SelectItem>
                    <SelectItem value="scale">Scale</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="paid-through" required>Paid through</Label>
                <Input id="paid-through" type="date" value={paidThrough} onChange={(e) => setPaidThrough(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button
              disabled={createMutation.isPending || !crmClientId || !email || password.length < 8}
              onClick={() => createMutation.mutate()}
            >
              {t("admin.createCustomer", "Create customer")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
