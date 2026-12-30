import React from "react";
import { Eye, ShoppingBag, Zap, Star, Download, Layers } from "lucide-react";

export default function ProductCard({
  product,
  onQuickView,
  onBuyNow,
  onAddToCart
}) {

  const mainPreview = product.previews[0]?.url || "";

  return (
    <div className="group relative flex flex-col rounded-2xl glass-card overflow-hidden transition-all duration-300">
      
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
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100 no-rip pointer-events-none"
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

        {/* Invisible Click / Drag Shield Layer */}
        <div
          className="absolute inset-0 bg-transparent z-10 pointer-events-auto cursor-pointer"
          onContextMenu={(e) => e.preventDefault()}
          onClick={() => onQuickView(product)}
        />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between pointer-events-none">
          {product.isFeatured ? (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wide bg-[#FFB800] text-black shadow-[0_0_12px_rgba(255,184,0,0.6)] flex items-center gap-1">
              <Zap className="w-3 h-3 fill-black" />
              {product.badgeText || "Featured"}
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#111633]/80 border border-[rgba(22,44,153,0.4)] text-slate-300 backdrop-blur-md">
              {product.category}
            </span>
          )}

          <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#0a0e29]/90 border border-[#162c99]/50 text-slate-200 backdrop-blur-md flex items-center gap-1">
            <Layers className="w-3 h-3 text-[#1BA657]" />
            {product.deviceBadge}
          </span>
        </div>

        {/* Hover Quick Action Buttons */}
        <div className="absolute inset-0 z-20 bg-gradient-to-t from-[#0a0e29] via-[#0a0e29]/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3 p-4">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(product);
            }}
            className="px-4 py-2.5 rounded-xl glass-button-secondary font-semibold text-xs flex items-center gap-2 shadow-lg cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[#1BA657]" />
            Quick Preview
          </button>
        </div>

      </div>

      {/* Card Body */}
      <div className="flex flex-col flex-1 p-5 space-y-3">
        
        {/* Rating & Downloads */}
        <div className="flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1 text-amber-400 font-semibold">
            <Star className="w-3.5 h-3.5 fill-amber-400" />
            {product.reviewsCount > 0 ? (
              <>
                <span>{product.rating}</span>
                <span className="text-slate-500 font-normal">({product.reviewsCount})</span>
              </>
            ) : (
              <span className="text-slate-400 font-medium">New</span>
            )}
          </div>
          <div className="flex items-center gap-1 text-slate-400">
            <Download className="w-3 h-3 text-slate-500" />
            <span>{product.downloads} downloads</span>
          </div>
        </div>

        {/* Title & Tagline */}
        <div>
          <h3
            onClick={() => onQuickView(product)}
            className="font-bold text-lg text-slate-100 group-hover:text-[#1BA657] transition-colors cursor-pointer line-clamp-1"
          >
            {product.title}
          </h3>
          <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
            {product.tagline}
          </p>
        </div>

        {/* Item Count Breakdown */}
        <div className="py-2 px-3 rounded-lg bg-[#0a0e29]/60 border border-[rgba(22,44,153,0.25)] text-xs text-slate-300 font-mono flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#1BA657]" />
          <span className="truncate">{product.itemCount}</span>
        </div>

        {/* Footer Price & Buy Button */}
        <div className="pt-2 mt-auto flex items-center justify-between gap-3 border-t border-[rgba(22,44,153,0.3)]">
          <div>
            <div className="text-xs text-slate-400">Price</div>
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-xl font-extrabold text-white">
                ₦{product.priceNGN.toLocaleString()}
              </span>
              <span className="text-xs font-semibold text-slate-400">
                (${product.priceUSD.toFixed(2)})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onAddToCart(product)}
              title="Add to Cart"
              className="p-2.5 rounded-xl glass-button-secondary hover:border-[#1BA657] transition"
            >
              <ShoppingBag className="w-4 h-4 text-slate-200" />
            </button>

            <button
              onClick={() => onBuyNow(product)}
              className="px-4 py-2.5 rounded-xl glass-button-primary font-bold text-xs flex items-center gap-1.5 shadow-[0_0_15px_rgba(27,166,87,0.3)]"
            >
              <Zap className="w-3.5 h-3.5 fill-white" />
              Buy Now
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
