"use client";

import * as React from "react";
import { Search, FileX2, AlertCircle, RefreshCw } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Input,
  Skeleton,
  Button,
  Card,
  CardContent,
  cn,
} from "@ahmedashrafgaber2018/ui";

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  render: (row: T) => React.ReactNode;
  headClassName?: string;
  cellClassName?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: (T & { id: string | number })[];
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  emptyMessage?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  searchValue?: string;
  onSearchChange?: (v: string) => void;
  searchPlaceholder?: string;
  title?: React.ReactNode;
  actions?: React.ReactNode;
  exportActions?: React.ReactNode;
  className?: string;
  tableClassName?: string;
  containerClassName?: string;
  skeletonRows?: number;
  onRefresh?: () => void;
  rowClassName?: (row: T & { id: string | number }) => string | undefined;
}

export function DataTable<T>({
  columns,
  data,
  isLoading = false,
  isError = false,
  errorMessage = "Failed to load data",
  emptyMessage = "No records found",
  emptyDescription,
  emptyAction,
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search…",
  title,
  actions,
  exportActions,
  className,
  tableClassName,
  containerClassName,
  skeletonRows = 6,
  onRefresh,
  rowClassName,
}: DataTableProps<T>) {
  return (
    <Card className={cn("overflow-hidden border-border/60", className)}>
      {(title || onSearchChange || actions || exportActions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
          <div className="flex items-center gap-3">
            {title ? <div className="text-sm font-semibold">{title}</div> : null}
            {onSearchChange ? (
              <div className="relative">
                <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchValue ?? ""}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="h-8 w-56 ps-8 text-xs"
                />
              </div>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            {exportActions}
            {actions}
          </div>
        </div>
      )}
      <CardContent className={cn("p-0 overflow-x-auto", containerClassName)}>
        {isError ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <p className="text-sm font-medium text-foreground">{errorMessage}</p>
            {onRefresh ? (
              <Button variant="outline" size="sm" onClick={onRefresh} className="gap-1.5">
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </Button>
            ) : null}
          </div>
        ) : (
          <Table className={cn("min-w-full", tableClassName)}>
            <TableHeader>
              <TableRow>
                {columns.map((col) => (
                  <TableHead key={col.key} className={col.headClassName}>
                    {col.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: skeletonRows }).map((_, idx) => (
                  <TableRow key={`sk-${idx}`}>
                    {columns.map((col) => (
                      <TableCell key={col.key}>
                        <Skeleton className="h-4 w-full max-w-[160px]" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <FileX2 className="h-8 w-8 text-muted-foreground/50" />
                      <p className="text-sm font-medium text-muted-foreground">{emptyMessage}</p>
                      {emptyDescription ? (
                        <p className="text-xs text-muted-foreground/80">{emptyDescription}</p>
                      ) : null}
                      {emptyAction}
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row, i) => (
                  <TableRow
                    key={String(row.id ?? `row-${i}`)}
                    className={rowClassName?.(row)}
                  >
                    {columns.map((col) => (
                      <TableCell key={col.key} className={col.cellClassName}>
                        {col.render(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
