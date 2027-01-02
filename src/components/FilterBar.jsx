import React, { useState } from "react";
import { CATEGORIES_BY_TYPE, DEVICE_TYPES, ASSET_TYPES, PRODUCTS } from "../data/themesData";
import { SlidersHorizontal, Smartphone, Monitor, Layers, RefreshCw, Image, Palette, ChevronDown } from "lucide-react";

const HAS_THEMES = PRODUCTS.some((p) => p.productType === "Theme");

export default function FilterBar({
  selectedType,
  setSelectedType,
  selectedCategory,
  setSelectedCategory,
  selectedDevice,
  setSelectedDevice,
  sortBy,
  setSortBy,
  totalResults,
  onResetFilters
}) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const hasActiveFilters =
    selectedType !== "All" ||
    selectedCategory !== "All" ||
    selectedDevice !== "All" ||
    sortBy !== "fresh";

  const activeFilterCount =
    (selectedDevice !== "All" ? 1 : 0) + (sortBy !== "fresh" ? 1 : 0);

  const getDeviceIcon = (device) => {
    switch (device) {
      case "iPhone/Android":
        return <Smartphone className="w-3.5 h-3.5 shrink-0" />;
      case "Mac/PC":
        return <Monitor className="w-3.5 h-3.5 shrink-0" />;
      case "Complete Ecosystem Bundle":
        return <Layers className="w-3.5 h-3.5 text-[#FFB800] shrink-0" />;
      default:
        return null;
    }
  };

  const activeCategories = CATEGORIES_BY_TYPE[selectedType] || CATEGORIES_BY_TYPE.All;

  const handleSelectType = (type) => {
    if (type === "Themes" && !HAS_THEMES) return;
    setSelectedType(type);
    const allowed = CATEGORIES_BY_TYPE[type] || CATEGORIES_BY_TYPE.All;
    if (!allowed.includes(selectedCategory)) {
      setSelectedCategory("All");
    }
  };

  return (
    <div className="w-full space-y-3 sm:space-y-4 mb-6 sm:mb-8">
      {/* Top Filter Bar: Asset Type Toggle + Mobile Filter Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#070a1e] border border-[rgba(30,58,138,0.4)]">
          {ASSET_TYPES.map((type) => {
            const isActive = selectedType === type;
            const isThemesUnavailable = type === "Themes" && !HAS_THEMES;
            return (
              <button
                key={type}
                type="button"
                disabled={isThemesUnavailable}
                aria-disabled={isThemesUnavailable}
                onClick={() => handleSelectType(type)}
                title={isThemesUnavailable ? "Theme packs coming soon" : undefined}
                className={`px-3 sm:px-4 min-h-11 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center gap-1.5 sm:gap-2 ${
                  isThemesUnavailable
                    ? "text-slate-500 cursor-not-allowed opacity-70"
                    : isActive
                    ? "bg-[#127A3E] text-white border border-[#1BA657]/70 cursor-pointer"
                    : "text-slate-300 hover:text-white hover:bg-white/5 cursor-pointer"
                }`}
              >
                {type === "Wallpapers" && <Image className="w-4 h-4 text-sky-400 shrink-0" />}
                {type === "Themes" && <Palette className="w-4 h-4 text-emerald-400 shrink-0" />}
                <span>{type}</span>
                {isThemesUnavailable && (
                  <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
                    Soon
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            aria-expanded={mobileFiltersOpen}
            className={`md:hidden flex items-center gap-1.5 px-3 min-h-11 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeFilterCount > 0 || mobileFiltersOpen
                ? "bg-[#127A3E] text-white border-[#1BA657]/70"
                : "glass-button-secondary text-slate-200"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Device & Sort</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-black/30 text-[10px] font-mono">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${mobileFiltersOpen ? "rotate-180" : ""}`} />
          </button>

          <div className="text-xs text-slate-300 font-mono whitespace-nowrap">
            <span className="text-white font-bold">{totalResults}</span>{" "}
            {totalResults === 1 ? "design" : "designs"}
          </div>
        </div>
      </div>

      {/* Category Pills with scroll-fade cue on narrow screens */}
      <div className="relative">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pr-6 sm:pr-0 scrollbar-none">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mr-1 hidden sm:flex items-center gap-1.5 shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" /> Category:
          </span>
          {activeCategories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 sm:px-4 min-h-11 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  isActive
                    ? "bg-[#127A3E] text-white border border-[#1BA657]/70"
                    : "glass-button-secondary text-slate-200 hover:text-white hover:border-[#1e3a8a]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
        <div className="pointer-events-none absolute right-0 top-0 bottom-1 w-8 bg-gradient-to-l from-[#0a0e29] to-transparent sm:hidden" />
      </div>

      {/* Secondary Bar: Device Pills & Sorting (collapsible on mobile, always visible on tablet/PC) */}
      <div
        className={`${
          mobileFiltersOpen ? "flex" : "hidden"
        } md:flex flex-wrap items-center justify-between gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-2xl glass-panel border border-[rgba(30,58,138,0.35)]`}
      >
        
        {/* Device Type Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider mr-1">
            Device:
          </span>
          {DEVICE_TYPES.map((device) => {
            const isActive = selectedDevice === device;
            return (
              <button
                key={device}
                type="button"
                onClick={() => setSelectedDevice(device)}
                className={`px-3 min-h-11 sm:min-h-10 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? "bg-slate-100 text-slate-900 shadow-sm"
                    : "bg-[#111633]/75 text-slate-200 hover:bg-[#1e295d] border border-[#1e3a8a]/40"
                }`}
              >
                {getDeviceIcon(device)}
                <span>{device}</span>
              </button>
            );
          })}
        </div>

        {/* Right Controls: Sort & Clear */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <label htmlFor="catalog-sort" className="font-medium text-slate-400">
              Sort:
            </label>
            <select
              id="catalog-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-[#111633] text-slate-100 border border-[rgba(30,58,138,0.5)] rounded-xl px-3 min-h-11 sm:min-h-10 text-xs font-medium focus:outline-none focus:border-[#1BA657]"
            >
              <option value="fresh">Fresh Mix (3h)</option>
              <option value="featured">Featured First</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="downloads">Most Popular</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="flex items-center gap-1.5 px-3 min-h-11 sm:min-h-10 rounded-xl text-xs font-semibold text-amber-300 hover:text-amber-200 hover:bg-amber-400/10 transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
