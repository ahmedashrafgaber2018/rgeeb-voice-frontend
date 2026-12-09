"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Check, ImageOff, Loader2, Plus, Trash2, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ahmedashrafgaber2018/ui";
import { Button } from "@ahmedashrafgaber2018/ui";
import { Input } from "@ahmedashrafgaber2018/ui";
import { Label } from "@ahmedashrafgaber2018/ui";
import { Textarea } from "@ahmedashrafgaber2018/ui";
import { Switch } from "@ahmedashrafgaber2018/ui";
import { cn } from "@ahmedashrafgaber2018/ui";
import {
  currencyDecimals,
  duplicateOptionIndexes,
  duplicateSkuIndexes,
  isValidImageUrl,
  isValidProductUrl,
  normalizeShopPrice,
  SHOP_MAX_OPTIONS,
  shopErrorMessage,
  validateShopPrice,
  type ShopPriceError,
} from "@/lib/voice/shopAdvisor";
import { useShopAdvisorMutations } from "@/services/voice/shopAdvisorQueries";
import type { ShopOption, ShopProduct, ShopProductUpdateInput } from "@/types/shopAdvisor";

interface OptionDraft {
  key: string;
  id?: number;
  option_name: string;
  price: string;
  sku: string;
}

let draftSeq = 0;
const newDraft = (o?: Partial<ShopOption>): OptionDraft => ({
  key: `opt-${++draftSeq}`,
  id: o?.id,
  option_name: o?.option_name ?? "",
  price: o?.price ?? "",
  sku: o?.sku ?? "",
});

export interface ShopProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** `null` = create. */
  product: ShopProduct | null;
  currency: string;
  /** Categories already used in the catalog (suggestions). */
  categories: string[];
}

export function ShopProductDialog({
  open,
  onOpenChange,
  product,
  currency,
  categories,
}: ShopProductDialogProps) {
  const { t } = useTranslation();
  const m = useShopAdvisorMutations();
  const decimals = currencyDecimals(currency);
  const isEdit = Boolean(product);

  const [title, setTitle] = React.useState("");
  const [url, setUrl] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [options, setOptions] = React.useState<OptionDraft[]>([newDraft()]);
  const [singlePrice, setSinglePrice] = React.useState(true);
  const [submitted, setSubmitted] = React.useState(false);
  const [imgBroken, setImgBroken] = React.useState(false);
  const [busyOption, setBusyOption] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setSubmitted(false);
    setImgBroken(false);
    setTitle(product?.title ?? "");
    setUrl(product?.url ?? "");
    setImageUrl(product?.image_url ?? "");
    setCategory(product?.category ?? "");
    setDescription(product?.description ?? "");
    const drafts = product?.options.length ? product.options.map((o) => newDraft(o)) : [newDraft()];
    setOptions(drafts);
    setSinglePrice(!product || (drafts.length === 1 && !drafts[0].option_name.trim()));
  }, [open, product]);

  // ── validation ──────────────────────────────────────────────────────────
  const titleError = !title.trim();
  const urlError = !isValidProductUrl(url);
  const imageError = imageUrl.trim() !== "" && !isValidImageUrl(imageUrl);
  const priceErrors = options.map((o) => validateShopPrice(o.price, decimals));
  const dupNames = new Set(
    singlePrice ? [] : duplicateOptionIndexes(options.map((o) => o.option_name)),
  );
  const dupSkus = new Set(duplicateSkuIndexes(options.map((o) => o.sku)));
  const missingNames =
    !singlePrice && options.length > 1 && options.some((o) => !o.option_name.trim());
  const optionsInvalid =
    priceErrors.some(Boolean) || dupNames.size > 0 || dupSkus.size > 0 || missingNames;
  const productInvalid = titleError || urlError || imageError;

  const priceMessage = (err: ShopPriceError): string => {
    switch (err) {
      case "required":
        return t("voice.shop.product.priceRequired", "Enter a price.");
      case "positive":
        return t("voice.shop.product.pricePositive", "Price must be greater than 0.");
      case "decimals":
        return decimals === 0
          ? t("voice.shop.product.priceNoDecimals", "{{currency}} prices have no decimals.", {
              currency,
            })
          : t(
              "voice.shop.product.priceDecimals",
              "At most {{count}} decimal places for {{currency}}.",
              {
                count: decimals,
                currency,
              },
            );
      case "max":
        return t("voice.shop.product.priceMax", "Price is too large.");
      default:
        return t("voice.shop.product.priceInvalid", "Use digits only, e.g. 15 or 15.50.");
    }
  };

  const fail = (err: unknown) =>
    toast.error(
      shopErrorMessage(err, t("errors.generic", "Something went wrong. Please try again.")),
    );

  // ── create ──────────────────────────────────────────────────────────────
  const handleCreate = async () => {
    setSubmitted(true);
    if (productInvalid || optionsInvalid) return;
    const rows = singlePrice ? options.slice(0, 1) : options;
    try {
      await m.createProduct.mutateAsync({
        title: title.trim(),
        url: url.trim(),
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(imageUrl.trim() ? { image_url: imageUrl.trim() } : {}),
        ...(category.trim() ? { category: category.trim() } : {}),
        options: rows.map((o) => ({
          option_name: singlePrice ? "" : o.option_name.trim(),
          price: normalizeShopPrice(o.price),
          ...(o.sku.trim() ? { sku: o.sku.trim() } : {}),
        })),
      });
      toast.success(t("voice.shop.product.created", "Product added — live on the next call."));
      onOpenChange(false);
    } catch (err) {
      fail(err);
    }
  };

  // ── edit: product fields ────────────────────────────────────────────────
  const productDiff = (): ShopProductUpdateInput => {
    if (!product) return {};
    const out: ShopProductUpdateInput = {};
    if (title.trim() !== product.title) out.title = title.trim();
    if (url.trim() !== product.url) out.url = url.trim();
    // "" clears description / image / category; omitting keeps the stored value.
    if (description.trim() !== (product.description ?? "")) out.description = description.trim();
    if (imageUrl.trim() !== (product.image_url ?? "")) out.image_url = imageUrl.trim();
    if (category.trim() !== (product.category ?? "")) out.category = category.trim();
    return out;
  };
  const diffCount = isEdit ? Object.keys(productDiff()).length : 0;

  const handleSaveProduct = async () => {
    setSubmitted(true);
    if (!product || productInvalid) return;
    const input = productDiff();
    if (!Object.keys(input).length) return;
    try {
      await m.updateProduct.mutateAsync({ id: product.id, input });
      toast.success(t("voice.shop.product.saved", "Product saved."));
    } catch (err) {
      fail(err);
    }
  };

  // ── edit: options (each saved on its own route) ─────────────────────────
  const original = (id?: number) => product?.options.find((o) => o.id === id);
  const optionDirty = (o: OptionDraft) => {
    const prev = original(o.id);
    if (!prev) return true;
    return (
      o.option_name.trim() !== prev.option_name ||
      normalizeShopPrice(o.price) !== normalizeShopPrice(prev.price) ||
      o.sku.trim() !== (prev.sku ?? "")
    );
  };

  const saveOption = async (o: OptionDraft, index: number) => {
    if (!product || priceErrors[index] || dupNames.has(index) || dupSkus.has(index)) {
      setSubmitted(true);
      return;
    }
    setBusyOption(o.key);
    try {
      if (o.id) {
        const prev = original(o.id);
        const input: Record<string, string> = {};
        if (o.option_name.trim() !== prev?.option_name) input.option_name = o.option_name.trim();
        if (normalizeShopPrice(o.price) !== normalizeShopPrice(prev?.price ?? ""))
          input.price = normalizeShopPrice(o.price);
        if (o.sku.trim() !== (prev?.sku ?? "")) input.sku = o.sku.trim(); // "" clears the SKU
        const saved = await m.updateOption.mutateAsync({
          productId: product.id,
          optionId: o.id,
          input,
        });
        setOptions((list) =>
          list.map((x) => (x.key === o.key ? { ...newDraft(saved), key: x.key } : x)),
        );
      } else {
        const saved = await m.createOption.mutateAsync({
          productId: product.id,
          input: {
            option_name: o.option_name.trim(),
            price: normalizeShopPrice(o.price),
            ...(o.sku.trim() ? { sku: o.sku.trim() } : {}),
          },
        });
        setOptions((list) =>
          list.map((x) => (x.key === o.key ? { ...newDraft(saved), key: x.key } : x)),
        );
      }
      toast.success(t("voice.shop.product.optionSaved", "Option saved."));
    } catch (err) {
      fail(err);
    } finally {
      setBusyOption(null);
    }
  };

  const removeOption = async (o: OptionDraft) => {
    if (!o.id || !product) {
      setOptions((list) => list.filter((x) => x.key !== o.key));
      return;
    }
    setBusyOption(o.key);
    try {
      await m.deleteOption.mutateAsync({ productId: product.id, optionId: o.id });
      setOptions((list) => list.filter((x) => x.key !== o.key));
      toast.success(t("voice.shop.product.optionDeleted", "Option removed."));
    } catch (err) {
      fail(err);
    } finally {
      setBusyOption(null);
    }
  };

  const updateDraft = (key: string, patch: Partial<OptionDraft>) =>
    setOptions((list) => list.map((o) => (o.key === key ? { ...o, ...patch } : o)));

  const savedOptionCount = options.filter((o) => o.id).length;
  const creating = m.createProduct.isPending;
  const savingProduct = m.updateProduct.isPending;
  const showOptionNames = isEdit || !singlePrice;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-2xl max-h-[92vh] overflow-y-auto sm:rounded-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? t("voice.shop.product.editTitle", "Edit product")
              : t("voice.shop.product.newTitle", "Add product")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {t(
              "voice.shop.product.hint",
              "The assistant speaks these details and sends callers to the product link.",
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5 sm:grid-cols-[1fr_7rem]">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sp-title">{t("voice.shop.product.title", "Title")}</Label>
              <Input
                id="sp-title"
                value={title}
                maxLength={200}
                dir="auto"
                aria-invalid={submitted && titleError}
                onChange={(e) => setTitle(e.target.value)}
              />
              {submitted && titleError && (
                <p className="text-[11px] text-destructive">
                  {t("voice.shop.product.titleRequired", "Title is required.")}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sp-url">{t("voice.shop.product.url", "Product link")}</Label>
              <Input
                id="sp-url"
                value={url}
                maxLength={2048}
                dir="ltr"
                inputMode="url"
                placeholder="https://store.com/menu#item-25"
                aria-invalid={submitted && urlError}
                onChange={(e) => setUrl(e.target.value)}
              />
              <p
                className={cn(
                  "text-[11px]",
                  submitted && urlError ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {submitted && urlError
                  ? t("voice.shop.product.urlInvalid", "Enter a full http(s) link.")
                  : t(
                      "voice.shop.product.urlHint",
                      "Each link is one product — #item-25 and #item-40 are two different products.",
                    )}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-sm font-medium">{t("voice.shop.product.preview", "Image")}</span>
            <div className="aspect-square w-full rounded-xl border border-border bg-muted/30 overflow-hidden flex items-center justify-center">
              {imageUrl.trim() && isValidImageUrl(imageUrl) && !imgBroken ? (

                <img
                  src={imageUrl.trim()}
                  alt=""
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  onError={() => setImgBroken(true)}
                />
              ) : (
                <ImageOff className="w-6 h-6 text-muted-foreground/50" />
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="sp-image">
              {t("voice.shop.product.imageUrl", "Image link (https)")}
            </Label>
            <Input
              id="sp-image"
              value={imageUrl}
              dir="ltr"
              inputMode="url"
              placeholder="https://cdn.store.com/latte.jpg"
              aria-invalid={imageError}
              onChange={(e) => {
                setImageUrl(e.target.value);
                setImgBroken(false);
              }}
            />
            {imageError && (
              <p className="text-[11px] text-destructive">
                {t("voice.shop.product.imageInvalid", "Image link must start with https://")}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-category">{t("voice.shop.product.category", "Category")}</Label>
            <Input
              id="sp-category"
              value={category}
              maxLength={100}
              dir="auto"
              list="sp-category-list"
              onChange={(e) => setCategory(e.target.value)}
            />
            <datalist id="sp-category-list">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="sp-description">
              {t("voice.shop.product.description", "Description")}
            </Label>
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {description.length}/1000
            </span>
          </div>
          <Textarea
            id="sp-description"
            rows={2}
            value={description}
            maxLength={1000}
            dir="auto"
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {isEdit && (
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              onClick={() => void handleSaveProduct()}
              disabled={savingProduct || diffCount === 0}
              className="gap-1.5"
            >
              {savingProduct ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
              {t("voice.shop.product.saveDetails", "Save details")}
            </Button>
          </div>
        )}

        {/* Options */}
        <div className="space-y-3 rounded-xl border border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">
                {t("voice.shop.product.options", "Prices & options")}{" "}
                <span className="text-xs font-normal text-muted-foreground">({currency})</span>
              </p>
              <p className="text-[11px] text-muted-foreground">
                {isEdit
                  ? t(
                      "voice.shop.product.optionsEditHint",
                      "Each option saves on its own. A product keeps at least one.",
                    )
                  : t(
                      "voice.shop.product.optionsHint",
                      "Up to 20 options, e.g. sizes. SKUs must be unique in the catalog.",
                    )}
              </p>
            </div>
            {!isEdit && (
              <label className="flex items-center gap-2 text-xs">
                <Switch
                  checked={!singlePrice}
                  onCheckedChange={(v) => {
                    setSinglePrice(!v);
                    if (!v)
                      setOptions((list) =>
                        list.slice(0, 1).map((o) => ({ ...o, option_name: "" })),
                      );
                  }}
                />
                {t("voice.shop.product.hasOptions", "Has options (sizes…)")}
              </label>
            )}
          </div>

          <div className="space-y-2">
            {options.map((o, i) => {
              const priceErr = priceErrors[i];
              const busy = busyOption === o.key;
              return (
                <div
                  key={o.key}
                  className="grid gap-2 sm:grid-cols-[1fr_8rem_8rem_auto] items-start"
                >
                  {showOptionNames ? (
                    <Input
                      value={o.option_name}
                      maxLength={100}
                      dir="auto"
                      placeholder={t("voice.shop.product.optionName", "Option (e.g. Large)")}
                      aria-label={t("voice.shop.product.optionName", "Option (e.g. Large)")}
                      aria-invalid={
                        (submitted && missingNames && !o.option_name.trim()) || dupNames.has(i)
                      }
                      onChange={(e) => updateDraft(o.key, { option_name: e.target.value })}
                    />
                  ) : (
                    <div className="hidden sm:flex h-9 items-center text-xs text-muted-foreground">
                      {t("voice.shop.product.singlePrice", "One price")}
                    </div>
                  )}
                  <div>
                    <Input
                      value={o.price}
                      inputMode="decimal"
                      dir="ltr"
                      placeholder={decimals === 3 ? "1.250" : decimals === 0 ? "500" : "15.00"}
                      aria-label={t("voice.shop.product.price", "Price")}
                      aria-invalid={(submitted || isEdit) && Boolean(priceErr) && o.price !== ""}
                      className="font-mono tabular-nums"
                      onChange={(e) => updateDraft(o.key, { price: e.target.value })}
                    />
                    {priceErr && (submitted || (o.price !== "" && priceErr !== "required")) && (
                      <p className="mt-1 text-[11px] text-destructive">{priceMessage(priceErr)}</p>
                    )}
                  </div>
                  <div>
                    <Input
                      value={o.sku}
                      maxLength={100}
                      dir="ltr"
                      placeholder={t("voice.shop.product.sku", "SKU (optional)")}
                      aria-label={t("voice.shop.product.sku", "SKU (optional)")}
                      aria-invalid={dupSkus.has(i)}
                      className="font-mono"
                      onChange={(e) => updateDraft(o.key, { sku: e.target.value })}
                    />
                    {dupSkus.has(i) && (
                      <p className="mt-1 text-[11px] text-destructive">
                        {t("voice.shop.product.skuDuplicate", "SKU repeated.")}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {isEdit && (
                      <Button
                        type="button"
                        size="icon"
                        variant={optionDirty(o) ? "default" : "ghost"}
                        className="h-9 w-9"
                        disabled={busy || !optionDirty(o)}
                        onClick={() => void saveOption(o, i)}
                        aria-label={t("voice.shop.product.saveOption", "Save option")}
                      >
                        {busy ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4" />
                        )}
                      </Button>
                    )}
                    {(isEdit
                      ? options.length > 1 || !o.id
                      : !singlePrice && options.length > 1) && (
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-9 w-9 text-muted-foreground hover:text-destructive"
                        disabled={busy || (Boolean(o.id) && savedOptionCount <= 1)}
                        onClick={() => void removeOption(o)}
                        aria-label={t("voice.shop.product.removeOption", "Remove option")}
                        title={
                          o.id && savedOptionCount <= 1
                            ? t(
                                "voice.shop.product.keepOne",
                                "A product must keep at least one option",
                              )
                            : undefined
                        }
                      >
                        {o.id ? <Trash2 className="w-4 h-4" /> : <X className="w-4 h-4" />}
                      </Button>
                    )}
                  </div>
                  {dupNames.has(i) && (
                    <p className="sm:col-span-4 -mt-1 text-[11px] text-destructive">
                      {t("voice.shop.product.nameDuplicate", "Option names must be different.")}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {showOptionNames && options.length < SHOP_MAX_OPTIONS && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => setOptions((list) => [...list, newDraft()])}
            >
              <Plus className="w-3.5 h-3.5" />
              {t("voice.shop.product.addOption", "Add option")}
            </Button>
          )}
          {submitted && missingNames && (
            <p className="text-[11px] text-destructive">
              {t(
                "voice.shop.product.optionNameRequired",
                "Name every option when there is more than one.",
              )}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {isEdit ? t("common.close", "Close") : t("common.cancel", "Cancel")}
          </Button>
          {!isEdit && (
            <Button
              type="button"
              onClick={() => void handleCreate()}
              disabled={creating}
              className="gap-2"
            >
              {creating && <Loader2 className="w-4 h-4 animate-spin" />}
              {t("voice.shop.product.add", "Add product")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
