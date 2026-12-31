import React, { useState, useEffect, useCallback } from "react";
import { X, ShieldCheck, FileText, AlertTriangle, Check, Lock, Tag } from "lucide-react";
import { evaluatePromoCode } from "../utils/promoHelper";
import { useDialogA11y } from "../hooks/useDialogA11y";
import { usePresence } from "../hooks/usePresence";

export default function LicenseGateModal({
  isOpen,
  onClose,
  onAccept,
  product,
  allowPromoInput = false,
  isNewUser = false
}) {
  const [agreed, setAgreed] = useState(false);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState("");
  const [promoMessage, setPromoMessage] = useState("");
  const [promoValid, setPromoValid] = useState(false);

  // Reset promo and agreement whenever modal opens for a new item
  useEffect(() => {
    if (isOpen) {
      setAgreed(false);
      setPromoInput("");
      setAppliedPromo("");
      setPromoMessage("");
      setPromoValid(false);
    }
  }, [isOpen, product?.id]);

  const handleClose = useCallback(() => {
    setAgreed(false);
    onClose();
  }, [onClose]);

  const [cachedProduct, setCachedProduct] = useState(product);
  useEffect(() => {
    if (product) setCachedProduct(product);
  }, [product]);

  const activeIsOpen = Boolean(isOpen && product);
  const { shouldRender, state } = usePresence(activeIsOpen, 210);
  const dialogRef = useDialogA11y(activeIsOpen, handleClose);

  if (!shouldRender || !cachedProduct) return null;
  const activeProduct = product || cachedProduct;

  const promoResult =
    allowPromoInput && appliedPromo
      ? evaluatePromoCode({ rawCode: appliedPromo, items: [activeProduct], isNewUser })
      : null;

  const finalNGN = promoResult?.valid ? promoResult.finalNGN : activeProduct.priceNGN;
  const finalUSD = promoResult?.valid ? promoResult.finalUSD : activeProduct.priceUSD;
  const activeCode = promoResult?.valid ? promoResult.appliedPromo : "";
  const isDiscounted = promoResult?.valid && finalNGN < activeProduct.priceNGN;

  const handleApplyPromo = (e) => {
    e.preventDefault();
    const res = evaluatePromoCode({ rawCode: promoInput, items: [activeProduct], isNewUser });
    setAppliedPromo(res.appliedPromo);
    setPromoMessage(res.message);
    setPromoValid(res.valid);
  };

  const handleAccept = () => {
    if (!agreed) return;
    setAgreed(false);
    onAccept({
      promoCode: activeCode,
      finalNGN,
      finalUSD,
    });
  };

  return (
    <div
      data-state={state}
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overlay-backdrop"
    >
      <div className="absolute inset-0" onClick={handleClose} />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="license-modal-title"
        data-state={state}
        tabIndex={-1}
        className="relative w-full max-w-lg bg-[#0a0e29] border border-[rgba(30,58,138,0.45)] rounded-3xl shadow-[0_0_60px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col focus:outline-none dialog-panel"
      >

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[rgba(30,58,138,0.35)] bg-[#111633]/70">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 id="license-modal-title" className="text-sm font-extrabold text-white uppercase tracking-wider">
              License Agreement
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close license agreement"
            className="min-w-11 min-h-11 flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto max-h-[85vh]">

          {/* Product Banner */}
          <div className="p-3 rounded-xl bg-[#111633] border border-[rgba(27,166,87,0.35)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-5 h-5 text-[#FFB800] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{activeProduct.title}</p>
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <span className="text-emerald-400 font-bold">
                    ₦{Number(finalNGN || 0).toLocaleString()} (${Number(finalUSD || 0).toFixed(2)})
                  </span>
                  {isDiscounted && (
                    <span className="text-slate-400 line-through">
                      ₦{Number(activeProduct.priceNGN || 0).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {activeCode && (
              <span className="px-2 py-0.5 rounded-md bg-[#127A3E]/30 text-emerald-300 text-[10px] font-bold font-mono shrink-0">
                {activeCode}
              </span>
            )}
          </div>

          {/* Direct Buy Coupon Code Input (when buying without Cart) */}
          {allowPromoInput && (
            <form onSubmit={handleApplyPromo} className="space-y-1.5">
              <label htmlFor="license-promo-input" className="block text-[11px] font-semibold text-slate-300 flex items-center gap-1">
                <Tag className="w-3 h-3 text-[#FFB800]" /> Have a coupon code? (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  id="license-promo-input"
                  type="text"
                  placeholder={isNewUser ? "Enter code (e.g. NEWYEAR)" : "Enter promo code"}
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  className="flex-1 px-3 min-h-11 rounded-xl bg-[#111633] border border-slate-700 text-xs text-white uppercase focus:outline-none focus:border-[#1BA657]"
                />
                <button
                  type="submit"
                  className="px-4 min-h-11 rounded-xl glass-button-secondary text-xs font-bold cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {promoMessage && (
                <p className={`text-[11px] ${promoValid ? "text-emerald-400" : "text-amber-300"}`}>
                  {promoMessage}
                </p>
              )}
            </form>
          )}

          {/* License Text Box */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> Terms &amp; Conditions
            </p>
            <div className="max-h-40 overflow-y-auto p-3.5 sm:p-4 rounded-xl bg-[#070a1e] border border-[rgba(30,58,138,0.35)] text-[11px] text-slate-300 leading-relaxed space-y-2.5 font-mono scrollbar-thin">
              <p className="text-[#FFB800] font-bold text-xs">PERSONAL USE LICENSE — JTG THEMES (JOHNAD TRADERS GROUP)</p>
              <p>By purchasing or downloading this item, you agree to these terms:</p>
              <p>
                <span className="text-white font-bold">1. PERSONAL USE ONLY: </span>
                Files are licensed strictly for your own personal devices (phones, tablets, and computers). Commercial resale or public distribution is not permitted.
              </p>
              <p>
                <span className="text-white font-bold">2. NO SHARING OR RESELLING: </span>
                You may not share, forward, upload, resell, or give away these files (free or paid) to anyone else, including group chats, websites, or social media.
              </p>
              <p>
                <span className="text-white font-bold">3. COPYRIGHT PROTECTION: </span>
                All artwork, icons, and themes remain the intellectual property of Johnad Traders Group. Unauthorized redistribution infringes copyright and will result in account suspension and legal action.
              </p>
              <p>
                <span className="text-white font-bold">4. PURCHASE TRACKING: </span>
                Orders and downloads are tied to your JTG account and order reference for license verification.
              </p>
              <p>
                <span className="text-white font-bold">5. DOWNLOAD LIMIT: </span>
                Each purchase allows up to 5 downloads. Links expire shortly after generation and cannot be shared.
              </p>
              <p className="text-slate-400 pt-2 border-t border-slate-800">
                © {new Date().getFullYear()} Johnad Traders Group. All rights reserved. JTG Themes is a subsidiary of Johnad Traders Group.
              </p>
            </div>
          </div>

          {/* Warning Banner */}
          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-amber-200 leading-relaxed">
              This item is licensed for your personal use only. Sharing or reselling purchased files (free or paid) violates Johnad Traders Group copyright.
            </p>
          </div>

          {/* Accessible Native Checkbox Agreement */}
          <label className="flex items-start gap-3 cursor-pointer group min-h-11 py-1">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="sr-only peer"
            />
            <span
              aria-hidden="true"
              className={`w-6 h-6 rounded-md border-2 shrink-0 flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#1BA657] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[#0a0e29] ${
                agreed
                  ? "bg-[#127A3E] border-[#1BA657] text-white"
                  : "bg-transparent border-slate-500 group-hover:border-slate-300 text-transparent"
              }`}
            >
              <Check className="w-4 h-4 stroke-[3]" />
            </span>
            <span className="text-xs text-slate-200 leading-relaxed select-none">
              I agree to the{" "}
              <span className="text-emerald-400 font-semibold">JTG Themes Personal Use License</span> and understand these files may not be shared or resold.
            </span>
          </label>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 min-h-11 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white hover:border-slate-500 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAccept}
              disabled={!agreed}
              className={`flex-[2] min-h-11 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                agreed
                  ? "glass-button-primary cursor-pointer"
                  : "bg-slate-800 text-slate-400 cursor-not-allowed opacity-60"
              }`}
            >
              <Lock className="w-4 h-4" />
              {finalNGN === 0 ? "Accept & Claim Free →" : "Proceed to Checkout →"}
            </button>
          </div>

          <p className="text-center text-[11px] text-slate-400">
            © {new Date().getFullYear()} Johnad Traders Group • Personal Use License
          </p>
        </div>
      </div>
    </div>
  );
}
