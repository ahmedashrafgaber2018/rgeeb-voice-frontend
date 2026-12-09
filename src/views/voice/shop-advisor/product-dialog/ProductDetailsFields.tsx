"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { Check, ImageOff, Loader2 } from "lucide-react";
import { Button, Input, Label, Textarea, cn } from "@ahmedashrafgaber2018/ui";
import { isValidImageUrl } from "@/lib/voice/shopAdvisor";

export interface ProductDetailsFieldsProps {
  title: string;
  onTitleChange: (value: string) => void;
  titleError: boolean;
  url: string;
  onUrlChange: (value: string) => void;
  urlError: boolean;
  imageUrl: string;
  onImageUrlChange: (value: string) => void;
  imageError: boolean;
  imgBroken: boolean;
  onImgBroken: () => void;
  category: string;
  onCategoryChange: (value: string) => void;
  categories: string[];
  description: string;
  onDescriptionChange: (value: string) => void;
  submitted: boolean;
  isEdit: boolean;
  savingProduct: boolean;
  hasProductChanges: boolean;
  onSaveProduct: () => void;
}

export function ProductDetailsFields({
  title,
  onTitleChange,
  titleError,
  url,
  onUrlChange,
  urlError,
  imageUrl,
  onImageUrlChange,
  imageError,
  imgBroken,
  onImgBroken,
  category,
  onCategoryChange,
  categories,
  description,
  onDescriptionChange,
  submitted,
  isEdit,
  savingProduct,
  hasProductChanges,
  onSaveProduct,
}: ProductDetailsFieldsProps) {
  const { t } = useTranslation();

  return (
    <>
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
              onChange={(e) => onTitleChange(e.target.value)}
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
              onChange={(e) => onUrlChange(e.target.value)}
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
                onError={onImgBroken}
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
            onChange={(e) => onImageUrlChange(e.target.value)}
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
            onChange={(e) => onCategoryChange(e.target.value)}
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
          onChange={(e) => onDescriptionChange(e.target.value)}
        />
      </div>

      {isEdit && (
        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            onClick={onSaveProduct}
            disabled={savingProduct || !hasProductChanges}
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
    </>
  );
}
