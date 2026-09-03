import React from "react";
import { CATEGORIES, DEVICE_TYPES } from "../data/themesData";
import { SlidersHorizontal, Smartphone, Monitor, ShieldCheck, Layers, RefreshCw } from "lucide-react";

export default function FilterBar({
  selectedCategory,
  setSelectedCategory,
  selectedDevice,
  setSelectedDevice,
  sortBy,
  setSortBy,
  totalResults,
  onResetFilters
}) {
  const hasActiveFilters = selectedCategory !== "All" || selectedDevice !== "All" || sortBy !== "featured";

  const getDeviceIcon = (device) => {
    switch (device) {
      case "iPhone/Android":
        return <Smartphone className="w-3.5 h-3.5" />;
      case "Mac/PC":
        return <Monitor className="w-3.5 h-3.5" />;
      case "Complete Ecosystem Bundle":
        return <Layers className="w-3.5 h-3.5 text-[#FFB800]" />;
      default:
        return null;
    }
  };

  return (
    <div className="w-full space-y-4 mb-8">
      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1.5 shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#1BA657]" /> Category:
        </span>
        {CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all whitespace-nowrap flex items-center gap-1.5 ${
                isActive
                  ? "bg-[#1BA657] text-white shadow-[0_0_15px_rgba(27,166,87,0.4)] border border-[#22c55e]"
                  : "glass-button-secondary text-slate-300 hover:text-white hover:border-[#162c99]"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Secondary Bar: Device Pills & Sorting */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl glass-panel border border-[rgba(22,44,153,0.3)]">
        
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
                onClick={() => setSelectedDevice(device)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                  isActive
                    ? "bg-slate-100 text-slate-900 font-semibold shadow-sm"
                    : "bg-[#111633]/60 text-slate-300 hover:bg-[#1e295d] border border-[#162c99]/30"
                }`}
              >
                {getDeviceIcon(device)}
                <span>{device}</span>
              </button>
            );
          })}
        </div>

        {/* Right Controls: Sort & Clear */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-medium text-slate-400">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-[#111633] text-slate-200 border border-[rgba(22,44,153,0.4)] rounded-lg px-3 py-1.5 text-xs font-medium focus:outline-none focus:border-[#1BA657]"
            >
              <option value="featured">Featured First</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
              <option value="downloads">Most Popular</option>
            </select>
          </div>

          {hasActiveFilters && (
            <button
              onClick={onResetFilters}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-amber-400 hover:text-amber-300 hover:bg-amber-400/10 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          )}

          <span className="text-xs text-slate-400 border-l border-slate-700 pl-3">
            {totalResults} {totalResults === 1 ? "Theme" : "Themes"}
          </span>
        </div>

      </div>
    </div>
  );
}
