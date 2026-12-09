"use client";

import React from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@ahmedashrafgaber2018/ui";
export * from "@/components/ui/data-table";

export interface SharedPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange?: (page: number) => void;
  totalItems?: number;
  pageSize: number;
  paginationVariant?: "numbers" | "simple" | "loadMore";
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
}

export function SharedPagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
}: SharedPaginationProps) {
  const { t } = useTranslation();
  if (totalPages <= 1) return null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-muted/20 border border-t-0 rounded-b-lg border-border/60">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {totalItems !== undefined ? (
          <span>
            {t("common.showingOf", "Showing {{start}}–{{end}} of {{total}}", {
              start: (currentPage - 1) * pageSize + 1,
              end: Math.min(currentPage * pageSize, totalItems),
              total: totalItems.toLocaleString(),
            })}
          </span>
        ) : null}
        <span className="font-medium text-foreground">
          {currentPage} / {totalPages}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          disabled={currentPage <= 1}
          onClick={() => onPageChange?.(1)}
        >
          <ChevronsLeft className="h-4 w-4 rtl:rotate-180" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-8 px-2.5 text-xs gap-1"
          disabled={currentPage <= 1}
          onClick={() => onPageChange?.(currentPage - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5 rtl:rotate-180" />
          {t("common.previous", "Previous")}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-8 px-2.5 text-xs gap-1"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange?.(currentPage + 1)}
        >
          {t("common.next", "Next")}
          <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange?.(totalPages)}
        >
          <ChevronsRight className="h-4 w-4 rtl:rotate-180" />
        </Button>
      </div>
    </div>
  );
}
