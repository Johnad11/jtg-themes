import React, { useState } from "react";
import { Search, ShoppingBag, Currency, Sparkles, X, Filter } from "lucide-react";

export default function Navbar({
  searchQuery,
  setSearchQuery,
  currency,
  setCurrency,
  cartCount,
  onOpenCart,
  selectedCategory,
  setSelectedCategory,
  onResetFilters
}) {
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-[rgba(22,44,153,0.35)] bg-[#0a0e29]/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          
          {/* Brand Logo */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={onResetFilters}>
            <div className="relative flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-tr from-[#1BA657] via-[#0d6e37] to-[#22c55e] p-[1px] shadow-[0_0_20px_rgba(27,166,87,0.4)]">
              <div className="w-full h-full bg-[#0a0e29] rounded-[11px] flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-[#1BA657] animate-pulse" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-2xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-[#1BA657] bg-clip-text text-transparent">
                  JTG
                </span>
                <span className="font-light text-2xl tracking-wide text-slate-300">
                  Themes
                </span>
              </div>
              <p className="text-[10px] uppercase tracking-widest text-[#FFB800] font-semibold -mt-1">
                Digital Storefront
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <div className="flex-1 max-w-md hidden md:block relative">
            <div className={`relative flex items-center transition-all duration-300 rounded-xl bg-[#111633]/80 border ${
              isSearchFocused ? 'border-[#1BA657] shadow-[0_0_15px_rgba(27,166,87,0.3)]' : 'border-[#162c99]/40'
            }`}>
              <Search className="w-5 h-5 text-slate-400 ml-3.5" />
              <input
                type="text"
                placeholder="Search FX, Crypto, Finance themes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                className="w-full py-2.5 pl-3 pr-9 bg-transparent text-sm text-slate-100 placeholder-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 p-0.5 rounded-full hover:bg-slate-700/50 text-slate-400 hover:text-white transition"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-3 sm:gap-4">
            
            {/* Currency Switcher Toggle */}
            <div className="flex items-center p-1 rounded-xl bg-[#111633] border border-[rgba(22,44,153,0.3)] text-xs font-semibold">
              <button
                onClick={() => setCurrency("NGN")}
                className={`px-2.5 py-1.5 rounded-lg transition-all ${
                  currency === "NGN"
                    ? "bg-[#1BA657] text-white shadow-[0_0_10px_rgba(27,166,87,0.4)]"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                ₦ NGN
              </button>
              <button
                onClick={() => setCurrency("USD")}
                className={`px-2.5 py-1.5 rounded-lg transition-all ${
                  currency === "USD"
                    ? "bg-[#1BA657] text-white shadow-[0_0_10px_rgba(27,166,87,0.4)]"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                $ USD
              </button>
            </div>

            {/* Cart Drawer Trigger */}
            <button
              onClick={onOpenCart}
              className="relative flex items-center gap-2 px-3.5 py-2.5 rounded-xl glass-button-secondary font-medium text-sm transition group"
            >
              <ShoppingBag className="w-5 h-5 text-[#1BA657] group-hover:scale-110 transition-transform" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="flex items-center justify-center w-5 h-5 text-xs font-bold text-black bg-[#FFB800] rounded-full shadow-[0_0_10px_rgba(255,184,0,0.6)] animate-bounce">
                  {cartCount}
                </span>
              )}
            </button>
          </div>

        </div>

        {/* Mobile Search Input */}
        <div className="pb-3 md:hidden">
          <div className="relative flex items-center rounded-xl bg-[#111633] border border-[#162c99]/40">
            <Search className="w-4 h-4 text-slate-400 ml-3" />
            <input
              type="text"
              placeholder="Search themes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full py-2 pl-2.5 pr-8 bg-transparent text-sm text-slate-100 placeholder-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="mr-2 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

      </div>
    </header>
  );
}
