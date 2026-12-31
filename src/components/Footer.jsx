import React from "react";
import { ShieldCheck, Mail, ArrowUpRight, MessageSquare } from "lucide-react";

export default function Footer({ onResetFilters, onOpenLegal }) {
  return (
    <footer className="mt-16 border-t border-[rgba(30,58,138,0.4)] bg-[#070a1e]/95 text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          
          {/* Brand Info */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={onResetFilters}
              className="flex items-center gap-2.5 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1BA657] rounded-xl pr-2"
            >
              <div className="w-9 h-9 rounded-xl bg-[#111633] border border-[rgba(30,58,138,0.45)] flex items-center justify-center p-1">
                <img src="/logo.png" alt="JTG Themes" className="w-7 h-7 object-contain" />
              </div>
              <span className="font-extrabold text-xl text-white">JTG Themes</span>
            </button>
            <p className="text-xs text-slate-300 leading-relaxed max-w-xs">
              Original wallpapers, icons, and device packs by Johnad Traders Group with instant checkout delivery.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-200 font-semibold pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Instant Download After Payment</span>
            </div>
          </div>

          {/* Compatibility */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Supported Devices
            </h3>
            <ul className="space-y-2.5 text-xs text-slate-300">
              <li>iPhone &amp; iPad</li>
              <li>Android Phones &amp; Tablets</li>
              <li>Mac (macOS)</li>
              <li>Windows PC</li>
            </ul>
          </div>

          {/* Contact & Support Section (spans 2 cols cleanly on 768px tablet so emails never truncate) */}
          <div className="sm:col-span-2 lg:col-span-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Support
            </h3>
            <p className="text-xs text-slate-300 mb-4 leading-relaxed">
              Need help with an order or setup? Reach us on Discord or by email:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
              {/* Discord Button */}
              <a
                href="https://discord.gg/Zd6nzv9AJy"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between px-4 min-h-11 rounded-xl bg-[#5865F2]/15 hover:bg-[#5865F2]/25 border border-[#5865F2]/40 text-white text-xs font-bold transition shadow-sm group"
              >
                <div className="flex items-center gap-2.5">
                  <svg className="w-4 h-4 fill-[#5865F2] group-hover:scale-110 transition-transform shrink-0" viewBox="0 0 24 24">
                    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                  </svg>
                  <span>Discord Community</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-white transition-colors shrink-0 ml-2" />
              </a>

              {/* Email Button */}
              <a
                href="mailto:nwabuezejohnad11@gmail.com"
                className="flex items-center justify-between px-4 min-h-11 rounded-xl bg-[#111633] hover:bg-[#162c99]/30 border border-[rgba(30,58,138,0.45)] text-white text-xs font-bold transition shadow-sm group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Mail className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform shrink-0" />
                  <span className="truncate">nwabuezejohnad11@gmail.com</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-white transition-colors shrink-0 ml-2" />
              </a>

              {/* Feedback Survey Button */}
              <a
                href="https://themes.johnadtradersgroup.name.ng/feedback"
                target="_blank"
                rel="noreferrer"
                className="sm:col-span-2 lg:col-span-1 flex items-center justify-between px-4 min-h-11 rounded-xl bg-[#127A3E]/20 hover:bg-[#127A3E]/30 border border-[#1BA657]/40 text-white text-xs font-bold transition shadow-sm group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <MessageSquare className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform shrink-0" />
                  <span className="truncate">Quick Feedback Survey</span>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-white transition-colors shrink-0 ml-2" />
              </a>
            </div>
          </div>

        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 text-xs text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} Johnad Traders Group. All rights reserved. JTG Themes is a brand of Johnad Traders Group.</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onOpenLegal?.("privacy")}
              className="text-slate-300 hover:text-emerald-400 py-1.5 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal?.("terms")}
              className="text-slate-300 hover:text-emerald-400 py-1.5 transition-colors cursor-pointer"
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal?.("refund")}
              className="text-slate-300 hover:text-emerald-400 py-1.5 transition-colors cursor-pointer"
            >
              Refund Policy
            </button>
            <a
              href="https://themes.johnadtradersgroup.name.ng/"
              className="text-slate-400 hover:text-emerald-400 py-1.5 transition-colors"
            >
              themes.johnadtradersgroup.name.ng
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
