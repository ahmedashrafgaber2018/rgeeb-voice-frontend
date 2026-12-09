"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Info,
  Loader2,
  Upload,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ahmedashrafgaber2018/ui";
import { Button } from "@ahmedashrafgaber2018/ui";
import { cn } from "@ahmedashrafgaber2018/ui";
import {
  importSummaryFromError,
  SHOP_IMPORT_MAX_BYTES,
  shopErrorMessage,
} from "@/lib/voice/shopAdvisor";
import { downloadShopImportTemplate, mapShopImportSummary } from "@/services/shopAdvisorService";
import { useShopAdvisorMutations } from "@/services/voice/shopAdvisorQueries";
import type { ShopImportSummary } from "@/types/shopAdvisor";

export interface ShopImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function readAsArrayBuffer(file: File | Blob): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === "function") {
    return file.arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

/** Product import: supports both .xlsx and .csv (automatically converts CSV to Excel Products sheet). */
export function ShopImportDialog({ open, onOpenChange }: ShopImportDialogProps) {
  const { t } = useTranslation();
  const m = useShopAdvisorMutations();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [file, setFile] = React.useState<File | null>(null);
  const [summary, setSummary] = React.useState<ShopImportSummary | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [downloading, setDownloading] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      setFile(null);
      setSummary(null);
      setFileError(null);
    }
  }, [open]);

  const generic = t("errors.generic", "Something went wrong. Please try again.");

  const handleTemplate = async (format: "xlsx" | "csv" = "xlsx") => {
    setDownloading(true);
    try {
      const blob = await downloadShopImportTemplate();
      let downloadBlob = blob;
      let filename = "shop-advisor-products.xlsx";

      if (format === "csv") {
        const XLSX = await import("xlsx");
        const buf = await readAsArrayBuffer(blob);
        const wb = XLSX.read(buf, { type: "array" });
        const ws = wb.Sheets["Products"] || wb.Sheets[wb.SheetNames[0]];
        if (ws) {
          const csvText = XLSX.utils.sheet_to_csv(ws);
          downloadBlob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
          filename = "shop-advisor-products.csv";
        }
      }

      const href = URL.createObjectURL(downloadBlob);
      const a = document.createElement("a");
      a.href = href;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch (err) {
      toast.error(shopErrorMessage(err, generic));
    } finally {
      setDownloading(false);
    }
  };

  const pick = async (f: File | null | undefined) => {
    setSummary(null);
    setFileError(null);
    if (!f) return;
    if (!/\.(xlsx|csv)$/i.test(f.name) || f.size > SHOP_IMPORT_MAX_BYTES) {
      setFile(null);
      setFileError(
        t("voice.shop.import.fileRule", "Upload an .xlsx or .csv file of at most 2 MB."),
      );
      return;
    }

    let uploadFile = f;
    if (/\.csv$/i.test(f.name)) {
      try {
        const XLSX = await import("xlsx");
        const buf = await readAsArrayBuffer(f);
        const wb = XLSX.read(buf, { type: "array" });
        const sheetName = wb.SheetNames[0];
        if (!sheetName) throw new Error("Empty CSV");
        const ws = wb.Sheets[sheetName];
        const newWb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(newWb, ws, "Products");
        const out = XLSX.write(newWb, { type: "array", bookType: "xlsx" });
        uploadFile = new File([out], f.name.replace(/\.csv$/i, ".xlsx"), {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });
      } catch {
        setFile(null);
        setFileError(t("voice.shop.import.csvConvertFailed", "Could not process CSV file."));
        return;
      }
    }

    setFile(uploadFile);
    try {
      setSummary(await m.previewImport.mutateAsync(uploadFile));
    } catch (err) {
      setFileError(shopErrorMessage(err, generic));
    }
  };

  const handleConfirm = async () => {
    if (!file) return;
    try {
      const result = await m.confirmImport.mutateAsync(file);
      setSummary(result);
      toast.success(t("voice.shop.import.done", "Products imported — live on the next call."));
      onOpenChange(false);
    } catch (err) {
      const data = importSummaryFromError(err);
      if (data) setSummary(mapShopImportSummary({ data }));
      toast.error(shopErrorMessage(err, generic));
    }
  };

  const previewing = m.previewImport.isPending;
  const confirming = m.confirmImport.isPending;
  const hasErrors = (summary?.errors.length ?? 0) > 0;
  const changes = summary
    ? summary.new_products +
      summary.updated_products +
      summary.new_options +
      summary.updated_options
    : 0;

  const stats: Array<{ key: keyof ShopImportSummary; label: string; tone: string }> = [
    {
      key: "new_products",
      label: t("voice.shop.import.newProducts", "New products"),
      tone: "text-status-success",
    },
    {
      key: "updated_products",
      label: t("voice.shop.import.updatedProducts", "Updated products"),
      tone: "text-primary",
    },
    {
      key: "unchanged_products",
      label: t("voice.shop.import.unchangedProducts", "Unchanged products"),
      tone: "text-muted-foreground",
    },
    {
      key: "new_options",
      label: t("voice.shop.import.newOptions", "New options"),
      tone: "text-status-success",
    },
    {
      key: "updated_options",
      label: t("voice.shop.import.updatedOptions", "Updated options"),
      tone: "text-primary",
    },
    {
      key: "unchanged_options",
      label: t("voice.shop.import.unchangedOptions", "Unchanged options"),
      tone: "text-muted-foreground",
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-2xl max-h-[92vh] overflow-y-auto sm:rounded-2xl">
        <DialogHeader>
          <DialogTitle>{t("voice.shop.import.title", "Import products (Excel / CSV)")}</DialogTitle>
          <DialogDescription className="text-xs">
            {t(
              "voice.shop.import.subtitle",
              "One row is one option; rows with the same link are one product. Nothing is saved until you confirm.",
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 p-3">
          <div className="flex items-center gap-2.5 text-xs">
            <FileSpreadsheet className="w-5 h-5 text-status-success shrink-0" />
            <span>
              {t("voice.shop.import.templateHint", "Start from the template — columns:")}{" "}
              <span className="font-mono text-[11px]" dir="ltr">
                title, url, price, option, sku, image, description, category
              </span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleTemplate("xlsx")}
              disabled={downloading}
              className="gap-1.5 text-xs"
            >
              {downloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              {t("voice.shop.import.templateXlsx", "Template (.xlsx)")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleTemplate("csv")}
              disabled={downloading}
              className="gap-1.5 text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              {t("voice.shop.import.templateCsv", "Template (.csv)")}
            </Button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void pick(e.dataTransfer.files?.[0]);
          }}
          disabled={previewing || confirming}
          className={cn(
            "w-full rounded-xl border-2 border-dashed p-6 text-center transition-colors",
            dragOver
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/40 hover:bg-muted/30",
          )}
        >
          {previewing ? (
            <span className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              {t("voice.shop.import.checking", "Checking the file…")}
            </span>
          ) : (
            <span className="flex flex-col items-center gap-2">
              <Upload className="w-6 h-6 text-primary" />
              <span className="text-sm font-medium">
                {file
                  ? file.name
                  : t(
                      "voice.shop.import.drop",
                      "Drop an .xlsx or .csv file here or click to choose",
                    )}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {t("voice.shop.import.limits", ".xlsx or .csv · up to 2 MB · up to 1000 rows")}
              </span>
            </span>
          )}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="hidden"
          onChange={(e) => {
            void pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {fileError && (
          <p className="flex items-start gap-1.5 text-xs text-destructive" role="alert">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {fileError}
          </p>
        )}

        {/* Errors list */}
        {hasErrors && summary && (
          <div className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-xs">
            <p className="font-semibold text-destructive flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              {t(
                "voice.shop.import.errorsTitle",
                "{{count}} row(s) need fixing — nothing will be imported until the file is clean.",
                { count: summary.errors.length },
              )}
            </p>
            <ul className="max-h-48 overflow-y-auto space-y-1 divide-y divide-destructive/10 text-muted-foreground pe-1">
              {summary.errors.map((e, i) => (
                <li key={i} className="pt-1 first:pt-0 flex items-start gap-2">
                  <span className="font-mono text-destructive shrink-0">
                    {t("voice.shop.import.row", "Row {{row}}", { row: e.row })}:
                  </span>
                  <span>{e.message}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Success preview */}
        {summary && !hasErrors && (
          <div className="space-y-3 rounded-xl border border-border bg-card p-4 text-xs">
            <div className="flex items-center gap-2 text-status-success font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {changes > 0
                  ? t("voice.shop.import.ready", "File is valid. Confirm to apply the changes.")
                  : t("voice.shop.import.nothing", "File is valid, but nothing would change.")}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {stats.map(({ key, label, tone }) => {
                const count = summary[key] as number;
                return (
                  <div key={key} className="rounded-lg border border-border/60 bg-muted/20 p-2.5">
                    <span className="text-[11px] text-muted-foreground block">{label}</span>
                    <span className={cn("text-base font-bold font-mono", tone)}>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Guide / hints */}
        <div className="rounded-xl border border-border/60 bg-muted/10 p-3 text-[11px] text-muted-foreground space-y-1">
          <p className="font-semibold text-foreground flex items-center gap-1">
            <Info className="w-3.5 h-3.5 text-primary" />
            {t("voice.shop.import.rulesTitle", "How rows are matched")}
          </p>
          <ul className="list-disc list-inside space-y-0.5 ps-1">
            <li>
              {t(
                "voice.shop.import.rule1",
                "A SKU already in the catalog updates that option. A SKU belonging to another product is an error — it is never moved.",
              )}
            </li>
            <li>
              {t(
                "voice.shop.import.rule2",
                "A row without a matching SKU matches the link plus the option name (case-insensitive).",
              )}
            </li>
            <li>
              {t(
                "voice.shop.import.rule3",
                "Blank image, description, category or SKU cells keep the stored value.",
              )}
            </li>
            <li>
              {t(
                "voice.shop.import.rule4",
                "Products and options missing from the file are kept — import never deletes.",
              )}
            </li>
            <li>
              {t(
                "voice.shop.import.rule5",
                "Rows with the same link must share one title, image, description and category.",
              )}
            </li>
            <li>
              {t(
                "voice.shop.import.rule6",
                "The file cannot exceed your product limit or 20 options per product.",
              )}
            </li>
          </ul>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={confirming}
          >
            {t("common.cancel", "Cancel")}
          </Button>
          <Button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={!file || !summary || hasErrors || previewing || confirming || changes === 0}
            className="gap-1.5"
          >
            {confirming && <Loader2 className="w-4 h-4 animate-spin" />}
            {t("voice.shop.import.confirm", "Import")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default ShopImportDialog;
