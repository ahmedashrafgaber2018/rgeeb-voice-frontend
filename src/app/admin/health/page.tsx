"use client";

import { Badge, Button, Card, CardContent, CardHeader, CardTitle, PageHeader, StatCard } from "@ahmedashrafgaber2018/ui";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { adminVoiceService } from "@/services/adminVoiceService";

export default function AdminHealthPage() {
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["admin", "voice", "health"],
    queryFn: () => adminVoiceService.getHealth(),
    refetchInterval: 30_000,
  });

  const outboxBad = Boolean(data?.outbox.delayed || (data?.outbox.failed ?? 0) > 0);
  const schedulerBad = (data?.scheduler.stale.length ?? 0) > 0;
  const runtimeBad = data?.runtime.error != null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Health"
        description="Outbox delivery queue, scheduler jobs, and voice runtime status"
        actions={
          <Button variant="outline" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={isFetching ? "animate-spin" : ""} /> Refresh
          </Button>
        }
      />

      {isLoading || !data ? (
        <p className="text-muted-foreground text-sm">Loading health…</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Outbox"
              value={outboxBad ? "Delayed" : "Healthy"}
              hint={`${data.outbox.pending} pending · ${data.outbox.failed} failed`}
              trend={outboxBad ? "down" : "up"}
            />
            <StatCard
              label="Scheduler"
              value={schedulerBad ? `${data.scheduler.stale.length} stale` : "Healthy"}
              hint={schedulerBad ? data.scheduler.stale.join(", ") : "All jobs on time"}
              trend={schedulerBad ? "down" : "up"}
            />
            <StatCard
              label="Voice Runtime"
              value={runtimeBad ? data.runtime.error : "Healthy"}
              trend={runtimeBad ? "down" : "up"}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Scheduler Last Run (UTC)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {Object.entries(data.scheduler.last_run).map(([cmd, ts]) => (
                <div key={cmd} className="flex items-center justify-between rounded-lg border p-2.5">
                  <code>{cmd}</code>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground text-xs">{ts ?? "Never (30d)"}</span>
                    {data.scheduler.stale.includes(cmd) && <Badge variant="destructive">Stale</Badge>}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
