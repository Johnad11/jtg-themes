import React, { useState } from "react";
import { X, Mail, Copy, Check, Download } from "lucide-react";

export default function EmailPreviewModal({ isOpen, onClose, emailData }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !emailData) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(emailData.product?.downloadUrl || "https://themes.johnadtradersgroup.name.ng/?library=open");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-[#0a0e29] border border-[rgba(22,44,153,0.4)] rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Top Email Client Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[rgba(22,44,153,0.3)] bg-[#111633]/80">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#1BA657]/20 border border-[#1BA657]/40 flex items-center justify-center text-[#1BA657]">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Order Delivery Receipt
              </h3>
              <p className="text-[10px] text-emerald-400 font-mono">
                Sent via JTG Themes Order Delivery
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Email Headers Meta */}
        <div className="px-6 py-3 bg-[#0c1236]/90 border-b border-slate-800 text-xs text-slate-300 space-y-1.5 font-sans">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium w-16">From:</span>
            <span className="font-semibold text-white">{emailData.from}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium w-16">To:</span>
            <span className="font-mono text-emerald-400 font-bold">{emailData.to}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500 font-medium w-16">Subject:</span>
            <span className="font-medium text-slate-200">{emailData.subject}</span>
          </div>
        </div>

        {/* Email Body Preview */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="max-w-xl mx-auto rounded-2xl bg-[#111633]/70 border border-[rgba(22,44,153,0.35)] p-6 sm:p-8 space-y-6">
            
            {/* Logo & Headline */}
            <div className="text-center space-y-3">
              <img
                src="/logo.png"
                alt="JTG Themes"
                className="w-14 h-14 mx-auto object-contain drop-shadow-[0_0_15px_rgba(27,166,87,0.4)]"
              />
              <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-[#1BA657]/20 border border-[#1BA657]/40 text-[#1BA657]">
                Order Confirmed
              </span>
              <h1 className="text-2xl font-black text-white">
                Your Order is Ready
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Thank you for buying from JTG Themes. Sign in to your Library anytime to download your files.
              </p>
            </div>

            {/* Product Card */}
            <div className="p-4 rounded-xl bg-[#0a0e29] border border-[rgba(22,44,153,0.3)] space-y-2 text-xs">
              <h3 className="font-bold text-sm text-[#1BA657]">{emailData.product?.title}</h3>
              <div className="text-slate-400 space-y-1">
                <div>Items: <span className="text-white">{emailData.product?.itemCount}</span></div>
                <div>Size: <span className="text-white font-mono">{emailData.product?.downloadSize}</span></div>
                <div>Reference: <span className="text-[#FFB800] font-mono">{emailData.transactionReference}</span></div>
              </div>
            </div>

            {/* Big Action Button */}
            <div className="text-center space-y-2">
              <a
                href={emailData.product?.downloadUrl || "#"}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl glass-button-primary font-bold text-sm shadow-xl"
              >
                <Download className="w-4 h-4" />
                Open My Library & Download
              </a>
              <p className="text-[11px] text-slate-500">
                Licensed for personal use under your JTG account (up to 5 downloads).
              </p>
            </div>

            {/* Setup Guide Summary */}
            <div className="pt-4 border-t border-slate-800 text-xs text-slate-400 space-y-2">
              <h4 className="font-bold text-white text-xs">Quick Setup:</h4>
              <p>• <strong>iPhone/iPad:</strong> Unzip in the Files app, save wallpapers to Photos, or set icons via Shortcuts.</p>
              <p>• <strong>Android:</strong> Extract in your File Manager and set as wallpaper (or apply icons via Nova / Lawnchair).</p>
              <p>• <strong>Mac/Windows:</strong> Extract the folder and right-click any image to set your desktop wallpaper.</p>
            </div>

          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="px-6 py-4 border-t border-[rgba(22,44,153,0.3)] bg-[#111633]/80 flex items-center justify-between">
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg glass-button-secondary text-xs font-semibold"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Link Copied!" : "Copy Download URL"}</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg glass-button-primary text-xs font-bold"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
