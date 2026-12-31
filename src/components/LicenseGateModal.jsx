import React, { useState, useEffect } from "react";
import { X, ShieldCheck, FileText, AlertTriangle, CheckCircle2, Lock, Tag } from "lucide-react";
import { evaluatePromoCode } from "../utils/promoHelper";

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

  if (!isOpen || !product) return null;

  const promoResult =
    allowPromoInput && appliedPromo
      ? evaluatePromoCode({ rawCode: appliedPromo, items: [product], isNewUser })
      : null;

  const finalNGN = promoResult?.valid ? promoResult.finalNGN : product.priceNGN;
  const finalUSD = promoResult?.valid ? promoResult.finalUSD : product.priceUSD;
  const activeCode = promoResult?.valid ? promoResult.appliedPromo : "";
  const isDiscounted = promoResult?.valid && finalNGN < product.priceNGN;

  const handleApplyPromo = (e) => {
    e.preventDefault();
    const res = evaluatePromoCode({ rawCode: promoInput, items: [product], isNewUser });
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

  const handleClose = () => {
    setAgreed(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="absolute inset-0" onClick={handleClose} />

      <div className="relative w-full max-w-lg bg-[#0a0e29] border border-[rgba(22,44,153,0.4)] rounded-3xl shadow-[0_0_60px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[rgba(22,44,153,0.3)] bg-[#111633]/60">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#1BA657]" />
            <h2 className="text-sm font-extrabold text-white uppercase tracking-wider">License Agreement</h2>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto max-h-[85vh]">

          {/* Product Banner */}
          <div className="p-3 rounded-xl bg-[#111633] border border-[rgba(27,166,87,0.3)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-5 h-5 text-[#FFB800] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{product.title}</p>
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <span className="text-[#1BA657] font-bold">
                    ₦{Number(finalNGN || 0).toLocaleString()} (${Number(finalUSD || 0).toFixed(2)})
                  </span>
                  {isDiscounted && (
                    <span className="text-slate-500 line-through">
                      ₦{Number(product.priceNGN || 0).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
            {activeCode && (
              <span className="px-2 py-0.5 rounded-md bg-[#1BA657]/20 text-[#1BA657] text-[10px] font-bold font-mono shrink-0">
                {activeCode}
              </span>
            )}
          </div>

          {/* Direct Buy Coupon Code Input (when buying without Cart) */}
          {allowPromoInput && (
            <form onSubmit={handleApplyPromo} className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                <Tag className="w-3 h-3 text-[#FFB800]" /> Have a coupon code? (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter code (e.g. NEWYEAR)"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-[#111633] border border-slate-700 text-xs text-white uppercase focus:outline-none focus:border-[#1BA657]"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl glass-button-secondary text-xs font-bold cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {promoMessage && (
                <p className={`text-[11px] ${promoValid ? "text-emerald-400" : "text-amber-400"}`}>
                  {promoMessage}
                </p>
              )}
            </form>
          )}

          {/* License Text Box */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> Terms & Conditions
            </p>
            <div className="max-h-44 overflow-y-auto p-4 rounded-xl bg-[#070a1e] border border-[rgba(22,44,153,0.3)] text-[11px] text-slate-300 leading-relaxed space-y-2.5 font-mono scrollbar-thin">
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
              <p className="text-slate-500 pt-2 border-t border-slate-800">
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

          {/* Checkbox Agreement */}
          <label className="flex items-start gap-3 cursor-pointer group" onClick={() => setAgreed((v) => !v)}>
            <div
              className={`w-5 h-5 rounded-md border-2 shrink-0 mt-0.5 flex items-center justify-center transition-all ${
                agreed
                  ? "bg-[#1BA657] border-[#1BA657]"
                  : "bg-transparent border-slate-600 group-hover:border-slate-400"
              }`}
            >
              {agreed && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
            </div>
            <span className="text-[11px] text-slate-300 leading-relaxed select-none">
              I agree to the{" "}
              <span className="text-[#1BA657] font-semibold">JTG Themes Personal Use License</span> and understand these files may not be shared or resold.
            </span>
          </label>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-1">
            <button
              onClick={handleClose}
              className="flex-1 py-2.5 rounded-xl border border-slate-700 text-xs font-semibold text-slate-400 hover:text-white hover:border-slate-500 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleAccept}
              disabled={!agreed}
              className={`flex-[2] py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                agreed
                  ? "glass-button-primary cursor-pointer"
                  : "bg-slate-800 text-slate-500 cursor-not-allowed opacity-50"
              }`}
            >
              <Lock className="w-4 h-4" />
              {finalNGN === 0 ? "Accept & Claim Free →" : "Proceed to Checkout →"}
            </button>
          </div>

          {/* Footer note */}
          <p className="text-center text-[10px] text-slate-500">
            © {new Date().getFullYear()} Johnad Traders Group • Personal Use License
          </p>
        </div>
      </div>
    </div>
  );
}
