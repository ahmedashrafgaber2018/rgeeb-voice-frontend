"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Check, Loader2, Plus, Trash2, X } from "lucide-react";
import { Button, Input, Switch } from "@ahmedashrafgaber2018/ui";
import { SHOP_MAX_OPTIONS, type ShopPriceError } from "@/lib/voice/shopAdvisor";
import type { OptionDraft } from "./types";

export interface ProductOptionsEditorProps {
  options: OptionDraft[];
  currency: string;
  decimals: number;
  isEdit: boolean;
  singlePrice: boolean;
  onToggleHasOptions: (hasOptions: boolean) => void;
  submitted: boolean;
  priceErrors: Array<ShopPriceError | null>;
  dupNames: Set<number>;
  dupSkus: Set<number>;
  missingNames: boolean;
  busyOption: string | null;
  savedOptionCount: number;
  isOptionDirty: (option: OptionDraft) => boolean;
  onUpdateDraft: (key: string, patch: Partial<OptionDraft>) => void;
  onSaveOption: (option: OptionDraft, index: number) => void;
  onRemoveOption: (option: OptionDraft) => void;
  onAddOption: () => void;
}

export function ProductOptionsEditor({
  options,
  currency,
  decimals,
  isEdit,
  singlePrice,
  onToggleHasOptions,
  submitted,
  priceErrors,
  dupNames,
  dupSkus,
  missingNames,
  busyOption,
  savedOptionCount,
  isOptionDirty,
  onUpdateDraft,
  onSaveOption,
  onRemoveOption,
  onAddOption,
}: ProductOptionsEditorProps) {
  const { t } = useTranslation();
  const showOptionNames = isEdit || !singlePrice;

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
              { count: decimals, currency },
            );
      case "max":
        return t("voice.shop.product.priceMax", "Price is too large.");
      default:
        return t("voice.shop.product.priceInvalid", "Use digits only, e.g. 15 or 15.50.");
    }
  };

  return (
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
            <Switch checked={!singlePrice} onCheckedChange={onToggleHasOptions} />
            {t("voice.shop.product.hasOptions", "Has options (sizes…)")}
          </label>
        )}
      </div>

      <div className="space-y-2">
        {options.map((o, i) => {
          const priceErr = priceErrors[i];
          const busy = busyOption === o.key;
          const dirty = isEdit ? isOptionDirty(o) : false;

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
                  onChange={(e) => onUpdateDraft(o.key, { option_name: e.target.value })}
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
                  onChange={(e) => onUpdateDraft(o.key, { price: e.target.value })}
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
                  onChange={(e) => onUpdateDraft(o.key, { sku: e.target.value })}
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
                    variant={dirty ? "default" : "ghost"}
                    className="h-9 w-9"
                    disabled={busy || !dirty}
                    onClick={() => onSaveOption(o, i)}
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
                    onClick={() => onRemoveOption(o)}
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
          onClick={onAddOption}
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
  );
}
