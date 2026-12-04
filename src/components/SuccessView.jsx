import React, { useState } from "react";
import { Download, ArrowLeft, Smartphone, Monitor, Layers, FileArchive, Copy, Check, Mail, ExternalLink, Loader2, AlertTriangle, ShieldCheck } from "lucide-react";
import { getSecureDownloadUrl, MAX_DOWNLOADS } from "../services/downloadService";

export default function SuccessView({
  orderData,
  onReturnToStore,
  onOpenEmailPreview
}) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("ios");
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadComplete, setDownloadComplete] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [downloadStats, setDownloadStats] = useState(null);

  const reference = orderData?.reference || "TRX-JTG-884920-9921";
  const product = orderData?.product || {
    id: "jtg-fx-bull-suite",
    title: "Bull Market FX Trader Suite",
    itemCount: "24 Wallpapers + 64 Custom Icons + 8 Lockscreen Widgets",
    downloadSize: "142 MB (ZIP Bundle)",
    fileFormat: "PNG, SVG, iOS Shortcut File (.shortcut), Wallpapers (4K/8K)",
    downloadUrl: "https://jtgthemes.com/downloads/bundles/jtg-fx-bull-suite-v2.zip"
  };
  const customerEmail = orderData?.email || "trader@jtgthemes.com";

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
    } catch (err) {
      setDownloadError(err.message || "Could not generate secure download link. Please try again.");
    } finally {
      setIsDownloading(false);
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
          <ArrowLeft className="w-4 h-4 text-[#1BA657]" /> Back to Digital Storefront
        </button>

        <button
          onClick={onOpenEmailPreview}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold text-emerald-400 hover:text-emerald-300"
        >
          <Mail className="w-3.5 h-3.5" />
          <span>View Dispatched Email Receipt</span>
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
            Payment Confirmed & Verified
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-white mt-3">
            Payment & Delivery Successful!
          </h1>
          <p className="text-sm text-slate-300 max-w-lg mx-auto mt-2">
            Thank you for purchasing <strong className="text-white">{product.title}</strong>. Your digital bundle and license receipt have been dispatched to your email.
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
                Generating Secure Link...
              </>
            ) : downloadStats && downloadStats.remaining <= 0 ? (
              <>
                <ShieldCheck className="w-6 h-6" />
                Download Limit Reached ({MAX_DOWNLOADS}/{MAX_DOWNLOADS})
              </>
            ) : (
              <>
                <Download className="w-6 h-6 animate-bounce" />
                {downloadComplete ? "Re-Download ZIP Bundle" : "Download ZIP Bundle (Instant)"}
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
              <div>✓ Signed 48-hour download started! Check your device Downloads folder.</div>
              <div className="text-[11px] text-slate-300 font-mono">
                Downloads used: {downloadStats.used}/{MAX_DOWNLOADS} ({downloadStats.remaining} remaining)
              </div>
            </div>
          )}

          <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
            <FileArchive className="w-4 h-4 text-[#FFB800]" />
            <span>Includes: {product.downloadSize} • Max {MAX_DOWNLOADS} Secure Downloads</span>
          </div>
        </div>

      </div>

      {/* Step-by-Step Setup Guides Accordion */}
      <div className="p-8 rounded-3xl glass-panel border border-[rgba(22,44,153,0.35)] space-y-6">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#1BA657]" />
            Step-by-Step Installation Guides
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Follow the tailored setup instructions below for your specific device operating system.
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
              <h3 className="font-bold text-white text-base text-[#1BA657]">iOS Icon & Wallpaper Installation</h3>
              <ol className="list-decimal list-inside space-y-2.5 text-slate-300 leading-relaxed">
                <li>Unzip the downloaded <strong>.ZIP</strong> file into your Files app on iPhone or iPad.</li>
                <li>Save all 4K Wallpapers to your Photos app and set as your Home/Lockscreen background.</li>
                <li>Open the native <strong>Shortcuts App</strong>, tap the <strong>+</strong> button, then select <em>Open App</em>.</li>
                <li>Select your chosen app (e.g. MetaTrader, Binance, WhatsApp).</li>
                <li>Tap the Share icon & select <strong>Add to Home Screen</strong>.</li>
                <li>Tap the icon preview, choose <em>Choose Photo</em>, and select the corresponding custom JTG icon image.</li>
                <li>Repeat for your favorite app icons to complete your dark luxury setup!</li>
              </ol>
            </div>
          )}

          {activeTab === "android" && (
            <div className="space-y-3">
              <h3 className="font-bold text-white text-base text-[#1BA657]">Android Launcher & Icon Pack Guide</h3>
              <ol className="list-decimal list-inside space-y-2.5 text-slate-300 leading-relaxed">
                <li>Extract the downloaded <strong>.ZIP</strong> archive using your preferred File Manager.</li>
                <li>Set the OLED wallpapers via Android Home Screen Settings.</li>
                <li>Install a launcher supporting custom icon replacement (such as <strong>Nova Launcher</strong>, <strong>Lawnchair</strong>, or <strong>Smart Launcher</strong>).</li>
                <li>Long press any app icon on your home screen, select <em>Edit</em>, tap the icon image, and select <em>From Gallery / Files</em>.</li>
                <li>Pick the high-resolution PNG icon from the unzipped JTG Icons folder.</li>
              </ol>
            </div>
          )}

          {activeTab === "desktop" && (
            <div className="space-y-3">
              <h3 className="font-bold text-white text-base text-[#1BA657]">macOS & Windows Customization</h3>
              <ol className="list-decimal list-inside space-y-2.5 text-slate-300 leading-relaxed">
                <li>Unzip the master archive on your Mac or PC.</li>
                <li><strong>Wallpapers:</strong> Right-click any 4K/8K image file and select <em>Set Desktop Picture</em> (macOS) or <em>Set as desktop background</em> (Windows).</li>
                <li><strong>macOS Folders:</strong> Right-click a folder → <em>Get Info</em> → Drag & drop the custom `.icns` file onto the folder icon in the top left.</li>
                <li><strong>Windows Folders:</strong> Right-click folder → <em>Properties</em> → <em>Customize</em> → <em>Change Icon</em> → Browse for `.ico` file.</li>
              </ol>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
