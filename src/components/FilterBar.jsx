import React from "react";
import { CATEGORIES_BY_TYPE, DEVICE_TYPES, ASSET_TYPES } from "../data/themesData";
import { SlidersHorizontal, Smartphone, Monitor, Layers, RefreshCw, Image, Palette } from "lucide-react";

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
  const hasActiveFilters =
    selectedType !== "All" ||
    selectedCategory !== "All" ||
    selectedDevice !== "All" ||
    sortBy !== "featured";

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

  const activeCategories = CATEGORIES_BY_TYPE[selectedType] || CATEGORIES_BY_TYPE.All;

  const handleSelectType = (type) => {
    setSelectedType(type);
    const allowed = CATEGORIES_BY_TYPE[type] || CATEGORIES_BY_TYPE.All;
    if (!allowed.includes(selectedCategory)) {
      setSelectedCategory("All");
    }
  };

  return (
    <div className="w-full space-y-4 mb-8">
      {/* Top Filter Bar: Asset Type Toggle (All | Wallpapers | Themes) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-[#070a1e] border border-[rgba(22,44,153,0.35)] shadow-inner">
          {ASSET_TYPES.map((type) => {
            const isActive = selectedType === type;
            return (
              <button
                key={type}
                onClick={() => handleSelectType(type)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? "bg-[#1BA657] text-white shadow-[0_0_15px_rgba(27,166,87,0.4)]"
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {type === "Wallpapers" && <Image className="w-4 h-4 text-sky-400" />}
                {type === "Themes" && <Palette className="w-4 h-4 text-emerald-400" />}
                <span>{type}</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-400 font-mono">
          Showing <span className="text-white font-bold">{totalResults}</span> {totalResults === 1 ? "Result" : "Results"}
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1.5 shrink-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#1BA657]" /> Category:
        </span>
        {activeCategories.map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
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
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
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
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-amber-400 hover:text-amber-300 hover:bg-amber-400/10 transition cursor-pointer"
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
