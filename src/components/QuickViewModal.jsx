import React, { useState } from "react";
import { X, CheckCircle2, ChevronLeft, ChevronRight, Zap, ShoppingBag, ShieldCheck, FileText, HardDrive, Star } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function QuickViewModal({
  product,
  onClose,
  onBuyNow,
  onAddToCart
}) {
  const { currentUser } = useAuth();
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || "");
  const [emailError, setEmailError] = useState("");

  if (!product) return null;

  const handleCheckout = (e) => {
    e.preventDefault();
    if (!currentUser?.email) {
      setEmailError("");
      onBuyNow(product);
      return;
    }
    setEmailError("");
    onBuyNow(product, currentUser.email);
  };

  const currentPreview = product.previews[activeImageIndex] || product.previews[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-8 bg-black/80 backdrop-blur-md overflow-y-auto animate-fadeIn">
      
      {/* Modal Box */}
      <div className="relative w-full max-w-4xl bg-[#0a0e29] border border-[rgba(22,44,153,0.4)] rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[rgba(22,44,153,0.3)] bg-[#111633]/60">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#1BA657]/20 border border-[#1BA657]/40 text-[#1BA657]">
              {product.category}
            </span>
            <span className="text-xs text-slate-400 font-mono">ID: {product.id}</span>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Main Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 overflow-y-auto p-6 gap-6">
          
          {/* Left Column: Watermarked Preview Carousel */}
          <div className="flex flex-col gap-4">
            
            {/* Main Preview Container with Anti-Rip & Right-Click Lock */}
            <div
              className="relative w-full aspect-[4/3] rounded-2xl bg-[#070a1e] border border-[rgba(22,44,153,0.3)] overflow-hidden group select-none"
              onContextMenu={(e) => e.preventDefault()}
            >
              <img
                src={currentPreview.url}
                alt={currentPreview.title}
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
              <div className="absolute bottom-3 left-3 px-3 py-1 rounded-lg bg-black/75 backdrop-blur-md border border-slate-700/50 text-xs text-slate-200 font-medium">
                {currentPreview.type || "Device Mockup"}
              </div>

              {/* Navigation Arrows */}
              {product.previews.length > 1 && (
                <>
                  <button
                    onClick={() => setActiveImageIndex((prev) => (prev === 0 ? product.previews.length - 1 : prev - 1))}
                    className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 text-white hover:bg-[#1BA657] transition"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setActiveImageIndex((prev) => (prev === product.previews.length - 1 ? 0 : prev + 1))}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 text-white hover:bg-[#1BA657] transition"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnail Selectors */}
            {product.previews.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {product.previews.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-20 aspect-[4/3] rounded-xl overflow-hidden border-2 transition ${
                      activeImageIndex === idx ? "border-[#1BA657] scale-105" : "border-slate-800 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img src={img.url} alt="" draggable={false} className="w-full h-full object-cover no-rip pointer-events-none select-none" />
                  </button>
                ))}
              </div>
            )}

            {/* Specs Summary Box */}
            <div className="p-4 rounded-xl bg-[#111633]/60 border border-[rgba(22,44,153,0.3)] space-y-2 text-xs text-slate-300">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <HardDrive className="w-3.5 h-3.5 text-[#1BA657]" /> File Size:
                </span>
                <span className="font-mono font-medium text-white">{product.downloadSize}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-400">
                  <FileText className="w-3.5 h-3.5 text-[#FFB800]" /> Format:
                </span>
                <span className="font-mono font-medium text-slate-200">{product.fileFormat}</span>
              </div>
            </div>

          </div>

          {/* Right Column: Information & Checkout Form */}
          <div className="flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-2xl font-black text-white">{product.title}</h2>
                <div className="flex items-center gap-1 text-amber-400 font-bold text-sm">
                  <Star className="w-4 h-4 fill-amber-400" />
                  <span>{product.reviewsCount > 0 ? `${product.rating} (${product.reviewsCount})` : "New"}</span>
                </div>
              </div>

              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                {product.tagline}
              </p>

              {/* Price Banner */}
              <div className="my-4 p-4 rounded-2xl bg-gradient-to-r from-[#111633] to-[#162c99]/30 border border-[#162c99]/50 flex items-center justify-between">
                <div>
                  <span className="text-xs text-slate-400 block">Price</span>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-2xl font-black text-white">
                      ₦{product.priceNGN.toLocaleString()}
                    </span>
                    <span className="text-sm font-semibold text-slate-400">
                      (${product.priceUSD.toFixed(2)})
                    </span>
                    {product.originalPriceNGN && (
                      <span className="text-xs text-slate-500 line-through ml-2">
                        ₦{product.originalPriceNGN.toLocaleString()} (${(product.originalPriceNGN / 780).toFixed(2)})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Included Items Checklist */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                  What's Included ({product.itemCount}):
                </h4>
                <ul className="space-y-2 text-xs text-slate-200">
                  {product.includedAssets.map((asset, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#1BA657] shrink-0 mt-0.5" />
                      <span>{asset}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Email Checkout Section */}
            <form onSubmit={handleCheckout} className="space-y-3 pt-4 border-t border-[rgba(22,44,153,0.3)]">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  JTG Account Delivery Email:
                </label>
                {currentUser?.email ? (
                  <input
                    type="email"
                    readOnly
                    value={currentUser.email}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#111633] border border-[#1BA657]/50 text-sm text-emerald-300 font-mono focus:outline-none cursor-not-allowed"
                  />
                ) : (
                  <p className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
                    Sign in with your unified JTG account to buy and save this purchase to your Library.
                  </p>
                )}
                {emailError && <p className="text-xs text-rose-400 mt-1">{emailError}</p>}
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product);
                    onClose();
                  }}
                  className="flex-1 py-3 rounded-xl glass-button-secondary font-bold text-xs flex items-center justify-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4 text-[#1BA657]" />
                  Add to Cart
                </button>

                <button
                  type="submit"
                  className="flex-[2] py-3 rounded-xl glass-button-primary font-bold text-sm flex items-center justify-center gap-2"
                >
                  <Zap className="w-4 h-4 fill-white" />
                  {currentUser?.email ? "Buy Now" : "Sign In to Buy"}
                </button>
              </div>

              <div className="flex items-center justify-center gap-2 text-[11px] text-slate-400 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1BA657]" />
                <span>Secure Paystack checkout • Instant download</span>
              </div>
            </form>

          </div>

        </div>

      </div>

    </div>
  );
}
