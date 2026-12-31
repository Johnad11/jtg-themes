import React, { useState, useEffect } from "react";
import { X, Trash2, ShoppingBag, ShieldCheck, Zap, Tag } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { evaluatePromoCode } from "../utils/promoHelper";
import { useDialogA11y } from "../hooks/useDialogA11y";
import { usePresence } from "../hooks/usePresence";

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  onRemoveFromCart,
  onClearCart,
  onCheckoutCart
}) {
  const { currentUser, userLibrary } = useAuth();
  const [discountCode, setDiscountCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [appliedPromo, setAppliedPromo] = useState("");
  const [promoMessage, setPromoMessage] = useState("");
  const [emailError, setEmailError] = useState("");

  const { shouldRender, state } = usePresence(isOpen, 260);
  const dialogRef = useDialogA11y(isOpen, onClose);

  useEffect(() => {
    if (currentUser?.email) {
      setEmailError("");
    }
  }, [currentUser?.email]);

  if (!shouldRender) return null;

  const isNewUser = !userLibrary || userLibrary.length === 0;
  const rawSubtotalNGN = cartItems.reduce((acc, item) => acc + item.priceNGN, 0);
  const rawSubtotalUSD = cartItems.reduce((acc, item) => acc + item.priceUSD, 0);

  const activeEval = appliedPromo
    ? evaluatePromoCode({ rawCode: appliedPromo, items: cartItems, isNewUser })
    : null;
  const isNewYearActive = Boolean(activeEval?.valid && activeEval.appliedPromo === "NEWYEAR");
  const discountNGN = activeEval?.valid ? activeEval.discountNGN : 0;
  const discountUSD = activeEval?.valid ? activeEval.discountUSD : 0;
  const finalNGN = activeEval?.valid ? activeEval.finalNGN : rawSubtotalNGN;
  const finalUSD = activeEval?.valid ? activeEval.finalUSD : rawSubtotalUSD;

  const applyPromo = (e) => {
    e.preventDefault();
    const res = evaluatePromoCode({ rawCode: discountCode, items: cartItems, isNewUser });
    setAppliedPromo(res.appliedPromo);
    setDiscountPercent(res.discountPercent);
    setPromoMessage(res.message);
  };

  const formatPrice = (ngn, usd) => {
    return `₦${Math.round(ngn).toLocaleString()} ($${Number(usd).toFixed(2)})`;
  };

  const handlePaystackCheckout = (e) => {
    e.preventDefault();
    setEmailError("");
    onCheckoutCart({
      email: currentUser?.email || "",
      amountNGN: finalNGN,
      items: cartItems,
      promoCode: isNewYearActive ? "NEWYEAR" : appliedPromo
    });
  };

  return (
    <div
      data-state={state}
      className="fixed inset-0 z-50 overflow-hidden bg-black/75 backdrop-blur-sm overlay-backdrop"
    >
      <div className="absolute inset-0" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 max-w-full w-full sm:w-auto flex justify-end pl-0 sm:pl-10">
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-drawer-title"
          data-state={state}
          tabIndex={-1}
          className="w-full sm:w-screen sm:max-w-md bg-[#0a0e29] border-l border-[rgba(30,58,138,0.4)] shadow-2xl flex flex-col justify-between focus:outline-none drawer-panel"
        >
          
          {/* Header */}
          <div className="p-4 sm:p-6 border-b border-[rgba(30,58,138,0.35)] bg-[#111633]/70 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-emerald-400" />
              <h2 id="cart-drawer-title" className="text-lg font-extrabold text-white">Your Cart</h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#127A3E]/30 text-emerald-300">
                {cartItems.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {cartItems.length > 1 && onClearCart && (
                <button
                  type="button"
                  onClick={() => {
                    onClearCart();
                    setAppliedPromo("");
                    setDiscountCode("");
                    setDiscountPercent(0);
                    setPromoMessage("");
                  }}
                  className="px-2.5 min-h-11 rounded-lg text-xs font-semibold text-rose-300 hover:text-rose-200 hover:bg-rose-500/10 transition cursor-pointer"
                >
                  Clear Cart
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close cart"
                className="min-w-11 min-h-11 flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Cart Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {cartItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-[#111633] flex items-center justify-center border border-slate-700">
                  <ShoppingBag className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-slate-300 text-sm">Your cart is empty.</p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 min-h-11 rounded-xl glass-button-primary font-bold text-xs cursor-pointer"
                >
                  Browse Store
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-[#111633]/75 border border-[rgba(30,58,138,0.35)]"
                    >
                      <img
                        src={item.previews[0]?.url}
                        alt={item.title}
                        className="w-16 h-16 object-cover rounded-xl border border-slate-700/50 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="text-xs font-bold text-white truncate">{item.title}</h3>
                        <p className="text-[11px] text-slate-400 font-mono">{item.deviceBadge}</p>
                        <span className="text-xs font-extrabold text-emerald-400">
                          {formatPrice(item.priceNGN, item.priceUSD)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveFromCart(item.id)}
                        aria-label={`Remove ${item.title} from cart`}
                        className="min-w-11 min-h-11 flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Promo Code Form */}
                <form onSubmit={applyPromo} className="pt-3 border-t border-slate-800">
                  <label htmlFor="cart-promo-input" className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1">
                    <Tag className="w-3 h-3 text-[#FFB800]" /> Promo / Discount Code:
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="cart-promo-input"
                      type="text"
                      placeholder="e.g. JTG10"
                      value={discountCode}
                      onChange={(e) => setDiscountCode(e.target.value)}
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
                    <p className={`text-[11px] mt-1.5 ${discountPercent > 0 || isNewYearActive ? "text-emerald-400" : "text-amber-300"}`}>
                      {promoMessage}
                    </p>
                  )}
                </form>
              </>
            )}
          </div>

          {/* Footer Checkout Form */}
          {cartItems.length > 0 && (
            <form
              onSubmit={handlePaystackCheckout}
              className="p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[rgba(30,58,138,0.35)] bg-[#111633]/85 space-y-4"
            >
              
              <div className="space-y-1 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Subtotal:</span>
                  <span>{formatPrice(rawSubtotalNGN, rawSubtotalUSD)}</span>
                </div>
                {(discountPercent > 0 || isNewYearActive) && (
                  <div className="flex justify-between text-emerald-400 font-medium">
                    <span>
                      {isNewYearActive ? "NEWYEAR (Trader DNA 100% Off):" : `Discount (${discountPercent}%):`}
                    </span>
                    <span>-{formatPrice(discountNGN, discountUSD)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-extrabold text-white pt-2 border-t border-slate-800">
                  <span>Total Amount:</span>
                  <span className="text-emerald-400 text-lg">{formatPrice(finalNGN, finalUSD)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  JTG Account Delivery Email:
                </label>
                {currentUser?.email ? (
                  <input
                    type="email"
                    readOnly
                    value={currentUser.email}
                    className="w-full px-3 min-h-11 rounded-xl bg-[#0a0e29] border border-[#1BA657]/50 text-xs text-emerald-300 font-mono focus:outline-none cursor-not-allowed"
                  />
                ) : (
                  <p className="px-3 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 leading-relaxed">
                    Sign in with your unified JTG account (same email as JTG Journal &amp; Ecosystem) to complete checkout and save this purchase to your Library.
                  </p>
                )}
                {emailError && <p className="text-xs text-rose-400 mt-1">{emailError}</p>}
              </div>

              <button
                type="submit"
                className="w-full min-h-12 rounded-xl glass-button-primary font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-white" />
                {!currentUser?.email
                  ? "Sign In to Checkout"
                  : finalNGN === 0
                  ? "Claim Free Bundle"
                  : "Checkout Now"}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Secure Paystack checkout • Instant download</span>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
