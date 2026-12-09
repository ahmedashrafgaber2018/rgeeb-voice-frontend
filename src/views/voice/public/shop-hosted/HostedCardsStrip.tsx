"use client";

import * as React from "react";
import type { TFunction } from "i18next";
import { ExternalLink, ShoppingBag } from "lucide-react";
import { Badge, cn } from "@ahmedashrafgaber2018/ui";
import type { ShopCard } from "@/types/shopAdvisor";
import { isSafeWebUrl } from "./types";

export interface HostedCardsStripProps {
  t: TFunction;
  cards: ShopCard[];
  focusedCardId: number | null;
  callCurrency: string;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  onOpenCard: (card: ShopCard) => void;
  cardRefs: React.MutableRefObject<Map<number, HTMLDivElement>>;
}

export function HostedCardsStrip({
  t,
  cards,
  focusedCardId,
  callCurrency,
  selectedCategory,
  onSelectCategory,
  onOpenCard,
  cardRefs,
}: HostedCardsStripProps) {
  const distinctCategories = React.useMemo(() => {
    const set = new Set<string>();
    cards.forEach((c) => {
      if (c.category && c.category.trim()) set.add(c.category.trim());
    });
    return Array.from(set);
  }, [cards]);

  const showCategoryChips = distinctCategories.length >= 2;

  const displayedCards = React.useMemo(() => {
    if (!showCategoryChips || selectedCategory === "All") return cards;
    return cards.filter((c) => c.category === selectedCategory);
  }, [cards, showCategoryChips, selectedCategory]);

  if (cards.length === 0) return null;

  return (
    <div className="w-full space-y-3 pt-2">
      {showCategoryChips && (
        <div className="flex items-center justify-center flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => onSelectCategory("All")}
            className={cn(
              "text-xs px-3 py-1 rounded-full transition-colors font-medium",
              selectedCategory === "All"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-muted text-muted-foreground hover:bg-muted/80",
            )}
          >
            {t("voice.shopPublic.allCategories", "All")}
          </button>
          {distinctCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={cn(
                "text-xs px-3 py-1 rounded-full transition-colors font-medium",
                selectedCategory === cat
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:bg-muted/80",
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      <div className="w-full flex gap-3 overflow-x-auto pb-2 pt-1 px-2 snap-x snap-mandatory scrollbar-thin">
        {displayedCards.map((card) => {
          const isFocused = card.id === focusedCardId;
          const safeImage =
            card.image_url && card.image_url.startsWith("https://") ? card.image_url : null;
          const singlePrice = card.options.length === 1 && card.options[0]?.name === "";

          return (
            <div
              key={card.id}
              ref={(el) => {
                if (el) cardRefs.current.set(card.id, el);
                else cardRefs.current.delete(card.id);
              }}
              className={cn(
                "min-w-[190px] max-w-[210px] w-full shrink-0 snap-center rounded-xl border bg-card p-3 text-start flex flex-col justify-between transition-all cursor-pointer shadow-sm hover:shadow",
                isFocused
                  ? "border-primary ring-2 ring-primary/40 shadow-md scale-[1.02]"
                  : "border-border",
              )}
              onClick={() => onOpenCard(card)}
            >
              <div>
                <div className="w-full aspect-video rounded-lg bg-muted flex items-center justify-center overflow-hidden mb-2 relative">
                  {safeImage ? (
                    <img
                      src={safeImage}
                      alt={card.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <ShoppingBag className="w-6 h-6 text-muted-foreground/50" />
                  )}
                  {card.category && (
                    <Badge
                      variant="secondary"
                      className="absolute top-1.5 start-1.5 text-[10px] px-1.5 py-0 bg-background/80 backdrop-blur"
                    >
                      {card.category}
                    </Badge>
                  )}
                </div>
                <h3
                  className="font-medium text-xs text-foreground line-clamp-2 leading-snug"
                  dir="auto"
                >
                  {card.title}
                </h3>
              </div>

              <div className="pt-2 mt-2 border-t border-border flex items-center justify-between gap-1">
                <span
                  className="text-xs font-semibold text-primary font-mono tabular-nums"
                  dir="ltr"
                >
                  {singlePrice
                    ? `${card.price_from} ${callCurrency}`
                    : t("voice.shopPublic.startingPrice", "From {{price}} {{currency}}", {
                        price: card.price_from,
                        currency: callCurrency,
                      })}
                </span>
                {isSafeWebUrl(card.url) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(card.url, "_blank", "noopener,noreferrer");
                    }}
                    className="text-muted-foreground hover:text-foreground p-1 transition-colors"
                    title={t("voice.shopPublic.viewAtStore", "View at store")}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
