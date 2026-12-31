import React from "react";
import { Eye, ShoppingBag, Zap, Star, Download, Layers } from "lucide-react";

export default function ProductCard({
  product,
  onQuickView,
  onBuyNow,
  onAddToCart
}) {
  const mainPreview = product.previews[0]?.url || "";
  const formatShort = (product.fileFormat || "ZIP").split(" ")[0];

  return (
    <article className="group relative flex flex-col rounded-2xl glass-card overflow-hidden">
      
      {/* Aspect Ratio Image Container with Anti-Rip & Right-Click Lock */}
      <div
        className="relative w-full aspect-[16/10] bg-[#070a1e] overflow-hidden select-none"
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Protected Preview Image */}
        <img
          src={mainPreview}
          alt={product.title}
          draggable={false}
          className="card-preview-img w-full h-full object-cover object-center opacity-95 no-rip pointer-events-none"
          loading="lazy"
        />

        {/* Watermark Overlay Lattice */}
        <div className="absolute inset-0 watermark-overlay pointer-events-none flex flex-col items-center justify-center gap-1.5">
          <span className="watermark-text text-white/35 text-xs font-bold rotate-[-15deg]">
            JTG THEMES • PREVIEW
          </span>
          <span className="watermark-text text-white/20 text-[10px] font-mono rotate-[-15deg]">
            SAMPLE ONLY
          </span>
        </div>

        {/* Keyboard & Touch Accessible Preview Trigger */}
        <button
          type="button"
          onClick={() => onQuickView(product)}
          aria-label={`Preview ${product.title}`}
          className="absolute inset-0 z-10 bg-transparent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1BA657]"
        />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
          {product.isFeatured ? (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wide bg-[#FFB800] text-slate-950 flex items-center gap-1">
              <Zap className="w-3 h-3 fill-slate-950" />
              {product.badgeText || "Featured"}
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#111633]/85 border border-[rgba(30,58,138,0.45)] text-slate-200 backdrop-blur-md">
              {product.category}
            </span>
          )}

          <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#0a0e29]/90 border border-[#1e3a8a]/50 text-slate-200 backdrop-blur-md flex items-center gap-1">
            <Layers className="w-3 h-3 text-emerald-400" />
            {product.deviceBadge}
          </span>
        </div>

        {/* Hover / Focus Quick Preview Overlay (and compact touch badge) */}
        <div className="absolute inset-0 z-20 bg-gradient-to-t from-[#0a0e29]/90 via-[#0a0e29]/30 to-transparent opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 flex items-center justify-center p-4 pointer-events-none">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
            className="px-4 min-h-11 rounded-xl glass-button-secondary font-semibold text-xs flex items-center gap-2 shadow-lg cursor-pointer pointer-events-auto"
          >
            <Eye className="w-4 h-4 text-emerald-400" />
            Quick Preview
          </button>
        </div>

        <button
          type="button"
          onClick={() => onQuickView(product)}
          aria-label={`Quick preview ${product.title}`}
          className="md:hidden absolute bottom-2.5 right-2.5 z-20 px-2.5 py-1.5 rounded-lg bg-[#0a0e29]/85 border border-[rgba(30,58,138,0.5)] text-[11px] font-semibold text-slate-200 flex items-center gap-1 backdrop-blur-md cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-emerald-400" />
          <span>Preview</span>
        </button>

      </div>

      {/* Card Body */}
      <div className="flex flex-col flex-1 p-4 sm:p-5 space-y-3">
        
        {/* Rating & Downloads / Format */}
        <div className="flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1 text-amber-400 font-semibold">
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            {product.reviewsCount > 0 ? (
              <>
                <span>{product.rating}</span>
                <span className="text-slate-400 font-normal">({product.reviewsCount})</span>
              </>
            ) : (
              <span className="text-slate-300 font-medium">New Release</span>
            )}
          </div>
          {product.downloads > 0 ? (
            <div className="flex items-center gap-1 text-slate-300">
              <Download className="w-3 h-3 text-slate-400" />
              <span>{product.downloads.toLocaleString()} downloads</span>
            </div>
          ) : (
            <span className="font-mono text-[11px] text-slate-400">
              Instant {formatShort}
            </span>
          )}
        </div>

        {/* Title & Tagline (consistent height across row neighbors) */}
        <div>
          <h3 className="font-bold text-lg text-slate-100 leading-snug">
            <button
              type="button"
              onClick={() => onQuickView(product)}
              className="text-left w-full truncate hover:text-emerald-400 focus-visible:outline-none focus-visible:text-emerald-400 transition-colors cursor-pointer"
            >
              {product.title}
            </button>
          </h3>
          <p className="text-xs text-slate-400 line-clamp-2 min-h-[2.45rem] mt-1 leading-relaxed">
            {product.tagline}
          </p>
        </div>

        {/* Item Count Breakdown */}
        <div className="py-2 px-3 rounded-lg bg-[#0a0e29]/70 border border-[rgba(30,58,138,0.3)] text-xs text-slate-300 font-mono flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
          <span className="truncate">{product.itemCount}</span>
        </div>

        {/* Footer Price & Buy Button */}
        <div className="pt-2 mt-auto flex items-center justify-between gap-2.5 border-t border-[rgba(30,58,138,0.3)]">
          <div className="min-w-0">
            <div className="text-[11px] text-slate-400">Price</div>
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-lg sm:text-xl font-extrabold text-white">
                ₦{product.priceNGN.toLocaleString()}
              </span>
              <span className="text-xs font-semibold text-slate-400">
                (${product.priceUSD.toFixed(2)})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onAddToCart(product)}
              title="Add to Cart"
              aria-label={`Add ${product.title} to cart`}
              className="min-w-11 min-h-11 flex items-center justify-center rounded-xl glass-button-secondary hover:border-[#1BA657] transition cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-slate-100" />
            </button>

            <button
              type="button"
              onClick={() => onBuyNow(product)}
              className="px-4 min-h-11 rounded-xl glass-button-primary font-bold text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 fill-white" />
              Buy Now
            </button>
          </div>
        </div>

      </div>

    </article>
  );
}
