"use client";

import * as React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface TablePaginationProps {
  totalItems: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
  className?: string;
}

export function TablePagination({
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20, 50],
  itemLabel = "items",
  className,
}: TablePaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  const visiblePages = React.useMemo(() => {
    const pages: number[] = [];
    const maxButtons = 5;
    let first = Math.max(1, safePage - Math.floor(maxButtons / 2));
    const last = Math.min(totalPages, first + maxButtons - 1);
    first = Math.max(1, last - maxButtons + 1);
    for (let p = first; p <= last; p++) {
      pages.push(p);
    }
    return pages;
  }, [safePage, totalPages]);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-zinc-200 px-4 py-3 text-xs text-zinc-500 dark:border-white/[0.07] dark:text-zinc-400 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span>
          Showing{" "}
          <strong className="font-mono font-medium text-zinc-950 dark:text-zinc-100">
            {start}–{end}
          </strong>{" "}
          of{" "}
          <strong className="font-mono font-medium text-zinc-950 dark:text-zinc-100">
            {totalItems}
          </strong>{" "}
          {itemLabel}
        </span>

        <div className="flex items-center gap-1.5">
          <span className="text-zinc-400 dark:text-zinc-500">Rows:</span>
          <Select
            value={String(pageSize)}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            aria-label="Rows per page"
            className="h-7 w-[68px] px-2 text-xs font-mono"
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="h-7 w-7"
          disabled={safePage <= 1}
          onClick={() => onPageChange(1)}
          aria-label="First page"
          title="First page"
        >
          <ChevronsLeft className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="h-7 w-7"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Previous page"
          title="Previous page"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>

        <div className="flex items-center gap-1 px-1">
          {visiblePages.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-label={`Page ${p}`}
              aria-current={p === safePage ? "page" : undefined}
              className={cn(
                "inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 font-mono text-xs font-medium transition-colors cursor-pointer",
                p === safePage
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "border border-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
              )}
            >
              {p}
            </button>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="h-7 w-7"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Next page"
          title="Next page"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="h-7 w-7"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(totalPages)}
          aria-label="Last page"
          title="Last page"
        >
          <ChevronsRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
