import React, { useState, useEffect } from "react";
import { X, CheckCircle2, ChevronLeft, ChevronRight, Zap, ShoppingBag, ShieldCheck, FileText, HardDrive, Star } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useDialogA11y } from "../hooks/useDialogA11y";
import { usePresence } from "../hooks/usePresence";

export default function QuickViewModal({
  product,
  onClose,
  onBuyNow,
  onAddToCart
}) {
  const { currentUser } = useAuth();
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [cachedProduct, setCachedProduct] = useState(product);

  useEffect(() => {
    if (product) {
      setCachedProduct(product);
      setActiveImageIndex(0);
    }
  }, [product]);

  const { shouldRender, state } = usePresence(Boolean(product), 210);
  const dialogRef = useDialogA11y(Boolean(product), onClose);

  if (!shouldRender || !cachedProduct) return null;
  const activeProduct = product || cachedProduct;

  const handleCheckout = (e) => {
    e.preventDefault();
    onBuyNow(activeProduct, currentUser?.email || "");
  };

  const currentPreview = activeProduct.previews[activeImageIndex] || activeProduct.previews[0];
  const computedOriginalUSD =
    activeProduct.originalPriceUSD ||
    (activeProduct.originalPriceNGN && activeProduct.priceNGN > 0
      ? Number((activeProduct.originalPriceNGN * (activeProduct.priceUSD / activeProduct.priceNGN)).toFixed(2))
      : null);

  return (
    <div
      data-state={state}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 md:p-8 bg-black/80 backdrop-blur-md overflow-y-auto overlay-backdrop"
    >
      <div className="fixed inset-0" onClick={onClose} />

      {/* Modal Box */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quickview-title"
        data-state={state}
        tabIndex={-1}
        className="relative w-full max-w-4xl bg-[#0a0e29] border border-[rgba(30,58,138,0.45)] rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col max-h-[90vh] focus:outline-none dialog-panel"
      >
        
        {/* Top Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[rgba(30,58,138,0.35)] bg-[#111633]/70">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#127A3E]/30 border border-[#1BA657]/50 text-emerald-300 shrink-0">
              {activeProduct.category}
            </span>
            <span className="text-xs text-slate-400 font-mono truncate">ID: {activeProduct.id}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="min-w-11 min-h-11 flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Main Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 overflow-y-auto p-4 sm:p-6 gap-6">
          
          {/* Left Column: Watermarked Preview Carousel */}
          <div className="flex flex-col gap-4">
            
            {/* Main Preview Container with Anti-Rip & Right-Click Lock */}
            <div
              className="relative w-full aspect-[4/3] rounded-2xl bg-[#070a1e] border border-[rgba(30,58,138,0.35)] overflow-hidden group select-none"
              onContextMenu={(e) => e.preventDefault()}
            >
              <img
                src={currentPreview.url}
                alt={currentPreview.title || activeProduct.title}
                draggable={false}
                className="w-full h-full object-cover transition-all duration-300 no-rip pointer-events-none"
              />

              {/* Watermark Pattern Overlay */}
              <div className="absolute inset-0 watermark-overlay pointer-events-none flex flex-col items-center justify-center gap-2">
                <span className="watermark-text text-white/35 text-sm font-extrabold rotate-[-15deg] uppercase">
                  JTG THEMES • PREVIEW
                </span>
                <span className="watermark-text text-white/20 text-xs font-mono rotate-[-15deg]">
                  BUY TO DOWNLOAD ORIGINAL FILE
                </span>
              </div>

              {/* Mockup Type Tag */}
              <div className="absolute bottom-3 left-3 px-3 py-1 rounded-lg bg-black/80 backdrop-blur-md border border-slate-700/60 text-xs text-slate-200 font-medium">
                {currentPreview.type || "Device Mockup"}
              </div>

              {/* Navigation Arrows */}
              {activeProduct.previews.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous preview"
                    onClick={() => setActiveImageIndex((prev) => (prev === 0 ? activeProduct.previews.length - 1 : prev - 1))}
                    className="absolute left-2 top-1/2 -translate-y-1/2 min-w-11 min-h-11 flex items-center justify-center rounded-full bg-black/65 text-white hover:bg-[#127A3E] transition cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next preview"
                    onClick={() => setActiveImageIndex((prev) => (prev === activeProduct.previews.length - 1 ? 0 : prev + 1))}
                    className="absolute right-2 top-1/2 -translate-y-1/2 min-w-11 min-h-11 flex items-center justify-center rounded-full bg-black/65 text-white hover:bg-[#127A3E] transition cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Selectors */}
            {activeProduct.previews.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {activeProduct.previews.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`View preview ${idx + 1}`}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-20 aspect-[4/3] rounded-xl overflow-hidden border-2 transition cursor-pointer ${
                      activeImageIndex === idx ? "border-[#1BA657]" : "border-slate-800 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img.url} alt="" draggable={false} className="w-full h-full object-cover no-rip pointer-events-none select-none" />
                  </button>
                ))}
              </div>
            )}

            {/* Specs Summary Box */}
            <div className="p-4 rounded-xl bg-[#111633]/65 border border-[rgba(30,58,138,0.35)] space-y-2 text-xs text-slate-300">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <HardDrive className="w-3.5 h-3.5 text-emerald-400" /> File Size:
                </span>
                <span className="font-mono font-medium text-white">{activeProduct.downloadSize}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <FileText className="w-3.5 h-3.5 text-[#FFB800]" /> Format:
                </span>
                <span className="font-mono font-medium text-slate-200">{activeProduct.fileFormat}</span>
              </div>
            </div>

          </div>

          {/* Right Column: Information & Checkout Form */}
          <div className="flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 id="quickview-title" className="text-xl sm:text-2xl font-black text-white">{activeProduct.title}</h2>
                <div className="flex items-center gap-1 text-amber-400 font-bold text-sm shrink-0">
                  <Star className="w-4 h-4 fill-amber-400" />
                  <span>{activeProduct.reviewsCount > 0 ? `${activeProduct.rating} (${activeProduct.reviewsCount})` : "New"}</span>
                </div>
              </div>

              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                {activeProduct.tagline}
              </p>

              {/* Price Banner */}
              <div className="my-4 p-4 rounded-2xl bg-gradient-to-r from-[#111633] to-[#162c99]/30 border border-[#1e3a8a]/50 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 block">Price</span>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-2xl font-black text-white">
                      ₦{activeProduct.priceNGN.toLocaleString()}
                    </span>
                    <span className="text-sm font-semibold text-slate-300">
                      (${activeProduct.priceUSD.toFixed(2)})
                    </span>
                    {activeProduct.originalPriceNGN && (
                      <span className="text-xs text-slate-400 line-through ml-2">
                        ₦{activeProduct.originalPriceNGN.toLocaleString()}
                        {computedOriginalUSD ? ` ($${computedOriginalUSD.toFixed(2)})` : ""}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Included Items Checklist */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  What&apos;s Included ({activeProduct.itemCount}):
                </h3>
                <ul className="space-y-2 text-xs text-slate-200">
                  {activeProduct.includedAssets.map((asset, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{asset}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Email Checkout Section */}
            <form onSubmit={handleCheckout} className="space-y-3 pt-4 border-t border-[rgba(30,58,138,0.35)]">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  JTG Account Delivery Email:
                </label>
                {currentUser?.email ? (
                  <input
                    type="email"
                    readOnly
                    value={currentUser.email}
                    className="w-full px-4 min-h-11 rounded-xl bg-[#111633] border border-[#1BA657]/50 text-sm text-emerald-300 font-mono focus:outline-none cursor-not-allowed"
                  />
                ) : (
                  <p className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
                    Sign in with your unified JTG account to buy and save this purchase to your Library.
                  </p>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(activeProduct);
                    onClose();
                  }}
                  className="flex-1 min-h-12 rounded-xl glass-button-secondary font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-emerald-400" />
                  Add to Cart
                </button>

                <button
                  type="submit"
                  className="flex-[2] min-h-12 rounded-xl glass-button-primary font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="w-4 h-4 fill-white" />
                  {currentUser?.email ? "Buy Now" : "Sign In to Buy"}
                </button>
              </div>

              <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Secure Paystack checkout • Instant download</span>
              </div>
            </form>

          </div>

        </div>

      </div>

    </div>
  );
}
