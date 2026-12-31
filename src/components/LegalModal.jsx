import React, { useState, useEffect } from "react";
import { X, Shield, FileText, RotateCcw } from "lucide-react";
import { useDialogA11y } from "../hooks/useDialogA11y";
import { usePresence } from "../hooks/usePresence";

const TABS = [
  { id: "privacy", label: "Privacy Policy", icon: Shield },
  { id: "terms", label: "Terms of Service", icon: FileText },
  { id: "refund", label: "Refund Policy", icon: RotateCcw },
];

export default function LegalModal({ activeTab, onChangeTab, onClose }) {
  const [cachedTab, setCachedTab] = useState(activeTab);
  useEffect(() => {
    if (activeTab) setCachedTab(activeTab);
  }, [activeTab]);

  const { shouldRender, state } = usePresence(Boolean(activeTab), 210);
  const dialogRef = useDialogA11y(Boolean(activeTab), onClose);
  if (!shouldRender || !cachedTab) return null;
  const displayTab = activeTab || cachedTab;

  const currentYear = new Date().getFullYear();

  return (
    <div
      data-state={state}
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overlay-backdrop"
    >
      <div className="absolute inset-0" onClick={onClose} />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-modal-title"
        data-state={state}
        tabIndex={-1}
        className="relative w-full max-w-2xl bg-[#0a0e29] border border-[rgba(30,58,138,0.45)] rounded-3xl shadow-[0_0_60px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col max-h-[90vh] focus:outline-none dialog-panel"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-[rgba(30,58,138,0.35)] bg-[#111633]/70">
          <div>
            <h2 id="legal-modal-title" className="text-sm font-extrabold text-white uppercase tracking-wider">
              JTG Themes Legal &amp; Policies
            </h2>
            <p className="text-[11px] text-slate-400">
              Johnad Traders Group • Last updated December {currentYear}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal policy modal"
            className="min-w-11 min-h-11 flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Policy Tabs */}
        <div className="px-4 sm:px-6 pt-3.5 pb-2.5 flex flex-wrap gap-2 border-b border-slate-800/80 bg-[#0d1230]">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = displayTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`px-3.5 min-h-11 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  isActive
                    ? "bg-[#127A3E] text-white border border-[#1BA657]/70"
                    : "bg-[#111633] text-slate-200 hover:text-white border border-slate-800"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-slate-300 leading-relaxed">
          {displayTab === "privacy" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-white mb-1">Privacy Policy</h3>
                <p className="text-slate-400">
                  JTG Themes is operated by <strong className="text-white">Johnad Traders Group</strong> at{" "}
                  <span className="text-[#1BA657]">themes.johnadtradersgroup.name.ng</span>. This policy explains what
                  information we collect when you browse, sign in, or buy from our store, and how we look after it under
                  the Nigeria Data Protection Act (NDPA) and applicable international privacy standards.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">1. Information We Collect</h4>
                <ul className="list-disc list-inside space-y-1 text-slate-300">
                  <li>
                    <strong className="text-slate-100">Account details:</strong> Your full name, email address, unique JTG
                    username (<code className="text-[#1BA657]">@username</code>), and profile photo (if you sign in with
                    Google). Your JTG account is shared across JTG Themes, JTG Journal, and JTG Ecosystem.
                  </li>
                  <li>
                    <strong className="text-slate-100">Order and download records:</strong> Transaction references, items
                    purchased, the date and time you accepted our Personal Use License, download counts (capped at 5 per
                    item), and any design star ratings you choose to leave.
                  </li>
                  <li>
                    <strong className="text-slate-100">Browser storage:</strong> We use local browser storage to keep your
                    cart, recover interrupted mobile payments, and expire idle sign-ins after 24 hours. We do not use
                    third-party ad tracking cookies.
                  </li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">2. How We Use Your Information</h4>
                <ul className="list-disc list-inside space-y-1 text-slate-300">
                  <li>To sign you in and keep your purchases available in your My Downloads library across devices.</li>
                  <li>To verify payments, send order receipts, and deliver temporary download links.</li>
                  <li>To prevent unauthorized file sharing, promo abuse, and fraudulent transactions.</li>
                  <li>To reply when you contact us for support or submit our optional feedback survey.</li>
                </ul>
                <p className="text-slate-400 pt-1">
                  We do not sell, rent, or trade your personal details to anyone. We only send order-related emails unless
                  you ask to hear about updates elsewhere.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">3. Services That Help Run This Store</h4>
                <p>To deliver your account, payments, and files, limited data is processed securely by:</p>
                <ul className="list-disc list-inside space-y-1 text-slate-300">
                  <li>
                    <strong className="text-slate-100">Google Firebase:</strong> Handles account login and stores order
                    and library records.
                  </li>
                  <li>
                    <strong className="text-slate-100">Paystack:</strong> Processes your card or bank transfer payment.
                    JTG Themes never sees or stores your card number, CVV, or bank PIN.
                  </li>
                  <li>
                    <strong className="text-slate-100">Resend:</strong> Delivers your purchase confirmation email.
                  </li>
                  <li>
                    <strong className="text-slate-100">Vercel &amp; GitHub:</strong> Hosts the store and serves
                    time-limited download files after payment is verified.
                  </li>
                  <li>
                    <strong className="text-slate-100">Google Forms:</strong> Collects responses if you choose to fill out
                    our optional feedback survey.
                  </li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">4. Your Rights &amp; Data Deletion</h4>
                <p>
                  You can update your username anytime from your My Downloads drawer. You also have the right to request a
                  copy of your data, ask us to correct wrong information, or request deletion of your JTG account. Note
                  that deleting your JTG account affects connected JTG Ecosystem and JTG Journal services, and basic
                  payment records may be kept where required for accounting or dispute resolution.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">5. Age &amp; Contact</h4>
                <p>
                  This store is meant for users aged 18 and older (or minors using a parent or guardian&apos;s permission
                  for payment). For any privacy questions or deletion requests, email{" "}
                  <a href="mailto:nwabuezejohnad11@gmail.com" className="text-[#1BA657] underline">
                    nwabuezejohnad11@gmail.com
                  </a>
                  .
                </p>
              </div>
            </div>
          )}

          {activeTab === "terms" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-white mb-1">Terms of Service</h3>
                <p className="text-slate-400">
                  By using <span className="text-[#1BA657]">themes.johnadtradersgroup.name.ng</span> or purchasing any item
                  from JTG Themes, you agree to these terms with{" "}
                  <strong className="text-white">Johnad Traders Group</strong>.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">1. Unified JTG Account</h4>
                <p>
                  You must sign in with a valid JTG account to buy items. Your email and unique username are shared across
                  JTG Ecosystem, JTG Journal, and JTG Themes. If an account ever has conflicting usernames across JTG
                  services, your JTG Ecosystem username takes priority. You are responsible for keeping your login details
                  private and not sharing your account with others.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">2. Pricing, Payments &amp; Promo Codes</h4>
                <p>
                  Prices are listed in Nigerian Naira (₦) alongside approximate USD figures ($). Checkout is processed in
                  NGN through Paystack. Promo codes (including introductory codes for first-time buyers) are subject to
                  eligibility rules and may not be abused with duplicate accounts. We reserve the right to update product
                  prices or cancel orders resulting from obvious technical pricing errors (with a full refund if charged).
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">3. Digital Delivery &amp; Download Limits</h4>
                <p>
                  All products sold on JTG Themes are digital files (no physical items are shipped). Once Paystack confirms
                  your payment, your purchase is unlocked in your My Downloads library. Each purchased product allows up to{" "}
                  <strong className="text-white">5 downloads</strong>, and generated download links expire shortly after
                  opening. If you hit the 5-download limit after switching devices, email{" "}
                  <a href="mailto:nwabuezejohnad11@gmail.com" className="text-[#1BA657] underline">
                    nwabuezejohnad11@gmail.com
                  </a>{" "}
                  with your order reference for a reset.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">4. Personal Use License &amp; Copyright</h4>
                <p>
                  Every wallpaper, theme pack, icon, preview, and design sold here remains the copyrighted property of{" "}
                  <strong className="text-white">Johnad Traders Group</strong>. When you buy an item, you are buying a
                  personal, non-exclusive, non-transferable license to use it on devices you own. You may{" "}
                  <strong className="text-white">not</strong> share, forward, upload, resell, give away (for free or for a
                  fee), or claim our artwork as your own. Breaking this license will result in account suspension and may
                  lead to legal action under copyright law.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">5. Design Ratings &amp; Conduct</h4>
                <p>
                  Only verified buyers can submit star ratings. Please keep feedback honest; we may remove spam or abusive
                  submissions and suspend accounts that attempt to bypass payment verification or download limits.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">6. Liability &amp; Governing Law</h4>
                <p>
                  Digital files are provided as-is for personal customization. If a file is defective or fails to deliver,
                  we will replace it or refund your order as described in our Refund Policy. To the fullest extent allowed
                  by law, Johnad Traders Group&apos;s total liability for any claim is limited to the amount you paid for
                  the order in question. These terms are governed by the laws of the Federal Republic of Nigeria.
                </p>
              </div>
            </div>
          )}

          {activeTab === "refund" && (
            <div className="space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-white mb-1">Digital Refund Policy</h3>
                <p className="text-slate-400">
                  We want every purchase from <strong className="text-white">JTG Themes</strong> to work smoothly.
                  Because our wallpapers and theme packs are digital downloads that cannot be returned once opened, please
                  read when refunds apply.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">1. Standard Digital Sales</h4>
                <p>
                  Once a purchased file has been downloaded from your account or order confirmation, the sale is final and
                  not eligible for a change-of-mind refund. Please review the previews, device compatibility (Mac/PC,
                  iPhone, Android, or Bundle), and item description before paying.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">2. When You Are Guaranteed a Fix or Full Refund</h4>
                <p>We will fix the issue or issue a full refund if any of the following happen:</p>
                <ul className="list-disc list-inside space-y-1 text-slate-300">
                  <li>
                    <strong className="text-slate-100">Duplicate charge:</strong> You were accidentally charged more than
                    once for the same item.
                  </li>
                  <li>
                    <strong className="text-slate-100">Paid but not unlocked:</strong> Money left your bank or card on
                    Paystack, and using <em>My Downloads → Missing a purchase?</em> did not restore your file.
                  </li>
                  <li>
                    <strong className="text-slate-100">Broken or wrong file:</strong> The downloaded file is corrupted,
                    unreadable, or missing what was advertised, and we cannot provide a working replacement within{" "}
                    <strong className="text-white">48 hours</strong>.
                  </li>
                </ul>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-white">3. How to Request Support or a Refund</h4>
                <p>
                  Email{" "}
                  <a href="mailto:nwabuezejohnad11@gmail.com" className="text-[#1BA657] underline">
                    nwabuezejohnad11@gmail.com
                  </a>{" "}
                  within <strong className="text-white">7 days</strong> of your purchase with:
                </p>
                <ul className="list-disc list-inside space-y-1 text-slate-300">
                  <li>Your JTG account email address</li>
                  <li>Your Paystack transaction reference (e.g. <code className="text-[#FFB800]">TRX-JTG-...</code>)</li>
                  <li>A quick note on what went wrong (and a screenshot if helpful)</li>
                </ul>
                <p className="text-slate-400 pt-1">
                  Approved refunds are sent back through Paystack to your original card or bank account and typically reflect
                  within 3–10 business days depending on your bank.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[rgba(22,44,153,0.3)] bg-[#111633]/80 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-500">
            © {currentYear} Johnad Traders Group. All rights reserved.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl glass-button-primary text-xs font-bold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
