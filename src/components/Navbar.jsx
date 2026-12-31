import React, { useState } from "react";
import { Search, ShoppingBag, X, LogIn, LifeBuoy } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar({
  searchQuery,
  setSearchQuery,
  cartCount,
  onOpenCart,
  onResetFilters,
  onOpenAuth,
  onOpenLibrary,
  onOpenSupport
}) {
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const { currentUser, userLibrary } = useAuth();

  const showMobileSearch = isMobileSearchOpen || Boolean(searchQuery);

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-[rgba(30,58,138,0.4)] bg-[#0a0e29]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
          
          {/* Brand Logo */}
          <button
            type="button"
            onClick={onResetFilters}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none min-h-11 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA657] rounded-xl pr-1 shrink-0"
            aria-label="JTG Themes home"
          >
            <div className="relative flex items-center justify-center w-8 h-8 sm:w-11 sm:h-11 rounded-xl bg-[#111633] border border-[rgba(30,58,138,0.5)] group shrink-0">
              <img
                src="/logo.png"
                alt=""
                className="w-5 h-5 sm:w-8 sm:h-8 object-contain group-hover:scale-105 transition-transform"
              />
            </div>
            <div className="flex items-center gap-1 whitespace-nowrap">
              <span className="font-extrabold text-[15px] sm:text-2xl tracking-tight text-white">
                JTG
              </span>
              <span className="font-medium text-[15px] sm:text-2xl tracking-wide text-emerald-400">
                Themes
              </span>
            </div>
          </button>

          {/* Desktop / Tablet Search Bar */}
          <div className="flex-1 max-w-md hidden md:block relative">
            <div
              className={`relative flex items-center transition-colors duration-200 rounded-xl bg-[#111633]/85 border ${
                isSearchFocused ? "border-[#1BA657]" : "border-[#1e3a8a]/50"
              }`}
            >
              <Search className="w-4 h-4 text-slate-400 ml-3.5 shrink-0" />
              <input
                type="search"
                aria-label="Search wallpapers and themes"
                placeholder="Search wallpapers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                className="w-full py-2.5 pl-3 pr-10 bg-transparent text-sm text-slate-100 placeholder-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-1.5 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-700/50 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">

            {/* Mobile Search Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileSearchOpen((v) => !v)}
              aria-label={showMobileSearch ? "Hide search" : "Search catalog"}
              aria-expanded={showMobileSearch}
              className="md:hidden min-w-11 min-h-11 flex items-center justify-center rounded-xl glass-button-secondary text-slate-200 hover:text-white hover:border-[#1BA657] transition cursor-pointer"
            >
              <Search className="w-4 h-4 text-emerald-400" />
            </button>

            {/* Support Button */}
            <button
              type="button"
              onClick={onOpenSupport}
              aria-label="Customer support and help"
              title="Customer Support"
              className="flex items-center justify-center gap-1.5 min-w-11 sm:px-3 min-h-11 rounded-xl glass-button-secondary text-xs font-semibold text-slate-200 hover:text-white hover:border-[#1BA657] transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LifeBuoy className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="hidden sm:inline">Support</span>
            </button>

            {/* User Auth / Library Button */}
            {currentUser ? (
              <button
                type="button"
                onClick={onOpenLibrary}
                aria-label={`Open My Downloads Library (${userLibrary.length} items)`}
                className="flex items-center gap-2 px-3 min-h-11 rounded-xl glass-button-secondary text-xs font-semibold hover:border-[#1BA657] transition whitespace-nowrap shrink-0 cursor-pointer"
                title="Open My Downloads Library"
              >
                <img
                  src={currentUser.photoURL || currentUser.avatar}
                  alt=""
                  className="w-6 h-6 rounded-full border border-[#1BA657] object-cover shrink-0"
                />
                <span className="lg:hidden text-slate-200">Library</span>
                <span className="hidden lg:inline text-slate-200 max-w-[110px] truncate font-mono">
                  @{currentUser.username || currentUser.name}
                </span>
                <span className="flex items-center justify-center min-w-5 px-1.5 py-0.5 text-[10px] font-bold text-white bg-[#127A3E] rounded-full">
                  {userLibrary.length}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 px-2.5 sm:px-3.5 min-h-11 rounded-xl glass-button-secondary text-xs font-bold text-slate-200 hover:text-white hover:border-[#1BA657] transition whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Sign In</span>
              </button>
            )}

            {/* Cart Drawer Trigger */}
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open Cart (${cartCount} items)`}
              className="relative flex items-center gap-1.5 px-3 min-h-11 rounded-xl glass-button-secondary font-medium text-xs sm:text-sm transition group whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-emerald-400 group-hover:scale-105 transition-transform shrink-0" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="flex items-center justify-center min-w-5 h-5 px-1 text-[11px] font-bold text-slate-950 bg-[#FFB800] rounded-full">
                  {cartCount}
                </span>
              )}
            </button>

          </div>

        </div>

        {/* Collapsible Mobile Search Input */}
        {showMobileSearch && (
          <div className="pb-3 md:hidden animate-fadeIn">
            <div className="relative flex items-center rounded-xl bg-[#111633] border border-[#1e3a8a]/50">
              <Search className="w-4 h-4 text-slate-400 ml-3.5 shrink-0" />
              <input
                type="search"
                aria-label="Search wallpapers"
                placeholder="Search wallpapers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full py-2.5 pl-2.5 pr-11 bg-transparent text-sm text-slate-100 placeholder-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-1 min-w-10 min-h-10 flex items-center justify-center rounded-lg text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

      </div>
    </header>
  );
}
