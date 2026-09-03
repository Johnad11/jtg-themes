import React from "react";
import { Sparkles, ShieldCheck, CreditCard, Lock, ArrowUpRight } from "lucide-react";

export default function Footer({ onResetFilters }) {
  return (
    <footer className="mt-20 border-t border-[rgba(22,44,153,0.35)] bg-[#070a1e]/90 text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Brand Info */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-2.5 cursor-pointer" onClick={onResetFilters}>
              <div className="w-9 h-9 rounded-xl bg-[#111633] border border-[rgba(22,44,153,0.4)] flex items-center justify-center p-1">
                <img src="/logo.png" alt="JTG Themes" className="w-7 h-7 object-contain" />
              </div>
              <span className="font-extrabold text-xl text-white">JTG Themes</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Premium high-performance digital storefront for FX traders, crypto degens, and financial executives. Instant delivery of 4K/8K wallpapers, handcrafted app icons, and custom lockscreen widgets.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold pt-1">
              <ShieldCheck className="w-4 h-4 text-[#1BA657]" />
              <span>Paystack Secured & Verified</span>
            </div>
          </div>

          {/* Categories */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Categories
            </h4>
            <ul className="space-y-2 text-xs">
              <li><a href="#" onClick={(e) => { e.preventDefault(); onResetFilters(); }} className="hover:text-[#1BA657] transition">FX & Charts Suite</a></li>
              <li><a href="#" onClick={(e) => { e.preventDefault(); onResetFilters(); }} className="hover:text-[#1BA657] transition">Crypto & Web3 Cyber</a></li>
              <li><a href="#" onClick={(e) => { e.preventDefault(); onResetFilters(); }} className="hover:text-[#1BA657] transition">DeFi Alpha Terminal</a></li>
              <li><a href="#" onClick={(e) => { e.preventDefault(); onResetFilters(); }} className="hover:text-[#1BA657] transition">Wall Street Wealth</a></li>
              <li><a href="#" onClick={(e) => { e.preventDefault(); onResetFilters(); }} className="hover:text-[#1BA657] transition">Mindset & Hustle Matrix</a></li>
            </ul>
          </div>

          {/* Compatibility */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Compatibility
            </h4>
            <ul className="space-y-2 text-xs">
              <li><span className="text-slate-300">iPhone / iOS Shortcuts</span></li>
              <li><span className="text-slate-300">Android Nova & Icon Packs</span></li>
              <li><span className="text-slate-300">iPad & Android Tablets</span></li>
              <li><span className="text-slate-300">macOS Dynamic Wallpapers</span></li>
              <li><span className="text-slate-300">Windows 10/11 Themes</span></li>
            </ul>
          </div>

          {/* Payment Badges & VIP Access */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Accepted Payments
            </h4>
            <div className="p-4 rounded-2xl bg-[#111633] border border-[rgba(22,44,153,0.3)] space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-200">
                <CreditCard className="w-4 h-4 text-[#FFB800]" />
                <span>Paystack (Cards, Bank Transfer, USSD)</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Lock className="w-4 h-4 text-[#1BA657]" />
                <span>256-bit Bank Grade SSL Security</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Instant license & download link unlocked immediately upon payment callback.
              </p>
            </div>
          </div>

        </div>

        <div className="mt-12 pt-6 border-t border-slate-800 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} JTG Themes. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span className="text-slate-400">Trading & Financial Digital Aesthetics</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
