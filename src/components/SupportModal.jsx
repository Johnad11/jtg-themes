import React, { useState } from "react";
import { X, LifeBuoy, Mail, Copy, Check, RefreshCw, MessageSquare, ArrowUpRight } from "lucide-react";
import { useDialogA11y } from "../hooks/useDialogA11y";
import { usePresence } from "../hooks/usePresence";

const SUPPORT_EMAIL = "nwabuezejohnad11@gmail.com";

export default function SupportModal({ isOpen, onClose, onOpenRecovery }) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const { shouldRender, state } = usePresence(isOpen, 220);
  const dialogRef = useDialogA11y(isOpen, onClose);

  if (!shouldRender) return null;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <div
      data-state={state}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-sm overlay-backdrop"
    >
      <div className="fixed inset-0" onClick={onClose} />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="support-modal-title"
        data-state={state}
        tabIndex={-1}
        className="relative w-full sm:max-w-md bg-[#0a0e29] border-t sm:border border-[rgba(30,58,138,0.45)] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col focus:outline-none sheet-panel"
      >
        {/* Mobile grab indicator */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-slate-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[rgba(30,58,138,0.35)] bg-[#111633]/70">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#127A3E]/30 border border-[#1BA657]/50 flex items-center justify-center text-emerald-400">
              <LifeBuoy className="w-4 h-4" />
            </div>
            <div>
              <h2 id="support-modal-title" className="text-sm font-extrabold text-white uppercase tracking-wider">
                Customer Support
              </h2>
              <p className="text-[11px] text-slate-400">Orders, setup help &amp; feedback</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support menu"
            className="min-w-11 min-h-11 flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer btn-press"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 4 Focused Support Actions */}
        <div className="p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3">
          {/* 1. Missing Purchase Recovery */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenRecovery?.();
            }}
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 min-h-12 rounded-2xl bg-[#127A3E]/20 hover:bg-[#127A3E]/30 border border-[#1BA657]/45 text-left transition cursor-pointer btn-press"
          >
            <div className="flex items-center gap-3 min-w-0">
              <RefreshCw className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-white">Recover Missing Purchase</div>
                <div className="text-[11px] text-slate-300">Paid on Paystack and page refreshed?</div>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-emerald-300 shrink-0" />
          </button>

          {/* 2. Discord Community */}
          <a
            href="https://discord.gg/Zd6nzv9AJy"
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 min-h-12 rounded-2xl bg-[#5865F2]/15 hover:bg-[#5865F2]/25 border border-[#5865F2]/40 text-left transition btn-press"
          >
            <div className="flex items-center gap-3 min-w-0">
              <svg className="w-4 h-4 fill-[#5865F2] shrink-0" viewBox="0 0 24 24">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.894.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
              </svg>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-white">Discord Community</div>
                <div className="text-[11px] text-slate-300">Fastest reply for setup &amp; questions</div>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300 shrink-0" />
          </a>

          {/* 3. Email Support + One-Tap Copy */}
          <div className="flex items-stretch gap-2">
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="flex-1 flex items-center justify-between gap-2.5 px-4 py-3.5 min-h-12 rounded-2xl bg-[#111633] hover:bg-[#162c99]/35 border border-[rgba(30,58,138,0.45)] text-left transition min-w-0 btn-press"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-white">Email Support</div>
                  <div className="text-[11px] text-slate-300 font-mono truncate">{SUPPORT_EMAIL}</div>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-300 shrink-0" />
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label="Copy support email address"
              title="Copy email"
              className="min-w-12 min-h-12 px-3 rounded-2xl glass-button-secondary flex items-center justify-center cursor-pointer shrink-0"
            >
              {copiedEmail ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-300" />}
            </button>
          </div>

          {/* 4. Feedback Survey */}
          <a
            href="https://themes.johnadtradersgroup.name.ng/feedback"
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 min-h-12 rounded-2xl bg-[#111633] hover:bg-[#162c99]/35 border border-[rgba(30,58,138,0.45)] text-left transition btn-press"
          >
            <div className="flex items-center gap-3 min-w-0">
              <MessageSquare className="w-4 h-4 text-[#FFB800] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-white">Quick Feedback Survey</div>
                <div className="text-[11px] text-slate-300">Suggest new designs or report issues</div>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-300 shrink-0" />
          </a>
        </div>
      </div>
    </div>
  );
}
