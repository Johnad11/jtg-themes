import React, { useState, useEffect } from "react";
import { Download, ArrowLeft, Smartphone, Monitor, Layers, FileArchive, Copy, Check, Mail, ExternalLink, Loader2, AlertTriangle, ShieldCheck, Star, MessageSquare } from "lucide-react";
import { getSecureDownloadUrl, submitProductRating, MAX_DOWNLOADS } from "../services/downloadService";

export default function SuccessView({
  orderData,
  onReturnToStore,
  onOpenEmailPreview,
  onOpenLibrary,
  onStatsUpdated
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [activeTab, setActiveTab] = useState("ios");
  const [emailStatus, setEmailStatus] = useState("ready");

  // Per-item download & rating state (supports single and multi-item cart checkouts)
  const [downloadingIds, setDownloadingIds] = useState({});
  const [downloadErrors, setDownloadErrors] = useState({});
  const [downloadStatsById, setDownloadStatsById] = useState({});

  const [hoverRatingById, setHoverRatingById] = useState({});
  const [selectedRatingById, setSelectedRatingById] = useState({});
  const [submittingRatingById, setSubmittingRatingById] = useState({});
  const [ratingSavedById, setRatingSavedById] = useState({});
  const [ratingErrorById, setRatingErrorById] = useState({});

  const reference = orderData?.reference || "TRX-JTG-884920-9921";
  const primaryProduct = orderData?.product || {
    id: "jtg-starter-pack-v1",
    title: "JTG STARTER PACK V1",
    itemCount: "Live Wallpaper Bundle (ZIP)",
    downloadSize: "ZIP Bundle",
    fileFormat: "ZIP Archive",
    downloadUrl: "https://themes.johnadtradersgroup.name.ng/?library=open"
  };
  const purchasedItems = orderData?.items?.length ? orderData.items : [primaryProduct];
  const customerEmail = orderData?.email || "";

  useEffect(() => {
    const handleEmailStatus = (e) => {
      if (e.detail?.reference === reference) {
        setEmailStatus(e.detail.status || "ready");
      }
    };
    window.addEventListener("jtg_email_status", handleEmailStatus);
    return () => window.removeEventListener("jtg_email_status", handleEmailStatus);
  }, [reference]);

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(reference);
      setCopyError(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyError(true);
      setTimeout(() => setCopyError(false), 2500);
    }
  };

  const handleSecureDownload = async (targetProduct) => {
    const pid = targetProduct.id;
    setDownloadingIds((prev) => ({ ...prev, [pid]: true }));
    setDownloadErrors((prev) => ({ ...prev, [pid]: "" }));
    try {
      const result = await getSecureDownloadUrl({
        reference,
        productId: pid,
        userEmail: customerEmail
      });
      setDownloadStatsById((prev) => ({
        ...prev,
        [pid]: {
          used: result.downloadsUsed,
          remaining: result.downloadsRemaining
        }
      }));
      window.open(result.url, "_blank");
      if (onStatsUpdated) onStatsUpdated();
    } catch (err) {
      setDownloadErrors((prev) => ({
        ...prev,
        [pid]: err.message || "Could not generate download link. Please try again."
      }));
    } finally {
      setDownloadingIds((prev) => ({ ...prev, [pid]: false }));
    }
  };

  const handleRateDesign = async (targetProduct, stars) => {
    const pid = targetProduct.id;
    setSelectedRatingById((prev) => ({ ...prev, [pid]: stars }));
    setRatingErrorById((prev) => ({ ...prev, [pid]: "" }));
    setSubmittingRatingById((prev) => ({ ...prev, [pid]: true }));
    try {
      await submitProductRating({
        productId: pid,
        reference,
        userEmail: customerEmail,
        rating: stars
      });
      setRatingSavedById((prev) => ({ ...prev, [pid]: true }));
      if (onStatsUpdated) onStatsUpdated();
    } catch (err) {
      setRatingErrorById((prev) => ({
        ...prev,
        [pid]: err.message || "Could not save your rating right now."
      }));
    } finally {
      setSubmittingRatingById((prev) => ({ ...prev, [pid]: false }));
    }
  };

  const isMultiItem = purchasedItems.length > 1;

  return (
    <div className="min-h-screen py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-6 sm:space-y-8 animate-fadeIn">
      
      {/* Top Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onReturnToStore}
          className="flex items-center gap-2 min-h-11 px-2 text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-white transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-emerald-400" /> Back to Store
        </button>

        <div className="flex items-center gap-2">
          {onOpenLibrary && (
            <button
              type="button"
              onClick={onOpenLibrary}
              className="flex items-center gap-1.5 px-3 min-h-11 rounded-xl glass-button-secondary text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-emerald-400" />
              <span>My Downloads</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenEmailPreview}
            className="flex items-center gap-1.5 px-3 min-h-11 rounded-xl glass-button-secondary text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>View Receipt</span>
          </button>
        </div>
      </div>

      {/* Main Order Success Banner */}
      <div className="p-5 sm:p-8 rounded-3xl glass-panel border border-[#1BA657]/40 text-center space-y-6 relative overflow-hidden">
        
        {/* Ambient Accent */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-glow-orb-1 pointer-events-none" />

        {/* Checkmark Badge with Logo & Drawn Check */}
        <div className="relative inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-[#111633] border border-[#1BA657] p-2">
          <img src="/logo.png" alt="JTG Logo" className="w-12 h-12 object-contain" />
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#127A3E] flex items-center justify-center text-white">
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-none stroke-current" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 13l4 4L19 7" className="animate-check-draw" />
            </svg>
          </div>
        </div>

        <div>
          <span className="inline-block px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-widest bg-[#127A3E]/30 border border-[#1BA657]/50 text-emerald-300">
            Order Confirmed
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-white mt-3">
            Thank You for Your Order!
          </h1>
          <p className="text-sm text-slate-300 max-w-lg mx-auto mt-2 leading-relaxed">
            {isMultiItem ? (
              <>
                Your <strong className="text-white">{purchasedItems.length} purchased items</strong> are confirmed and saved to your account. Download each file below or anytime from My Downloads.
              </>
            ) : (
              <>
                Your purchase of <strong className="text-white">{primaryProduct.title}</strong> is confirmed. Download your file below or anytime from your Library.
              </>
            )}
          </p>
        </div>

        {/* Email Notification Callout Banner */}
        <div className="max-w-lg mx-auto p-3.5 sm:p-4 rounded-2xl bg-[#111633]/90 border border-emerald-500/40 flex items-center justify-between gap-3 text-left">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#127A3E]/30 border border-[#1BA657]/40 flex items-center justify-center text-emerald-400 shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <span>
                  {emailStatus === "sent"
                    ? "Receipt Sent to Email"
                    : emailStatus === "failed"
                    ? "Receipt Ready in Library"
                    : "Email Receipt Dispatching"}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 font-mono truncate">{customerEmail || "Your JTG Account"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenEmailPreview}
            className="px-3.5 min-h-11 rounded-xl glass-button-primary text-xs font-bold shrink-0 flex items-center gap-1 cursor-pointer"
          >
            <span>Inspect</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Transaction Metadata Card */}
        <div className="max-w-lg mx-auto p-4 rounded-2xl bg-[#0a0e29]/90 border border-[rgba(30,58,138,0.4)] text-xs text-slate-300 space-y-2 text-left">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-400">Transaction Reference:</span>
            <div className="flex items-center gap-1.5 font-mono text-white font-bold min-w-0">
              <span className="truncate">{reference}</span>
              <button
                type="button"
                onClick={handleCopyRef}
                aria-label="Copy transaction reference"
                title="Copy Reference"
                className="min-w-9 min-h-9 flex items-center justify-center rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          {copyError && (
            <p className="text-[11px] text-amber-300 text-right">Clipboard unavailable — copy reference manually.</p>
          )}

          <div className="flex items-center justify-between">
            <span className="text-slate-400">Delivery Status:</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-[#127A3E]/30 text-emerald-300 border border-[#1BA657]/40">
              Delivered &amp; Active
            </span>
          </div>
        </div>

        {/* Purchased Item Download + Rating Cards */}
        <div className="max-w-lg mx-auto space-y-4 pt-2 text-left">
          {purchasedItems.map((item) => {
            const isDownloading = Boolean(downloadingIds[item.id]);
            const stats = downloadStatsById[item.id];
            const dlError = downloadErrors[item.id];
            const hoverRating = hoverRatingById[item.id] || 0;
            const selectedRating = selectedRatingById[item.id] || 0;
            const isSubmittingRating = Boolean(submittingRatingById[item.id]);
            const ratingSaved = Boolean(ratingSavedById[item.id]);
            const ratingError = ratingErrorById[item.id];

            return (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-[#0a0e29]/85 border border-[rgba(30,58,138,0.4)] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-sm font-extrabold text-white truncate">{item.title}</h2>
                    <p className="text-[11px] text-slate-400 font-mono">
                      {item.downloadSize} • Up to {MAX_DOWNLOADS} downloads
                    </p>
                  </div>
                  <FileArchive className="w-5 h-5 text-[#FFB800] shrink-0" />
                </div>

                <button
                  type="button"
                  onClick={() => handleSecureDownload(item)}
                  disabled={isDownloading || (stats && stats.remaining <= 0)}
                  className={`w-full min-h-12 rounded-xl font-black text-sm flex items-center justify-center gap-2.5 transition ${
                    stats && stats.remaining <= 0
                      ? "bg-slate-800 text-slate-400 cursor-not-allowed"
                      : "glass-button-primary cursor-pointer"
                  }`}
                >
                  {isDownloading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Preparing Download...
                    </>
                  ) : stats && stats.remaining <= 0 ? (
                    <>
                      <ShieldCheck className="w-5 h-5" />
                      Download Limit Reached ({MAX_DOWNLOADS}/{MAX_DOWNLOADS})
                    </>
                  ) : (
                    <>
                      <Download className="w-5 h-5" />
                      {stats ? "Download Again" : "Download File"}
                    </>
                  )}
                </button>

                {dlError && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{dlError}</span>
                  </div>
                )}

                {stats && (
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 font-medium space-y-1 text-center">
                    <div>Download started! Check your device Downloads folder.</div>
                    <div className="text-[11px] text-slate-300 font-mono">
                      Downloads used: {stats.used}/{MAX_DOWNLOADS} ({stats.remaining} remaining)
                    </div>
                  </div>
                )}

                {/* Rate This Design */}
                <div className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white">Rate this design</p>
                    {ratingSaved ? (
                      <p className="text-[11px] text-emerald-400">Thanks! Saved {selectedRating}/5.</p>
                    ) : ratingError ? (
                      <p className="text-[11px] text-rose-400">{ratingError}</p>
                    ) : (
                      <p className="text-[11px] text-slate-400">Updates live store score</p>
                    )}
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = (hoverRating || selectedRating) >= star;
                      return (
                        <button
                          key={star}
                          type="button"
                          disabled={isSubmittingRating}
                          onMouseEnter={() => setHoverRatingById((prev) => ({ ...prev, [item.id]: star }))}
                          onMouseLeave={() => setHoverRatingById((prev) => ({ ...prev, [item.id]: 0 }))}
                          onClick={() => handleRateDesign(item, star)}
                          aria-label={`Rate ${item.title} ${star} star${star > 1 ? "s" : ""}`}
                          className="min-w-10 min-h-11 flex items-center justify-center transition-transform hover:scale-110 disabled:opacity-50 cursor-pointer"
                          title={`Rate ${star} star${star > 1 ? "s" : ""}`}
                        >
                          <Star
                            className={`w-5 h-5 transition-colors ${
                              active ? "fill-[#FFB800] text-[#FFB800]" : "text-slate-500"
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}

          <a
            href="https://themes.johnadtradersgroup.name.ng/feedback"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between px-4 min-h-11 rounded-xl bg-[#111633]/85 hover:bg-[#162c99]/30 border border-[rgba(30,58,138,0.4)] text-xs text-slate-200 transition group"
          >
            <span className="flex items-center gap-2 font-semibold">
              <MessageSquare className="w-4 h-4 text-emerald-400 shrink-0" />
              Got 1 minute? Share feedback in our short survey
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-300 group-hover:text-white shrink-0 ml-2" />
          </a>
        </div>

      </div>

      {/* Step-by-Step Setup Guides */}
      <div className="p-4 sm:p-8 rounded-3xl glass-panel border border-[rgba(30,58,138,0.4)] space-y-5 sm:space-y-6">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-400" />
            How to Install
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Choose your device below for quick setup instructions.
          </p>
        </div>

        {/* OS Selector Tabs */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 p-1.5 rounded-2xl bg-[#0a0e29] border border-[rgba(30,58,138,0.35)]">
          <button
            type="button"
            onClick={() => setActiveTab("ios")}
            className={`flex-1 min-w-[140px] min-h-11 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "ios"
                ? "bg-[#127A3E] text-white"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>iOS (iPhone / iPad)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("android")}
            className={`flex-1 min-w-[140px] min-h-11 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "android"
                ? "bg-[#127A3E] text-white"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>Android Setup</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("desktop")}
            className={`flex-1 min-w-[140px] min-h-11 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "desktop"
                ? "bg-[#127A3E] text-white"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Monitor className="w-4 h-4 shrink-0" />
            <span>macOS &amp; Windows</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-4 sm:p-6 rounded-2xl bg-[#111633]/65 border border-[#1e3a8a]/35 text-xs sm:text-sm text-slate-200 space-y-4">
          
          {activeTab === "ios" && (
            <div className="space-y-3">
              <h3 className="font-bold text-base text-emerald-400">iPhone &amp; iPad Setup</h3>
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
              <h3 className="font-bold text-base text-emerald-400">Android Setup</h3>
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
              <h3 className="font-bold text-base text-emerald-400">Mac &amp; Windows Setup</h3>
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
