"use client";

import * as React from "react";
import type { TFunction } from "i18next";
import { ExternalLink, ShoppingBag } from "lucide-react";
import { cn } from "@ahmedashrafgaber2018/ui";
import {
  filterShowcase,
  SHOWCASE_ALL,
  showcaseCategories,
  storeLink,
  type PublicShopShowcase,
} from "@/lib/voice/shopShowcase";

export interface HostedShopWindowProps {
  t: TFunction;
  showcase: PublicShopShowcase | null;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
}

export function HostedShopWindow({
  t,
  showcase,
  selectedCategory,
  onSelectCategory,
}: HostedShopWindowProps) {
  const windowCategories = React.useMemo(
    () => showcaseCategories(showcase?.products ?? []),
    [showcase],
  );
  const windowProducts = React.useMemo(
    () => filterShowcase(showcase?.products ?? [], selectedCategory),
    [showcase, selectedCategory],
  );
  const store = React.useMemo(() => storeLink(showcase?.products ?? []), [showcase]);

  if (!showcase || windowProducts.length === 0) return null;

  return (
    <div className="w-full space-y-3 pt-4 text-start" data-testid="shop-window">
      <h2 className="text-sm font-semibold text-muted-foreground px-1">
        {t("voice.shopPublic.windowTitle", "You might like")}
      </h2>
      {windowCategories.length >= 2 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          {[SHOWCASE_ALL, ...windowCategories].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              aria-pressed={selectedCategory === cat}
              className={cn(
                "shrink-0 text-xs px-3 py-1.5 rounded-full transition-colors font-medium border",
                selectedCategory === cat
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card text-muted-foreground border-border hover:bg-muted",
              )}
            >
              {cat === SHOWCASE_ALL ? t("voice.shopPublic.allCategories", "All") : cat}
            </button>
          ))}
        </div>
      )}
      <div className="w-full flex gap-3 overflow-x-auto pb-2 pt-1 snap-x snap-mandatory scrollbar-thin">
        {windowProducts.map((product) => (
          <a
            key={product.url}
            href={product.url}
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-[150px] max-w-[170px] w-full shrink-0 snap-start rounded-xl border border-border bg-card p-2.5 flex flex-col justify-between shadow-sm hover:shadow hover:border-primary/40 transition-all"
          >
            <div className="w-full aspect-[4/3] rounded-lg bg-muted flex items-center justify-center overflow-hidden mb-2">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              ) : (
                <ShoppingBag className="w-6 h-6 text-muted-foreground/50" />
              )}
            </div>
            <h3
              className="font-medium text-xs text-foreground line-clamp-2 leading-snug"
              dir="auto"
            >
              {product.title}
            </h3>
            {product.price_from && (
              <span
                className="pt-1.5 text-xs font-semibold text-primary font-mono tabular-nums"
                dir="ltr"
              >
                {product.price_from} {showcase.currency}
              </span>
            )}
          </a>
        ))}
      </div>
      {store && (
        <a
          href={store.href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground px-1"
        >
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
          {t("voice.shopPublic.visitStore", "Visit the store")} ·{" "}
          <span dir="ltr">{store.host}</span>
        </a>
      )}
    </div>
  );
}
