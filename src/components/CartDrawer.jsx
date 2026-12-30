import React, { useState, useEffect } from "react";
import { X, Trash2, ShoppingBag, ArrowRight, ShieldCheck, Zap, Tag } from "lucide-react";
import { useAuth } from "../context/AuthContext";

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
  const [email, setEmail] = useState(currentUser?.email || "");
  const [emailError, setEmailError] = useState("");

  useEffect(() => {
    if (currentUser?.email) {
      setEmail(currentUser.email);
      setEmailError("");
    }
  }, [currentUser?.email]);

  if (!isOpen) return null;

  const isNewUser = !userLibrary || userLibrary.length === 0;
  const traderDnaItem = cartItems.find((item) => item.id === "jtg-trader-dna");

  const applyPromo = (e) => {
    e.preventDefault();
    const code = discountCode.trim().toUpperCase();
    if (code === "NEWYEAR") {
      if (!isNewUser) {
        setAppliedPromo("");
        setDiscountPercent(0);
        setPromoMessage("The NEWYEAR code is for new users only.");
        return;
      }
      if (!traderDnaItem) {
        setAppliedPromo("");
        setDiscountPercent(0);
        setPromoMessage("Add 'Trader DNA' to your cart to claim 100% off with NEWYEAR.");
        return;
      }
      setAppliedPromo("NEWYEAR");
      setDiscountPercent(0);
      setPromoMessage("NEWYEAR applied! Trader DNA is 100% FREE for new users.");
    } else if (code === "JTG10" || code === "BULL10") {
      setAppliedPromo(code);
      setDiscountPercent(10);
      setPromoMessage("10% discount applied.");
    } else if (code === "VIP20") {
      setAppliedPromo(code);
      setDiscountPercent(20);
      setPromoMessage("20% discount applied.");
    } else {
      setAppliedPromo("");
      setDiscountPercent(0);
      setPromoMessage("Invalid promo code.");
    }
  };

  const rawSubtotalNGN = cartItems.reduce((acc, item) => acc + item.priceNGN, 0);
  const rawSubtotalUSD = cartItems.reduce((acc, item) => acc + item.priceUSD, 0);

  const isNewYearActive = appliedPromo === "NEWYEAR" && isNewUser && Boolean(traderDnaItem);
  const discountNGN = isNewYearActive
    ? traderDnaItem.priceNGN
    : Math.round(rawSubtotalNGN * (discountPercent / 100));
  const discountUSD = isNewYearActive
    ? traderDnaItem.priceUSD
    : rawSubtotalUSD * (discountPercent / 100);

  const finalNGN = Math.max(0, Math.round(rawSubtotalNGN - discountNGN));
  const finalUSD = Math.max(0, rawSubtotalUSD - discountUSD);

  const formatPrice = (ngn, usd) => {
    return `₦${Math.round(ngn).toLocaleString()} ($${Number(usd).toFixed(2)})`;
  };

  const handlePaystackCheckout = (e) => {
    e.preventDefault();
    if (!currentUser?.email) {
      setEmailError("");
      onCheckoutCart({
        email: "",
        amountNGN: finalNGN,
        items: cartItems,
        promoCode: isNewYearActive ? "NEWYEAR" : appliedPromo
      });
      return;
    }
    setEmailError("");
    onCheckoutCart({
      email: currentUser.email,
      amountNGN: finalNGN,
      items: cartItems,
      promoCode: isNewYearActive ? "NEWYEAR" : appliedPromo
    });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-[#0a0e29] border-l border-[rgba(22,44,153,0.35)] shadow-2xl flex flex-col justify-between">
          
          {/* Header */}
          <div className="p-6 border-b border-[rgba(22,44,153,0.3)] bg-[#111633]/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#1BA657]" />
              <h2 className="text-lg font-extrabold text-white">Your Cart</h2>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#1BA657]/20 text-[#1BA657]">
                {cartItems.length}
              </span>
            </div>
            <button onClick={onClose} className="p-2 rounded-full text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {cartItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-[#111633] flex items-center justify-center border border-slate-700">
                  <ShoppingBag className="w-8 h-8 text-slate-500" />
                </div>
                <p className="text-slate-400 text-sm">Your cart is empty.</p>
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl glass-button-primary font-bold text-xs"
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
                      className="flex items-center gap-3 p-3 rounded-2xl bg-[#111633]/70 border border-[rgba(22,44,153,0.3)]"
                    >
                      <img
                        src={item.previews[0]?.url}
                        alt={item.title}
                        className="w-16 h-16 object-cover rounded-xl border border-slate-700/50"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-bold text-white truncate">{item.title}</h4>
                        <p className="text-[11px] text-slate-400 font-mono">{item.deviceBadge}</p>
                        <span className="text-xs font-extrabold text-[#1BA657]">
                          {formatPrice(item.priceNGN, item.priceUSD)}
                        </span>
                      </div>
                      <button
                        onClick={() => onRemoveFromCart(item.id)}
                        className="p-2 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Promo Code Form */}
                <form onSubmit={applyPromo} className="pt-3 border-t border-slate-800">
                  <label className="block text-xs font-semibold text-slate-400 mb-1 flex items-center gap-1">
                    <Tag className="w-3 h-3 text-[#FFB800]" /> Promo / Discount Code:
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. JTG10"
                      value={discountCode}
                      onChange={(e) => setDiscountCode(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-xl bg-[#111633] border border-slate-700 text-xs text-white uppercase focus:outline-none focus:border-[#1BA657]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-xl glass-button-secondary text-xs font-bold"
                    >
                      Apply
                    </button>
                  </div>
                  {promoMessage && (
                    <p className={`text-[11px] mt-1 ${discountPercent > 0 || isNewYearActive ? "text-emerald-400" : "text-amber-400"}`}>
                      {promoMessage}
                    </p>
                  )}
                </form>
              </>
            )}
          </div>

          {/* Footer Checkout Form */}
          {cartItems.length > 0 && (
            <form onSubmit={handlePaystackCheckout} className="p-6 border-t border-[rgba(22,44,153,0.3)] bg-[#111633]/80 space-y-4">
              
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
                  <span className="text-[#1BA657] text-lg">{formatPrice(finalNGN, finalUSD)}</span>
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
                    className="w-full px-3 py-2 rounded-xl bg-[#0a0e29] border border-[#1BA657]/50 text-xs text-emerald-300 font-mono focus:outline-none cursor-not-allowed"
                  />
                ) : (
                  <p className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 leading-relaxed">
                    Sign in with your unified JTG account (same email as JTG Journal & Ecosystem) to complete checkout and save this purchase to your Library.
                  </p>
                )}
                {emailError && <p className="text-xs text-rose-400 mt-1">{emailError}</p>}
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl glass-button-primary font-bold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-white" />
                {!currentUser?.email
                  ? "Sign In to Checkout"
                  : finalNGN === 0
                  ? "Claim Free Bundle"
                  : "Checkout Now"}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1BA657]" />
                <span>Secure Paystack checkout • Instant download</span>
              </div>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
