"use client";

import * as React from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ahmedashrafgaber2018/ui";
import {
  currencyDecimals,
  duplicateOptionIndexes,
  duplicateSkuIndexes,
  isValidImageUrl,
  isValidProductUrl,
  normalizeShopPrice,
  shopErrorMessage,
  validateShopPrice,
} from "@/lib/voice/shopAdvisor";
import { useShopAdvisorMutations } from "@/services/voice/shopAdvisorQueries";
import type { ShopProduct, ShopProductUpdateInput } from "@/types/shopAdvisor";
import { ProductDetailsFields } from "./product-dialog/ProductDetailsFields";
import { ProductOptionsEditor } from "./product-dialog/ProductOptionsEditor";
import { createOptionDraft, type OptionDraft } from "./product-dialog/types";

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
  const [options, setOptions] = React.useState<OptionDraft[]>([createOptionDraft()]);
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
    const drafts = product?.options.length
      ? product.options.map((o) => createOptionDraft(o))
      : [createOptionDraft()];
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
          list.map((x) => (x.key === o.key ? { ...createOptionDraft(saved), key: x.key } : x)),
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
          list.map((x) => (x.key === o.key ? { ...createOptionDraft(saved), key: x.key } : x)),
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

        <ProductDetailsFields
          title={title}
          onTitleChange={setTitle}
          titleError={titleError}
          url={url}
          onUrlChange={setUrl}
          urlError={urlError}
          imageUrl={imageUrl}
          onImageUrlChange={(value) => {
            setImageUrl(value);
            setImgBroken(false);
          }}
          imageError={imageError}
          imgBroken={imgBroken}
          onImgBroken={() => setImgBroken(true)}
          category={category}
          onCategoryChange={setCategory}
          categories={categories}
          description={description}
          onDescriptionChange={setDescription}
          submitted={submitted}
          isEdit={isEdit}
          savingProduct={savingProduct}
          hasProductChanges={diffCount > 0}
          onSaveProduct={() => void handleSaveProduct()}
        />

        <ProductOptionsEditor
          options={options}
          currency={currency}
          decimals={decimals}
          isEdit={isEdit}
          singlePrice={singlePrice}
          onToggleHasOptions={(hasOptions) => {
            setSinglePrice(!hasOptions);
            if (!hasOptions) {
              setOptions((list) => list.slice(0, 1).map((o) => ({ ...o, option_name: "" })));
            }
          }}
          submitted={submitted}
          priceErrors={priceErrors}
          dupNames={dupNames}
          dupSkus={dupSkus}
          missingNames={missingNames}
          busyOption={busyOption}
          savedOptionCount={savedOptionCount}
          isOptionDirty={optionDirty}
          onUpdateDraft={updateDraft}
          onSaveOption={(o, i) => void saveOption(o, i)}
          onRemoveOption={(o) => void removeOption(o)}
          onAddOption={() => setOptions((list) => [...list, createOptionDraft()])}
        />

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
