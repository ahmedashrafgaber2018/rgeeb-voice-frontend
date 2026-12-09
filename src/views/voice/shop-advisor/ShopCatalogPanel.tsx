"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileSpreadsheet,
  ImageOff,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Badge } from "@ahmedashrafgaber2018/ui";
import { Skeleton } from "@ahmedashrafgaber2018/ui";
import { Progress } from "@ahmedashrafgaber2018/ui";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ahmedashrafgaber2018/ui";
import { cn } from "@ahmedashrafgaber2018/ui";
import {
  currencyDecimals,
  formatShopPrice,
  isSinglePriceProduct,
  SHOP_COMMON_CURRENCIES,
  SHOP_CURRENCY_RE,
  shopErrorMessage,
} from "@/lib/voice/shopAdvisor";
import {
  useShopAdvisorMutations,
  useShopCatalog,
  useShopProducts,
} from "@/services/voice/shopAdvisorQueries";
import type { ShopProduct } from "@/types/shopAdvisor";
import { ShopProductDialog } from "./ShopProductDialog";
import { ShopImportDialog } from "./ShopImportDialog";

const PER_PAGE = 25;

function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

function ProductThumb({ src }: { src: string | null }) {
  const [broken, setBroken] = React.useState(false);
  return (
    <div className="w-12 h-12 shrink-0 rounded-lg border border-border bg-muted/30 overflow-hidden flex items-center justify-center">
      {src && !broken ? (

        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        <ImageOff className="w-4 h-4 text-muted-foreground/50" />
      )}
    </div>
  );
}

export function ShopCatalogPanel({ canManage }: { canManage: boolean }) {
  const { t } = useTranslation();
  const m = useShopAdvisorMutations();
  const { data: catalog, isLoading: catalogLoading } = useShopCatalog();

  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [page, setPage] = React.useState(1);
  const debouncedSearch = useDebounced(search);
  const query = React.useMemo(
    () => ({
      page,
      per_page: PER_PAGE,
      search: debouncedSearch || undefined,
      category: category || undefined,
    }),
    [page, debouncedSearch, category],
  );
  const { data, isLoading, isFetching, isError, refetch } = useShopProducts(query);

  React.useEffect(() => setPage(1), [debouncedSearch, category]);

  const [editing, setEditing] = React.useState<ShopProduct | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<ShopProduct | null>(null);
  const [currencyOpen, setCurrencyOpen] = React.useState(false);
  const [currencyDraft, setCurrencyDraft] = React.useState("");
  const [knownCategories, setKnownCategories] = React.useState<string[]>([]);

  // Category suggestions accumulate from the pages seen (there is no categories endpoint).
  React.useEffect(() => {
    const found = (data?.items ?? []).map((p) => p.category).filter((c): c is string => Boolean(c));
    if (!found.length) return;
    setKnownCategories((prev) =>
      Array.from(new Set([...prev, ...found])).sort((a, b) => a.localeCompare(b)),
    );
  }, [data?.items]);

  const currency = catalog?.currency ?? "SAR";
  const count = catalog?.product_count ?? 0;
  const limit = catalog?.product_limit ?? 50;
  const atLimit = count >= limit;
  const usagePct = limit > 0 ? Math.min(100, Math.round((count / limit) * 100)) : 0;
  const generic = t("errors.generic", "Something went wrong. Please try again.");

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await m.deleteProduct.mutateAsync(deleting.id);
      toast.success(t("voice.shop.product.deleted", "Product deleted."));
      setDeleting(null);
    } catch (err) {
      toast.error(shopErrorMessage(err, generic));
    }
  };

  const saveCurrency = async () => {
    const code = currencyDraft.trim().toUpperCase();
    if (!SHOP_CURRENCY_RE.test(code) || code === currency) return;
    try {
      await m.updateCurrency.mutateAsync(code);
      toast.success(
        t("voice.shop.catalog.currencySaved", "Currency updated. Prices were not converted."),
      );
      setCurrencyOpen(false);
    } catch (err) {
      toast.error(shopErrorMessage(err, generic));
    }
  };

  const items = data?.items ?? [];
  const pagination = data?.pagination;
  const filtered = Boolean(debouncedSearch || category);

  return (
    <div className="space-y-5">
      {/* Catalog summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:col-span-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{t("voice.shop.catalog.products", "Products")}</span>
            {catalogLoading ? (
              <Skeleton className="h-4 w-16" />
            ) : (
              <span
                className={cn(
                  "font-semibold tabular-nums",
                  atLimit ? "text-status-warning" : "text-foreground",
                )}
              >
                {count} / {limit}
              </span>
            )}
          </div>
          <Progress
            value={usagePct}
            className="mt-2 h-2"
            aria-label={t("voice.shop.catalog.products", "Products")}
          />
          {atLimit && (
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-status-warning">
              <AlertTriangle className="w-3.5 h-3.5" />
              {t(
                "voice.shop.catalog.limitReached",
                "Product limit reached for your plan. Remove a product or upgrade to add more.",
              )}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">
              {t("voice.shop.catalog.currency", "Currency")}
            </p>
            <p className="text-lg font-bold font-mono" dir="ltr">
              {currency}
              <span className="ms-2 text-[11px] font-normal text-muted-foreground">
                {t("voice.shop.catalog.decimals", "{{count}} decimals", {
                  count: currencyDecimals(currency),
                })}
              </span>
            </p>
          </div>
          {canManage && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setCurrencyDraft(currency);
                setCurrencyOpen(true);
              }}
            >
              {t("common.change", "Change")}
            </Button>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            maxLength={100}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("voice.shop.catalog.search", "Search by title…")}
            className="ps-9"
            aria-label={t("voice.shop.catalog.search", "Search by title…")}
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm lg:w-52"
          aria-label={t("voice.shop.product.category", "Category")}
        >
          <option value="">{t("voice.shop.catalog.allCategories", "All categories")}</option>
          {knownCategories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {canManage && (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="gap-1.5"
              onClick={() => setImportOpen(true)}
            >
              <FileSpreadsheet className="w-4 h-4" />
              {t("voice.shop.import.open", "Import Excel / CSV")}
            </Button>
            <Button type="button" className="gap-1.5" onClick={openCreate} disabled={atLimit}>
              <Plus className="w-4 h-4" />
              {t("voice.shop.product.add", "Add product")}
            </Button>
          </div>
        )}
      </div>

      {/* List */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-dashed border-destructive/40 p-8 text-center space-y-3">
          <p className="text-sm text-destructive">
            {t("voice.shop.catalog.loadFailed", "Could not load products.")}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            {t("common.retry", "Retry")}
          </Button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 p-10 text-center space-y-3">
          <Package className="w-10 h-10 mx-auto text-muted-foreground/60" />
          <p className="font-semibold text-foreground">
            {filtered
              ? t("voice.shop.catalog.noMatches", "No products match your filters.")
              : t("voice.shop.catalog.empty", "Your catalog is empty")}
          </p>
          {!filtered && (
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {t(
                "voice.shop.catalog.emptyHint",
                "Add products one by one or import them from Excel. The assistant can only recommend what is here.",
              )}
            </p>
          )}
          {!filtered && canManage && (
            <div className="flex justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => setImportOpen(true)}
              >
                <FileSpreadsheet className="w-4 h-4" />
                {t("voice.shop.import.open", "Import Excel / CSV")}
              </Button>
              <Button size="sm" className="gap-1.5" onClick={openCreate}>
                <Plus className="w-4 h-4" />
                {t("voice.shop.product.add", "Add product")}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <ul
          className={cn("space-y-2 transition-opacity", isFetching && "opacity-70")}
          data-testid="shop-products"
        >
          {items.map((p) => {
            const single = isSinglePriceProduct(p.options);
            return (
              <li
                key={p.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-border bg-card p-3 shadow-xs hover:border-primary/30 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <ProductThumb src={p.image_url} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-sm text-foreground truncate" dir="auto">
                        {p.title}
                      </p>
                      {p.category && (
                        <Badge variant="outline" className="text-[10px] py-0 px-1.5" dir="auto">
                          {p.category}
                        </Badge>
                      )}
                    </div>
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-1 text-[11px] text-muted-foreground hover:text-primary truncate"
                      dir="ltr"
                    >
                      <span className="truncate">{p.url}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {single
                        ? null
                        : p.options.slice(0, 4).map((o) => (
                            <span
                              key={o.id}
                              className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground"
                              dir="auto"
                            >
                              {o.option_name} ·{" "}
                              <span className="font-mono" dir="ltr">
                                {o.price}
                              </span>
                            </span>
                          ))}
                      {!single && p.options.length > 4 && (
                        <span className="text-[10px] text-muted-foreground">
                          +{p.options.length - 4}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-3 sm:ps-3">
                  <div className="text-end">
                    {!single && (
                      <p className="text-[10px] text-muted-foreground">
                        {t("voice.shop.catalog.from", "From")}
                      </p>
                    )}
                    <p className="font-mono font-semibold text-sm tabular-nums" dir="ltr">
                      {formatShopPrice(p.price_from, currency)}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          setEditing(p);
                          setDialogOpen(true);
                        }}
                        aria-label={t("voice.shop.product.editTitle", "Edit product")}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setDeleting(p)}
                        aria-label={t("voice.shop.product.delete", "Delete product")}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pagination && pagination.total_pages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="tabular-nums">
            {t("voice.shop.catalog.pageOf", "Page {{page}} of {{pages}} · {{total}} products", {
              page: pagination.current_page,
              pages: pagination.total_pages,
              total: pagination.total,
            })}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label={t("common.previous", "Previous")}
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page >= pagination.total_pages}
              onClick={() => setPage((p) => p + 1)}
              aria-label={t("common.next", "Next")}
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </Button>
          </div>
        </div>
      )}

      <ShopProductDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        product={editing}
        currency={currency}
        categories={knownCategories}
      />
      <ShopImportDialog open={importOpen} onOpenChange={setImportOpen} />

      {/* Delete product */}
      <Dialog open={Boolean(deleting)} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="sm:max-w-md sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="w-5 h-5" />
              {t("voice.shop.product.delete", "Delete product")}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {t(
                "voice.shop.product.deleteConfirm",
                "Delete “{{title}}” and its options? Its past analytics stay, marked as deleted.",
                { title: deleting?.title ?? "" },
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleting(null)}
              disabled={m.deleteProduct.isPending}
            >
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={() => void confirmDelete()}
              disabled={m.deleteProduct.isPending}
              className="gap-2"
            >
              {m.deleteProduct.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {t("common.delete", "Delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Currency */}
      <Dialog open={currencyOpen} onOpenChange={setCurrencyOpen}>
        <DialogContent className="sm:max-w-md sm:rounded-2xl">
          <DialogHeader>
            <DialogTitle>
              {t("voice.shop.catalog.changeCurrency", "Change catalog currency")}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {t(
                "voice.shop.catalog.currencyWarning",
                "Amounts are not converted — 15 stays 15. If a price has more decimals than the new currency allows, edit it first.",
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Input
              value={currencyDraft}
              maxLength={3}
              dir="ltr"
              list="shop-currency-change-list"
              className="font-mono uppercase w-32"
              onChange={(e) => setCurrencyDraft(e.target.value.toUpperCase())}
              aria-label={t("voice.shop.catalog.currency", "Currency")}
            />
            <datalist id="shop-currency-change-list">
              {SHOP_COMMON_CURRENCIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <div className="flex flex-wrap gap-1.5">
              {SHOP_COMMON_CURRENCIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrencyDraft(c)}
                  className={cn(
                    "rounded-md border px-2 py-0.5 text-xs font-mono",
                    currencyDraft === c
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-muted",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCurrencyOpen(false)}>
              {t("common.cancel", "Cancel")}
            </Button>
            <Button
              onClick={() => void saveCurrency()}
              disabled={
                m.updateCurrency.isPending ||
                !SHOP_CURRENCY_RE.test(currencyDraft.trim()) ||
                currencyDraft.trim() === currency
              }
              className="gap-2"
            >
              {m.updateCurrency.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              {t("common.save", "Save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
