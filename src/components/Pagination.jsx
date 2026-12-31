import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Responsive page navigation (9 items/page mobile, 15 tablet/PC) with 44px+ touch targets.
 */
export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange
}) {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  // Compact page list with ellipsis if totalPages > 5
  const getPageNumbers = () => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages = [1];
    if (currentPage > 3) pages.push("ellipsis-start");
    const middleStart = Math.max(2, currentPage - 1);
    const middleEnd = Math.min(totalPages - 1, currentPage + 1);
    for (let i = middleStart; i <= middleEnd; i += 1) {
      pages.push(i);
    }
    if (currentPage < totalPages - 2) pages.push("ellipsis-end");
    pages.push(totalPages);
    return pages;
  };

  const pageNumbers = getPageNumbers();

  return (
    <nav
      aria-label="Catalog pagination"
      className="pt-4 pb-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[rgba(30,58,138,0.3)]"
    >
      <p className="text-xs text-slate-300 font-mono">
        Showing <span className="text-white font-bold">{startItem}–{endItem}</span> of{" "}
        <span className="text-white font-bold">{totalItems}</span> designs
      </p>

      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Previous Page */}
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1, "prev")}
          disabled={currentPage <= 1}
          aria-label="Previous page"
          className="px-3.5 min-h-11 rounded-xl glass-button-secondary text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Prev</span>
        </button>

        {/* Compact Mobile Indicator */}
        <span className="sm:hidden px-3 min-h-11 inline-flex items-center justify-center rounded-xl bg-[#111633] border border-[rgba(30,58,138,0.4)] text-xs font-mono font-bold text-white">
          {currentPage} / {totalPages}
        </span>

        {/* Tablet & PC Page Numbers */}
        <div className="hidden sm:flex items-center gap-1.5">
          {pageNumbers.map((entry, idx) => {
            if (typeof entry !== "number") {
              return (
                <span key={`${entry}-${idx}`} className="px-2 text-xs text-slate-400 select-none">
                  …
                </span>
              );
            }
            const isCurrent = entry === currentPage;
            return (
              <button
                key={entry}
                type="button"
                onClick={() => onPageChange(entry, entry > currentPage ? "next" : "prev")}
                aria-label={`Page ${entry}`}
                aria-current={isCurrent ? "page" : undefined}
                className={`min-w-11 min-h-11 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer btn-press ${
                  isCurrent
                    ? "bg-[#127A3E] text-white border border-[#1BA657]/70"
                    : "glass-button-secondary text-slate-200 hover:text-white"
                }`}
              >
                {entry}
              </button>
            );
          })}
        </div>

        {/* Next Page */}
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1, "next")}
          disabled={currentPage >= totalPages}
          aria-label="Next page"
          className="px-4 min-h-11 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </nav>
  );
}
