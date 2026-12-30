import React, { useState } from "react";
import { Download, ArrowLeft, Smartphone, Monitor, Layers, FileArchive, Copy, Check, Mail, ExternalLink, Loader2, AlertTriangle, ShieldCheck, Star, MessageSquare } from "lucide-react";
import { getSecureDownloadUrl, submitProductRating, MAX_DOWNLOADS } from "../services/downloadService";

export default function SuccessView({
  orderData,
  onReturnToStore,
  onOpenEmailPreview,
  onStatsUpdated
}) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("ios");
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadComplete, setDownloadComplete] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [downloadStats, setDownloadStats] = useState(null);

  // Post-purchase design rating state
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedRating, setSelectedRating] = useState(0);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [ratingSaved, setRatingSaved] = useState(false);
  const [ratingError, setRatingError] = useState("");

  const reference = orderData?.reference || "TRX-JTG-884920-9921";
  const product = orderData?.product || {
    id: "jtg-starter-pack-v1",
    title: "JTG STARTER PACK V1",
    itemCount: "Live Wallpaper Bundle (ZIP)",
    downloadSize: "ZIP Bundle",
    fileFormat: "ZIP Archive",
    downloadUrl: "https://themes.johnadtradersgroup.name.ng/?library=open"
  };
  const customerEmail = orderData?.email || "";

  const handleCopyRef = () => {
    navigator.clipboard.writeText(reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSecureDownload = async () => {
    setIsDownloading(true);
    setDownloadError("");
    try {
      const result = await getSecureDownloadUrl({
        reference,
        productId: product.id,
        userEmail: customerEmail
      });
      setDownloadStats({
        used: result.downloadsUsed,
        remaining: result.downloadsRemaining
      });
      setDownloadComplete(true);
      window.open(result.url, "_blank");
      if (onStatsUpdated) onStatsUpdated();
    } catch (err) {
      setDownloadError(err.message || "Could not generate secure download link. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleRateDesign = async (stars) => {
    setSelectedRating(stars);
    setRatingError("");
    setIsSubmittingRating(true);
    try {
      await submitProductRating({
        productId: product.id,
        reference,
        userEmail: customerEmail,
        rating: stars
      });
      setRatingSaved(true);
      if (onStatsUpdated) onStatsUpdated();
    } catch (err) {
      setRatingError(err.message || "Could not save your rating right now.");
    } finally {
      setIsSubmittingRating(false);
    }
  };

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-8 animate-fadeIn">
      
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={onReturnToStore}
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white transition"
        >
          <ArrowLeft className="w-4 h-4 text-[#1BA657]" /> Back to Store
        </button>

        <button
          onClick={onOpenEmailPreview}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold text-emerald-400 hover:text-emerald-300"
        >
          <Mail className="w-3.5 h-3.5" />
          <span>View Receipt</span>
        </button>
      </div>

      {/* Main Order Success Banner */}
      <div className="p-8 rounded-3xl glass-panel border border-[#1BA657]/40 shadow-[0_0_50px_rgba(27,166,87,0.15)] text-center space-y-6 relative overflow-hidden">
        
        {/* Glow ambient background */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-glow-orb-1 pointer-events-none" />

        {/* Checkmark Badge with Logo */}
        <div className="relative inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-[#111633] border border-[#1BA657] shadow-[0_0_30px_rgba(27,166,87,0.5)] p-2">
          <img src="/logo.png" alt="JTG Logo" className="w-12 h-12 object-contain" />
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#1BA657] flex items-center justify-center text-white">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </div>
        </div>

        <div>
          <span className="px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-widest bg-[#1BA657]/20 border border-[#1BA657]/50 text-[#1BA657]">
            Order Confirmed
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-white mt-3">
            Thank You for Your Order!
          </h1>
          <p className="text-sm text-slate-300 max-w-lg mx-auto mt-2">
            Your purchase of <strong className="text-white">{product.title}</strong> is confirmed. Download your file below or anytime from your Library.
          </p>
        </div>

        {/* Email Notification Callout Banner */}
        <div className="max-w-md mx-auto p-4 rounded-2xl bg-[#111633]/90 border border-emerald-500/40 flex items-center justify-between gap-3 text-left">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <span>Sent to Your Email</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              </div>
              <p className="text-[11px] text-slate-300 font-mono truncate">{customerEmail}</p>
            </div>
          </div>
          <button
            onClick={onOpenEmailPreview}
            className="px-3 py-1.5 rounded-lg glass-button-primary text-xs font-bold shrink-0 flex items-center gap-1"
          >
            <span>Inspect</span>
            <ExternalLink className="w-3 h-3" />
          </button>
        </div>

        {/* Transaction Metadata Card */}
        <div className="max-w-md mx-auto p-4 rounded-2xl bg-[#0a0e29]/90 border border-[rgba(22,44,153,0.35)] text-xs text-slate-300 space-y-2 text-left">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Transaction Reference:</span>
            <div className="flex items-center gap-1.5 font-mono text-white font-bold">
              <span>{reference}</span>
              <button
                onClick={handleCopyRef}
                title="Copy Reference"
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">Delivery Status:</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              Delivered & Active
            </span>
          </div>
        </div>

        {/* Download Trigger Button */}
        <div className="max-w-md mx-auto space-y-3 pt-2">
          <button
            onClick={handleSecureDownload}
            disabled={isDownloading || (downloadStats && downloadStats.remaining <= 0)}
            className={`w-full py-4 rounded-2xl font-black text-base flex items-center justify-center gap-3 transition ${
              downloadStats && downloadStats.remaining <= 0
                ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                : "glass-button-primary shadow-[0_0_30px_rgba(27,166,87,0.5)] hover:scale-[1.02]"
            }`}
          >
            {isDownloading ? (
              <>
                <Loader2 className="w-6 h-6 animate-spin" />
                Preparing Download...
              </>
            ) : downloadStats && downloadStats.remaining <= 0 ? (
              <>
                <ShieldCheck className="w-6 h-6" />
                Download Limit Reached ({MAX_DOWNLOADS}/{MAX_DOWNLOADS})
              </>
            ) : (
              <>
                <Download className="w-6 h-6 animate-bounce" />
                {downloadComplete ? "Download Again" : "Download File"}
              </>
            )}
          </button>

          {downloadError && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-left text-xs text-rose-300">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{downloadError}</span>
            </div>
          )}

          {downloadComplete && downloadStats && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 font-medium space-y-1">
              <div>✓ Download started! Check your device Downloads folder.</div>
              <div className="text-[11px] text-slate-300 font-mono">
                Downloads used: {downloadStats.used}/{MAX_DOWNLOADS} ({downloadStats.remaining} remaining)
              </div>
            </div>
          )}

          <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
            <FileArchive className="w-4 h-4 text-[#FFB800]" />
            <span>{product.downloadSize} • Up to {MAX_DOWNLOADS} downloads</span>
          </div>
        </div>

        {/* Post-Purchase Design Rating + Feedback Survey */}
        <div className="max-w-md mx-auto pt-4 border-t border-[rgba(22,44,153,0.3)] space-y-4">
          <div className="p-4 rounded-2xl bg-[#0a0e29]/80 border border-[rgba(22,44,153,0.35)] space-y-2.5">
            <p className="text-xs font-bold text-white">Rate This Design</p>
            <p className="text-[11px] text-slate-400">
              Your rating updates the live score for <span className="text-slate-200">{product.title}</span> on the store.
            </p>
            <div className="flex items-center justify-center gap-2 py-1">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = (hoverRating || selectedRating) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    disabled={isSubmittingRating}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => handleRateDesign(star)}
                    className="p-1 transition-transform hover:scale-110 disabled:opacity-50 cursor-pointer"
                    title={`Rate ${star} star${star > 1 ? "s" : ""}`}
                  >
                    <Star
                      className={`w-6 h-6 transition-colors ${
                        active ? "fill-[#FFB800] text-[#FFB800]" : "text-slate-600"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            {ratingSaved && (
              <p className="text-[11px] text-emerald-400 font-medium">
                ✓ Thanks! Your {selectedRating}/5 rating has been recorded.
              </p>
            )}
            {ratingError && (
              <p className="text-[11px] text-rose-400">{ratingError}</p>
            )}
          </div>

          <a
            href="https://themes.johnadtradersgroup.name.ng/feedback"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#111633]/80 hover:bg-[#162c99]/30 border border-[rgba(22,44,153,0.35)] text-xs text-slate-200 transition group"
          >
            <span className="flex items-center gap-2 font-semibold">
              <MessageSquare className="w-4 h-4 text-[#1BA657]" />
              Got 1 minute? Share feedback in our short survey
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-white shrink-0" />
          </a>
        </div>

      </div>

      {/* Step-by-Step Setup Guides Accordion */}
      <div className="p-8 rounded-3xl glass-panel border border-[rgba(22,44,153,0.35)] space-y-6">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#1BA657]" />
            How to Install
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Choose your device below for quick setup instructions.
          </p>
        </div>

        {/* OS Selector Tabs */}
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-[#0a0e29] border border-[rgba(22,44,153,0.3)]">
          <button
            onClick={() => setActiveTab("ios")}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              activeTab === "ios"
                ? "bg-[#1BA657] text-white shadow-[0_0_15px_rgba(27,166,87,0.4)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Smartphone className="w-4 h-4" />
            iOS (iPhone / iPad)
          </button>
          <button
            onClick={() => setActiveTab("android")}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              activeTab === "android"
                ? "bg-[#1BA657] text-white shadow-[0_0_15px_rgba(27,166,87,0.4)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Smartphone className="w-4 h-4" />
            Android Setup
          </button>
          <button
            onClick={() => setActiveTab("desktop")}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 ${
              activeTab === "desktop"
                ? "bg-[#1BA657] text-white shadow-[0_0_15px_rgba(27,166,87,0.4)]"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <Monitor className="w-4 h-4" />
            macOS & Windows
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 rounded-2xl bg-[#111633]/60 border border-[#162c99]/30 text-xs sm:text-sm text-slate-200 space-y-4">
          
          {activeTab === "ios" && (
            <div className="space-y-3">
              <h3 className="font-bold text-white text-base text-[#1BA657]">iPhone & iPad Setup</h3>
              <ol className="list-decimal list-inside space-y-2.5 text-slate-300 leading-relaxed">
                <li>If you downloaded a <strong>.ZIP</strong> file, tap it in the <strong>Files</strong> app to unzip it.</li>
                <li>Save the wallpapers to <strong>Photos</strong> and set them in <em>Settings → Wallpaper</em>.</li>
                <li>For theme icons: open the <strong>Shortcuts</strong> app, tap <strong>+</strong>, and choose <em>Open App</em>.</li>
                <li>Pick the app you want to customize (e.g. MetaTrader, Binance, WhatsApp).</li>
                <li>Tap Share → <strong>Add to Home Screen</strong>, tap the icon, choose <em>Choose Photo</em>, and pick your JTG icon.</li>
              </ol>
            </div>
          )}

          {activeTab === "android" && (
            <div className="space-y-3">
              <h3 className="font-bold text-white text-base text-[#1BA657]">Android Setup</h3>
              <ol className="list-decimal list-inside space-y-2.5 text-slate-300 leading-relaxed">
                <li>If you downloaded a <strong>.ZIP</strong> file, extract it using your File Manager.</li>
                <li>Open your Gallery or Files app to set the wallpaper on your Home or Lock screen.</li>
                <li>For custom app icons, use a launcher like <strong>Nova Launcher</strong>, <strong>Lawnchair</strong>, or <strong>Smart Launcher</strong>.</li>
                <li>Long-press an app icon → <em>Edit</em> → tap the icon → select the JTG icon from your extracted folder.</li>
              </ol>
            </div>
          )}

          {activeTab === "desktop" && (
            <div className="space-y-3">
              <h3 className="font-bold text-white text-base text-[#1BA657]">Mac & Windows Setup</h3>
              <ol className="list-decimal list-inside space-y-2.5 text-slate-300 leading-relaxed">
                <li>If you downloaded a <strong>.ZIP</strong> file, extract it on your Mac or PC.</li>
                <li><strong>Wallpapers:</strong> Right-click the image and choose <em>Set Desktop Picture</em> (Mac) or <em>Set as desktop background</em> (Windows).</li>
                <li><strong>Mac Folders:</strong> Right-click a folder → <em>Get Info</em> → drag your custom icon onto the top-left folder icon.</li>
                <li><strong>Windows Folders:</strong> Right-click a folder → <em>Properties</em> → <em>Customize</em> → <em>Change Icon</em>.</li>
              </ol>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
