import React, { useState, useEffect } from "react";
import { X, Mail, Copy, Check, Download } from "lucide-react";
import { useDialogA11y } from "../hooks/useDialogA11y";
import { usePresence } from "../hooks/usePresence";

export default function EmailPreviewModal({ isOpen, onClose, emailData }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [cachedEmail, setCachedEmail] = useState(emailData);

  useEffect(() => {
    if (emailData) setCachedEmail(emailData);
  }, [emailData]);

  const activeIsOpen = Boolean(isOpen && emailData);
  const { shouldRender, state } = usePresence(activeIsOpen, 210);
  const dialogRef = useDialogA11y(activeIsOpen, onClose);

  if (!shouldRender || !cachedEmail) return null;
  const activeEmail = emailData || cachedEmail;

  const handleCopyLink = async () => {
    const targetUrl = activeEmail.product?.downloadUrl || "https://themes.johnadtradersgroup.name.ng/?library=open";
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopyError(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError(true);
      setTimeout(() => setCopyError(false), 2500);
    }
  };

  return (
    <div
      data-state={state}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overlay-backdrop"
    >
      <div className="absolute inset-0" onClick={onClose} />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="email-modal-title"
        data-state={state}
        tabIndex={-1}
        className="relative w-full max-w-2xl bg-[#0a0e29] border border-[rgba(30,58,138,0.45)] rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col max-h-[90vh] focus:outline-none dialog-panel"
      >
        
        {/* Top Email Client Bar */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-[rgba(30,58,138,0.35)] bg-[#111633]/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#127A3E]/30 border border-[#1BA657]/50 flex items-center justify-center text-emerald-400">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h2 id="email-modal-title" className="text-xs font-bold text-white uppercase tracking-wider">
                Order Delivery Receipt
              </h2>
              <p className="text-[11px] text-emerald-400 font-mono">
                {activeEmail.deliveryState === "local"
                  ? "Saved in Receipt History"
                  : "JTG Themes Order Delivery"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order receipt"
            className="min-w-11 min-h-11 flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Email Headers Meta */}
        <div className="px-4 sm:px-6 py-3 bg-[#0c1236]/90 border-b border-slate-800 text-xs text-slate-300 space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium w-16 shrink-0">From:</span>
            <span className="font-semibold text-white truncate">{activeEmail.from}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium w-16 shrink-0">To:</span>
            <span className="font-mono text-emerald-400 font-bold truncate">{activeEmail.to || "Your JTG Account"}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium w-16 shrink-0">Subject:</span>
            <span className="font-medium text-slate-200 truncate">{activeEmail.subject}</span>
          </div>
        </div>

        {/* Email Body Preview */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          <div className="max-w-xl mx-auto rounded-2xl bg-[#111633]/75 border border-[rgba(30,58,138,0.4)] p-5 sm:p-8 space-y-6">
            
            {/* Logo & Headline */}
            <div className="text-center space-y-3">
              <img
                src="/logo.png"
                alt="JTG Themes"
                className="w-14 h-14 mx-auto object-contain"
              />
              <span className="inline-block px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest bg-[#127A3E]/30 border border-[#1BA657]/50 text-emerald-300">
                Order Confirmed
              </span>
              <h3 className="text-2xl font-black text-white">
                Your Order is Ready
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Thank you for buying from JTG Themes. Sign in to your Library anytime to download your files.
              </p>
            </div>

            {/* Product Card */}
            <div className="p-4 rounded-xl bg-[#0a0e29] border border-[rgba(30,58,138,0.35)] space-y-2 text-xs">
              <h4 className="font-bold text-sm text-emerald-400">{activeEmail.product?.title}</h4>
              <div className="text-slate-300 space-y-1">
                <div>Items: <span className="text-white">{activeEmail.product?.itemCount}</span></div>
                <div>Size: <span className="text-white font-mono">{activeEmail.product?.downloadSize}</span></div>
                <div>Reference: <span className="text-[#FFB800] font-mono break-all">{activeEmail.transactionReference}</span></div>
              </div>
            </div>

            {/* Big Action Button */}
            <div className="text-center space-y-2">
              <a
                href={activeEmail.product?.downloadUrl || "https://themes.johnadtradersgroup.name.ng/?library=open"}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-8 min-h-12 rounded-xl glass-button-primary font-bold text-sm"
              >
                <Download className="w-4 h-4" />
                Open My Library &amp; Download
              </a>
              <p className="text-[11px] text-slate-400">
                Licensed for personal use under your JTG account (up to 5 downloads).
              </p>
            </div>

            {/* Setup Guide Summary */}
            <div className="pt-4 border-t border-slate-800 text-xs text-slate-300 space-y-2">
              <h4 className="font-bold text-white text-xs">Quick Setup:</h4>
              <p>• <strong>iPhone/iPad:</strong> Unzip in the Files app, save wallpapers to Photos, or set icons via Shortcuts.</p>
              <p>• <strong>Android:</strong> Extract in your File Manager and set as wallpaper (or apply icons via Nova / Lawnchair).</p>
              <p>• <strong>Mac/Windows:</strong> Extract the folder and right-click any image to set your desktop wallpaper.</p>
            </div>

          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="px-4 sm:px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[rgba(30,58,138,0.35)] bg-[#111633]/85 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-3 min-h-11 rounded-xl glass-button-secondary text-xs font-semibold cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copyError ? "Copy manually" : copied ? "Link Copied!" : "Copy Download URL"}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 min-h-11 rounded-xl glass-button-primary text-xs font-bold cursor-pointer"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
