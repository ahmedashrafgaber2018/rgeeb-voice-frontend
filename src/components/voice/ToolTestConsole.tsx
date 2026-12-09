"use client";

import * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Play, Loader2, Clock, CheckCircle2, AlertCircle, Terminal } from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Label } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { Switch } from "@ahmedashrafgaber2018/ui";
import { toast } from "sonner";
import type { VoiceTool, VoiceToolTestInput, VoiceToolTestResult } from "@/types/voice";
import { cn } from "@ahmedashrafgaber2018/ui";

export interface ToolTestConsoleProps {
  tool: VoiceTool;
  onRun: (args: VoiceToolTestInput) => Promise<VoiceToolTestResult>;
  disabled?: boolean;
  className?: string;
}

export function ToolTestConsole({
  tool,
  onRun,
  disabled = false,
  className,
}: ToolTestConsoleProps) {
  const { t } = useTranslation();
  const [sampleArgs, setSampleArgs] = useState<Record<string, any>>(() => {
    const initial: Record<string, any> = {};
    for (const p of tool.params) {
      if (p.type === "number") initial[p.name] = 0;
      else if (p.type === "boolean") initial[p.name] = true;
      else initial[p.name] = "";
    }
    return initial;
  });

  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<VoiceToolTestResult | null>(null);

  const handleArgChange = (name: string, value: unknown) => {
    setSampleArgs((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleRun = async () => {
    setIsRunning(true);
    try {
      const res = await onRun({ sample_args: sampleArgs });
      setResult(res);
      if (res.status >= 200 && res.status < 300) {
        toast.success(
          t("voice.tools.testSuccess", "Test call succeeded with {{status}}", {
            status: res.status,
          }),
        );
      } else {
        toast.error(
          t("voice.tools.testFailedStatus", "Test call returned status {{status}}", {
            status: res.status,
          }),
        );
      }
    } catch (err: unknown) {
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? (err as { status: number }).status
          : undefined;
      const msg = err instanceof Error ? err.message : undefined;
      if (status === 429) {
        toast.error(t("voice.tools.rateLimited", "Too many tests. Try again in a minute."));
      } else {
        toast.error(msg || t("voice.tools.testFailed", "Tool test failed"));
      }
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className={cn("p-5 sm:p-6 space-y-5", className)}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-foreground">
              {t("voice.tools.testConsole", "Test Tool Console")}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {t("voice.tools.testHint", "Execute a live HTTP call using sample argument values.")}
            </p>
          </div>
        </div>

        <Button
          type="button"
          size="sm"
          onClick={handleRun}
          disabled={disabled || isRunning}
          className="gap-2 shrink-0 me-8"
        >
          {isRunning ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Play className="w-4 h-4 fill-primary-foreground" />
          )}
          <span>{t("voice.tools.run", "Run Test")}</span>
        </Button>
      </div>

      {/* Inputs generated from tool.params */}
      <div className="space-y-3">
        <Label className="text-xs font-semibold text-foreground">
          {t("voice.tools.sampleArgs", "Sample Arguments:")}
        </Label>

        {tool.params.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">
            {t("voice.tools.noParamsTest", "This tool requires no input arguments.")}
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {tool.params.map((param) => (
              <div key={param.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-medium text-foreground">{param.name}</span>
                  <span className="text-[10px] text-muted-foreground">({param.type})</span>
                </div>

                {param.type === "boolean" ? (
                  <div className="flex items-center gap-2 h-9">
                    <Switch
                      checked={!!sampleArgs[param.name]}
                      onCheckedChange={(c) => handleArgChange(param.name, c)}
                      disabled={disabled || isRunning}
                    />
                    <span className="text-xs font-mono">
                      {sampleArgs[param.name] ? "true" : "false"}
                    </span>
                  </div>
                ) : (
                  <Input
                    type={param.type === "number" ? "number" : "text"}
                    value={sampleArgs[param.name] ?? ""}
                    onChange={(e) =>
                      handleArgChange(
                        param.name,
                        param.type === "number" ? parseFloat(e.target.value) || 0 : e.target.value,
                      )
                    }
                    placeholder={t("voice.tools.enterParam", "Enter {{name}}...", {
                      name: param.name,
                    })}
                    disabled={disabled || isRunning}
                    dir="ltr"
                    className="font-mono text-xs"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Output results */}
      {result && (
        <div className="pt-3 border-t border-border space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className={cn(
                  "font-mono text-xs px-2 py-0.5",
                  result.status >= 200 && result.status < 300
                    ? "bg-status-success/10 text-status-success border-status-success/20"
                    : "bg-destructive/10 text-destructive border-destructive/20",
                )}
              >
                HTTP {result.status}
              </Badge>

              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="w-3.5 h-3.5" />
                <span>{result.latency_ms} ms</span>
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-3 overflow-hidden">
            <Label className="text-[11px] font-semibold text-muted-foreground block mb-1">
              {t("voice.tools.bodyPreview", "Response Preview:")}
            </Label>
            <pre className="font-mono text-xs text-foreground overflow-x-auto whitespace-pre-wrap max-h-56 leading-relaxed select-all">
              {result.body_preview}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
