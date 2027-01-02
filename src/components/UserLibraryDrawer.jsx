import React, { useState, useEffect, useRef } from "react";
import {
  X, Download, Layers, LogOut, FileArchive,
  Shield, AlertTriangle, Loader2, CheckCircle2, Star, Pencil, RefreshCw, UserCog, Trash2, MailCheck
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getSecureDownloadUrl, submitProductRating, MAX_DOWNLOADS } from "../services/downloadService";
import { useDialogA11y } from "../hooks/useDialogA11y";
import { usePresence } from "../hooks/usePresence";

export default function UserLibraryDrawer({
  isOpen,
  onClose,
  onStatsUpdated,
  initialOpenRecovery = false
}) {
  const {
    currentUser,
    userLibrary,
    logout,
    deleteAccount,
    checkUsernameAvailability,
    claimUsername,
    updateUserProfile,
    resendVerificationEmail,
    refreshVerificationStatus,
    restorePurchasesToLibrary,
    refreshUserLibrary
  } = useAuth();
  const libraryBodyRef = useRef(null);
  const [downloadingId, setDownloadingId]   = useState(null);
  const [downloadErrors, setDownloadErrors] = useState({});
  const [downloadStats, setDownloadStats]   = useState({});
  const [ratingsById, setRatingsById]       = useState({});
  const [ratingBusyId, setRatingBusyId]     = useState(null);
  const [editingUsername, setEditingUsername] = useState(false);
  const [newUsername, setNewUsername]         = useState("");
  const [usernameFeedback, setUsernameFeedback] = useState({ type: "", text: "" });
  const [savingUsername, setSavingUsername]   = useState(false);

  // Unified JTG Profile editor state
  const [showProfilePanel, setShowProfilePanel] = useState(false);
  const [profileForm, setProfileForm] = useState({
    displayName: "",
    photoURL: "",
    tradingStyle: "",
    preferredPair: "",
    bio: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ type: "", text: "" });

  // Email verification & account deletion state
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyFeedback, setVerifyFeedback] = useState({ type: "", text: "" });
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Missing purchase recovery by Paystack reference
  const [showRecovery, setShowRecovery]           = useState(false);
  const [recoverRef, setRecoverRef]               = useState("");
  const [recoverProductId, setRecoverProductId]   = useState("");
  const [recoverChoices, setRecoverChoices]       = useState([]);
  const [recovering, setRecovering]               = useState(false);
  const [recoverFeedback, setRecoverFeedback]     = useState({ type: "", text: "" });

  const { shouldRender, state } = usePresence(isOpen, 260);
  const dialogRef = useDialogA11y(isOpen, onClose);

  useEffect(() => {
    if (isOpen && initialOpenRecovery) {
      setShowRecovery(true);
    }
  }, [isOpen, initialOpenRecovery]);

  useEffect(() => {
    if (currentUser) {
      setProfileForm({
        displayName: currentUser.displayName || "",
        photoURL: currentUser.photoURL?.includes("api.dicebear.com/") ? "" : currentUser.photoURL || "",
        tradingStyle: currentUser.tradingStyle || "",
        preferredPair: currentUser.preferredPair || "",
        bio: currentUser.bio || "",
      });
    }
  }, [currentUser]);

  // Hydrate persisted ratings for the current user
  useEffect(() => {
    if (!currentUser?.email) {
      setRatingsById({});
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem(`jtg_ratings_${currentUser.email.toLowerCase()}`) || "{}");
      const hydrated = { ...saved };
      userLibrary.forEach((item) => {
        const pid = item.product?.id || item.id;
        if (item.userRating && !hydrated[pid]) {
          hydrated[pid] = item.userRating;
        }
      });
      setRatingsById(hydrated);
    } catch {
      setRatingsById({});
    }
  }, [currentUser?.email, userLibrary]);

  if (!shouldRender || !currentUser) return null;

  const handleDownload = async (item) => {
    const productId = item.product?.id || item.id;
    const reference = item.reference;

    if (!reference || reference === "#") {
      setDownloadErrors((prev) => ({
        ...prev,
        [productId]: "Order reference missing. Use 'Missing a purchase?' above with your Paystack reference or email nwabuezejohnad11@gmail.com.",
      }));
      return;
    }

    setDownloadingId(productId);
    setDownloadErrors((prev) => ({ ...prev, [productId]: null }));

    try {
      const result = await getSecureDownloadUrl({
        reference,
        productId,
        userEmail: currentUser?.email,
      });

      setDownloadStats((prev) => ({
        ...prev,
        [productId]: {
          used: result.downloadsUsed,
          remaining: result.downloadsRemaining,
        },
      }));

      window.open(result.url, "_blank");
      if (onStatsUpdated) onStatsUpdated();
    } catch (err) {
      setDownloadErrors((prev) => ({
        ...prev,
        [productId]: err.message || "Download failed. Please try again.",
      }));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleRate = async (item, stars) => {
    const productId = item.product?.id || item.id;
    const reference = item.reference;
    if (!reference || reference === "#") return;

    setRatingBusyId(productId);
    try {
      await submitProductRating({
        productId,
        reference,
        userEmail: currentUser?.email,
        rating: stars,
      });
      setRatingsById((prev) => {
        const next = { ...prev, [productId]: stars };
        try {
          if (currentUser?.email) {
            localStorage.setItem(`jtg_ratings_${currentUser.email.toLowerCase()}`, JSON.stringify(next));
          }
        } catch {}
        return next;
      });
      if (onStatsUpdated) onStatsUpdated();
    } catch (err) {
      setDownloadErrors((prev) => ({
        ...prev,
        [productId]: err.message || "Could not save rating.",
      }));
    } finally {
      setRatingBusyId(null);
    }
  };

  const handleRecoverPurchase = async (e) => {
    e.preventDefault();
    const cleanRef = recoverRef.trim();
    if (!cleanRef) return;

    setRecovering(true);
    setRecoverFeedback({ type: "", text: "" });

    try {
      const res = await fetch("/api/recover-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: cleanRef,
          email: currentUser?.email,
          userUid: currentUser?.uid,
          username: currentUser?.username,
          fallbackProductId: recoverProductId || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 422 && data.needsProductSelection) {
        setRecoverChoices(data.matchingProducts || []);
        setRecoverFeedback({
          type: "info",
          text: `Payment of ₦${data.paidNGN?.toLocaleString()} verified! Select the item you purchased below and click Restore.`,
        });
        setRecovering(false);
        return;
      }

      if (!res.ok) {
        setRecoverFeedback({
          type: "error",
          text: data.error || "Could not restore purchase.",
        });
        setRecovering(false);
        return;
      }

      if (Array.isArray(data.items) && data.items.length > 0) {
        restorePurchasesToLibrary({
          items: data.items,
          reference: data.reference || cleanRef,
        });
      }
      refreshUserLibrary().catch(() => {});

      setRecoverRef("");
      setRecoverProductId("");
      setRecoverChoices([]);
      setRecoverFeedback({
        type: "success",
        text: "Purchase restored! Added to your downloads below.",
      });
      libraryBodyRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setRecoverFeedback({
        type: "error",
        text: "Network error while checking Paystack. Please try again.",
      });
    } finally {
      setRecovering(false);
    }
  };

  const handleSaveUsername = async (e) => {
    e.preventDefault();
    const clean = newUsername.trim().toLowerCase().replace(/^@/, "");
    if (!/^[a-z0-9_]{3,20}$/.test(clean)) {
      setUsernameFeedback({
        type: "error",
        text: "Use 3–20 lowercase letters, numbers, or underscores.",
      });
      return;
    }
    if (clean === currentUser?.username) {
      setEditingUsername(false);
      setUsernameFeedback({ type: "", text: "" });
      return;
    }

    setSavingUsername(true);
    setUsernameFeedback({ type: "", text: "" });
    try {
      const check = await checkUsernameAvailability(clean);
      if (!check.available) {
        setUsernameFeedback({
          type: "error",
          text: check.error || `@${clean} is already taken across JTG.`,
        });
        setSavingUsername(false);
        return;
      }
      await claimUsername(clean);
      setEditingUsername(false);
      setUsernameFeedback({
        type: "success",
        text: `Updated to @${clean} across JTG Ecosystem & Themes.`,
      });
    } catch (err) {
      setUsernameFeedback({
        type: "error",
        text: err.message || "Could not update username.",
      });
    } finally {
      setSavingUsername(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileFeedback({ type: "", text: "" });
    try {
      await updateUserProfile(profileForm);
      setProfileFeedback({
        type: "success",
        text: "Profile saved and synced across JTG Ecosystem, Journal & Themes.",
      });
    } catch (err) {
      setProfileFeedback({
        type: "error",
        text: err.message || "Could not save profile changes.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResendVerification = async () => {
    setVerifyBusy(true);
    setVerifyFeedback({ type: "", text: "" });
    try {
      const res = await resendVerificationEmail();
      if (res.alreadyVerified) {
        await refreshVerificationStatus();
        setVerifyFeedback({ type: "success", text: "Email verified! Cross-site sync active." });
      } else {
        setVerifyFeedback({ type: "success", text: `Verification email sent to ${currentUser?.email}.` });
      }
    } catch (err) {
      setVerifyFeedback({ type: "error", text: err.message || "Could not send verification email." });
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleCheckVerification = async () => {
    setVerifyBusy(true);
    setVerifyFeedback({ type: "", text: "" });
    try {
      const res = await refreshVerificationStatus();
      if (res.emailVerified) {
        setVerifyFeedback({ type: "success", text: "Email verified and unified across JTG!" });
      } else {
        setVerifyFeedback({ type: "info", text: "Not verified yet — click the link in your inbox first." });
      }
    } catch (err) {
      setVerifyFeedback({ type: "error", text: err.message || "Verification check failed." });
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    setDeleteError("");
    try {
      await deleteAccount();
      setConfirmDeleteOpen(false);
      onClose();
    } catch (err) {
      const msg = err?.message || "";
      if (msg.includes("requires-recent-login")) {
        setDeleteError("For security, please sign out and sign back in, then retry deleting your account.");
      } else {
        setDeleteError(msg || "Could not delete account right now.");
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div
      data-state={state}
      className="fixed inset-0 z-50 overflow-hidden bg-black/75 backdrop-blur-sm overlay-backdrop"
    >
      <div className="absolute inset-0" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 max-w-full w-full sm:w-auto flex justify-end pl-0 sm:pl-10">
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="library-drawer-title"
          data-state={state}
          tabIndex={-1}
          className="w-full sm:w-screen sm:max-w-md bg-[#0a0e29] border-l border-[rgba(30,58,138,0.4)] shadow-2xl flex flex-col justify-between focus:outline-none drawer-panel"
        >

          {/* Header */}
          <div className="p-4 sm:p-6 border-b border-[rgba(30,58,138,0.35)] bg-[#111633]/70 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={currentUser?.photoURL || currentUser?.avatar || "/logo.png"}
                  alt=""
                  className="w-10 h-10 rounded-full border border-[#1BA657] p-0.5 bg-[#0a0e29] object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <h2 id="library-drawer-title" className="text-sm font-extrabold text-white truncate">
                      @{currentUser?.username || currentUser?.name || "account"}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setNewUsername(currentUser?.username || "");
                        setUsernameFeedback({ type: "", text: "" });
                        setEditingUsername((v) => !v);
                      }}
                      title="Change username across JTG Ecosystem"
                      aria-label="Edit username"
                      className="min-w-11 min-h-11 flex items-center justify-center rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-white/5 transition cursor-pointer shrink-0"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileFeedback({ type: "", text: "" });
                        setConfirmDeleteOpen(false);
                        setShowProfilePanel((v) => !v);
                      }}
                      title="Edit unified JTG profile"
                      aria-label="Edit unified JTG profile"
                      aria-expanded={showProfilePanel}
                      className="min-w-11 min-h-11 flex items-center justify-center rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-white/5 transition cursor-pointer shrink-0"
                    >
                      <UserCog className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 font-mono truncate">{currentUser?.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close downloads library"
                className="min-w-11 min-h-11 flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editingUsername && (
              <form onSubmit={handleSaveUsername} className="flex gap-2 pt-1">
                <input
                  type="text"
                  aria-label="New JTG username"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                  maxLength={20}
                  placeholder="new_username"
                  className="flex-1 px-3 min-h-11 rounded-xl bg-[#0a0e29] border border-[#1e3a8a]/50 text-xs text-white font-mono focus:outline-none focus:border-[#1BA657]"
                />
                <button
                  type="submit"
                  disabled={savingUsername}
                  className="px-4 min-h-11 rounded-xl glass-button-primary text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {savingUsername ? "Saving..." : "Save"}
                </button>
              </form>
            )}
            {usernameFeedback.text && (
              <p className={`text-[11px] ${usernameFeedback.type === "error" ? "text-rose-400" : "text-emerald-400"}`}>
                {usernameFeedback.text}
              </p>
            )}

            {/* Email Verification Gate Banner */}
            {currentUser && !currentUser.emailVerified && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                <div className="flex items-start gap-2">
                  <MailCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <p className="text-[11px] text-amber-200 leading-relaxed">
                    Verify your email to enable full cross-site profile sync across JTG Ecosystem, Journal &amp; Themes.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={verifyBusy}
                    onClick={handleResendVerification}
                    className="px-3 min-h-9 rounded-lg glass-button-secondary text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    Resend Email
                  </button>
                  <button
                    type="button"
                    disabled={verifyBusy}
                    onClick={handleCheckVerification}
                    className="px-3 min-h-9 rounded-lg glass-button-primary text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    I&apos;ve Verified
                  </button>
                </div>
                {verifyFeedback.text && (
                  <p
                    className={`text-[11px] ${
                      verifyFeedback.type === "error"
                        ? "text-rose-400"
                        : verifyFeedback.type === "info"
                        ? "text-amber-300"
                        : "text-emerald-400"
                    }`}
                  >
                    {verifyFeedback.text}
                  </p>
                )}
              </div>
            )}

            {/* Collapsible Unified JTG Profile Editor */}
            {showProfilePanel && (
              <form onSubmit={handleSaveProfile} className="p-3.5 rounded-xl bg-[#0a0e29] border border-[rgba(30,58,138,0.5)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                    Unified JTG Profile
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteOpen((v) => !v)}
                    className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete Account
                  </button>
                </div>

                {confirmDeleteOpen ? (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2.5">
                    <p className="text-[11px] text-rose-200 leading-relaxed">
                      This permanently deletes your Firebase Auth account, profile, username reservation, and local session across JTG. This cannot be undone.
                    </p>
                    {deleteError && (
                      <p className="text-[11px] text-rose-400">{deleteError}</p>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteOpen(false);
                          setDeleteError("");
                        }}
                        className="flex-1 min-h-9 rounded-lg border border-slate-700 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={deletingAccount}
                        onClick={handleDeleteAccount}
                        className="flex-1 min-h-9 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                      >
                        {deletingAccount ? "Deleting..." : "Confirm Delete"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Display Name</label>
                        <input
                          type="text"
                          value={profileForm.displayName}
                          onChange={(e) => setProfileForm((p) => ({ ...p, displayName: e.target.value }))}
                          placeholder="Your name"
                          className="w-full px-2.5 min-h-9 rounded-lg bg-[#111633] border border-[#1e3a8a]/50 text-xs text-white focus:outline-none focus:border-[#1BA657]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Preferred Pair</label>
                        <input
                          type="text"
                          value={profileForm.preferredPair}
                          onChange={(e) => setProfileForm((p) => ({ ...p, preferredPair: e.target.value }))}
                          placeholder="e.g. XAU/USD, EUR/USD"
                          className="w-full px-2.5 min-h-9 rounded-lg bg-[#111633] border border-[#1e3a8a]/50 text-xs text-white focus:outline-none focus:border-[#1BA657]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Trading Style</label>
                        <input
                          type="text"
                          value={profileForm.tradingStyle}
                          onChange={(e) => setProfileForm((p) => ({ ...p, tradingStyle: e.target.value }))}
                          placeholder="e.g. Swing, Day Trader"
                          className="w-full px-2.5 min-h-9 rounded-lg bg-[#111633] border border-[#1e3a8a]/50 text-xs text-white focus:outline-none focus:border-[#1BA657]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-400 mb-1">Photo URL</label>
                        <input
                          type="url"
                          value={profileForm.photoURL}
                          onChange={(e) => setProfileForm((p) => ({ ...p, photoURL: e.target.value }))}
                          placeholder="https://..."
                          className="w-full px-2.5 min-h-9 rounded-lg bg-[#111633] border border-[#1e3a8a]/50 text-xs text-white focus:outline-none focus:border-[#1BA657]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-slate-400 mb-1">Bio</label>
                      <textarea
                        rows={2}
                        value={profileForm.bio}
                        onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                        placeholder="Short trader bio..."
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#111633] border border-[#1e3a8a]/50 text-xs text-white focus:outline-none focus:border-[#1BA657] resize-none"
                      />
                    </div>

                    {profileFeedback.text && (
                      <p className={`text-[11px] ${profileFeedback.type === "error" ? "text-rose-400" : "text-emerald-400"}`}>
                        {profileFeedback.text}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="w-full min-h-9 rounded-lg glass-button-primary text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {savingProfile ? "Saving Profile..." : "Save Profile"}
                    </button>
                  </>
                )}
              </form>
            )}
          </div>

          {/* Body */}
          <div ref={libraryBodyRef} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-400" />
                My Downloads ({userLibrary.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowRecovery((v) => !v);
                  setRecoverFeedback({ type: "", text: "" });
                }}
                className="min-h-11 px-2 text-xs font-semibold text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Missing a purchase?
              </button>
            </div>

            {showRecovery && (
              <form
                onSubmit={handleRecoverPurchase}
                className="p-3.5 rounded-xl bg-[#111633] border border-[#1BA657]/40 space-y-2.5"
              >
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Paid on Paystack and the page refreshed? Paste the transaction reference from your Paystack receipt email to unlock it immediately:
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    aria-label="Paystack transaction reference"
                    placeholder="e.g. TRX-JTG-693367-3048"
                    value={recoverRef}
                    onChange={(e) => {
                      setRecoverRef(e.target.value);
                      setRecoverChoices([]);
                      setRecoverProductId("");
                    }}
                    className="flex-1 px-3 min-h-11 rounded-xl bg-[#0a0e29] border border-[#1e3a8a]/50 text-xs text-white font-mono placeholder-slate-400 focus:outline-none focus:border-[#1BA657]"
                  />
                  <button
                    type="submit"
                    disabled={recovering}
                    className="px-4 min-h-11 rounded-xl glass-button-primary text-xs font-bold disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {recovering ? "Checking..." : "Restore"}
                  </button>
                </div>

                {recoverChoices.length > 0 && (
                  <select
                    required
                    value={recoverProductId}
                    onChange={(e) => setRecoverProductId(e.target.value)}
                    className="w-full px-3 min-h-11 rounded-xl bg-[#0a0e29] border border-[#1e3a8a]/50 text-xs text-white focus:outline-none focus:border-[#1BA657]"
                  >
                    <option value="">Select the item you paid for...</option>
                    {recoverChoices.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} (₦{p.priceNGN.toLocaleString()})
                      </option>
                    ))}
                  </select>
                )}

                {recoverFeedback.text && (
                  <p
                    className={`text-[11px] leading-relaxed ${
                      recoverFeedback.type === "error"
                        ? "text-rose-400"
                        : recoverFeedback.type === "info"
                        ? "text-amber-300"
                        : "text-emerald-400"
                    }`}
                  >
                    {recoverFeedback.text}
                  </p>
                )}
              </form>
            )}

            {/* Download policy info banner */}
            {userLibrary.length > 0 && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-[#111633] border border-[rgba(30,58,138,0.35)]">
                <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Each purchase includes up to{" "}
                  <span className="text-white font-bold">{MAX_DOWNLOADS} downloads</span>.
                  Download links expire shortly after opening. Need a reset? Email{" "}
                  <span className="text-emerald-400">nwabuezejohnad11@gmail.com</span>.
                </p>
              </div>
            )}

            {/* Empty state */}
            {userLibrary.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[#111633] flex items-center justify-center border border-slate-800">
                  <FileArchive className="w-6 h-6 text-slate-400" />
                </div>
                <p className="text-slate-200 text-xs font-medium">No purchases yet.</p>
                <p className="text-slate-400 text-[11px] max-w-xs">
                  Everything you buy with your JTG account appears here so you can re-download anytime.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 min-h-11 rounded-xl glass-button-primary font-bold text-xs mt-2 cursor-pointer"
                >
                  Browse Store
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {userLibrary.map((item) => {
                  const productId   = item.product?.id || item.id;
                  const isLoading   = downloadingId === productId;
                  const error       = downloadErrors[productId];
                  const stats       = downloadStats[productId];
                  const limitReached = error?.includes("limit reached");

                  return (
                    <div
                      key={item.id || item.reference || productId}
                      className="p-4 rounded-2xl bg-[#111633]/75 border border-[rgba(30,58,138,0.35)] space-y-3"
                    >
                      {/* Product info row */}
                      <div className="flex items-start gap-3">
                        <img
                          src={item.product?.previews?.[0]?.url}
                          alt={item.product?.title || "Purchased wallpaper"}
                          className="w-16 h-16 object-cover rounded-xl border border-slate-700/50 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#127A3E]/30 text-emerald-300">
                            Personal License
                          </span>
                          <h3 className="text-xs font-bold text-white truncate mt-1">
                            {item.product?.title}
                          </h3>
                          <p className="text-[11px] text-slate-400 font-mono truncate">Ref: {item.reference}</p>
                        </div>
                      </div>

                      {/* Download usage counter */}
                      {stats && (
                        <div className="flex items-center gap-2 text-[11px] text-slate-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>
                            {stats.used}/{MAX_DOWNLOADS} downloads used
                          </span>
                          <span className="text-slate-500">•</span>
                          <span className={stats.remaining <= 1 ? "text-amber-300 font-bold" : ""}>
                            {stats.remaining} remaining
                          </span>
                        </div>
                      )}

                      {/* Error message */}
                      {error && (
                        <div className="flex items-start gap-1.5 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                          <p className="text-[11px] text-rose-300 leading-relaxed">{error}</p>
                        </div>
                      )}

                      {/* Rate this design */}
                      {item.reference && item.reference !== "#" && (
                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/70">
                          <span className="text-[11px] text-slate-300">
                            {ratingsById[productId] ? `Rated ${ratingsById[productId]}/5` : "Rate this design:"}
                          </span>
                          <div className="flex items-center">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                disabled={ratingBusyId === productId}
                                onClick={() => handleRate(item, star)}
                                aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                                className="min-w-9 min-h-11 flex items-center justify-center transition-transform hover:scale-110 disabled:opacity-50 cursor-pointer"
                                title={`Rate ${star} star${star > 1 ? "s" : ""}`}
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    (ratingsById[productId] || 0) >= star
                                      ? "fill-[#FFB800] text-[#FFB800]"
                                      : "text-slate-500 hover:text-slate-300"
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Download bar */}
                      <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-400 font-mono">
                          {item.product?.downloadSize}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDownload(item)}
                          disabled={isLoading || limitReached}
                          className={`px-4 min-h-11 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                            limitReached
                              ? "bg-slate-800 text-slate-400 cursor-not-allowed"
                              : isLoading
                              ? "glass-button-primary opacity-70 cursor-not-allowed"
                              : "glass-button-primary cursor-pointer"
                          }`}
                        >
                          {isLoading ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Generating…
                            </>
                          ) : limitReached ? (
                            <>
                              <Shield className="w-3.5 h-3.5" />
                              Limit Reached
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              Download
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-4 sm:p-6 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[rgba(30,58,138,0.35)] bg-[#111633]/85 flex items-center justify-between">
            <button
              type="button"
              onClick={() => { logout(); onClose(); }}
              className="flex items-center gap-2 min-h-11 px-2 text-xs font-semibold text-rose-400 hover:text-rose-300 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
            <span className="text-[11px] text-slate-400 font-mono">© {new Date().getFullYear()} Johnad Traders Group</span>
          </div>

        </div>
      </div>
    </div>
  );
}
