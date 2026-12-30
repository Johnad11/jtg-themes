import React, { useState, useEffect } from "react";
import { X, Lock, Mail, User, AtSign, ArrowRight, ShieldCheck, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AuthModal({ isOpen, onClose, onSuccess }) {
  const {
    currentUser,
    needsUsername,
    login,
    signup,
    loginWithGoogle,
    resetPassword,
    logout,
    checkUsernameAvailability,
    claimUsername
  } = useAuth();

  const [isSignUp, setIsSignUp] = useState(false);
  const [isForgotPass, setIsForgotPass] = useState(false);
  const [needsUsernameStep, setNeedsUsernameStep] = useState(false);
  const activeUsernameSetup = needsUsernameStep || (Boolean(currentUser) && needsUsername);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState({ state: "idle", message: "" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pre-fill suggested username when an existing JTG Themes user needs to confirm/pick one
  useEffect(() => {
    if (isOpen && activeUsernameSetup && !username && currentUser?.username) {
      const sanitized = currentUser.username.toLowerCase().replace(/[^a-z0-9_]/g, "");
      if (sanitized.length >= 3) {
        setUsername(sanitized.slice(0, 20));
      }
    }
  }, [isOpen, activeUsernameSetup, currentUser?.username, username]);

  // Live debounced username uniqueness check across JTG Journal, Ecosystem & Themes
  useEffect(() => {
    if (!isOpen || (!isSignUp && !activeUsernameSetup)) return;

    const clean = username.trim().toLowerCase().replace(/^@/, "");
    if (!clean) {
      setUsernameStatus({ state: "idle", message: "" });
      return;
    }

    if (!/^[a-z0-9_]{3,20}$/.test(clean)) {
      setUsernameStatus({
        state: "invalid",
        message: "Use 3–20 lowercase letters, numbers, or underscores."
      });
      return;
    }

    let cancelled = false;
    setUsernameStatus({ state: "checking", message: "Checking availability..." });

    const timer = setTimeout(async () => {
      try {
        const res = await checkUsernameAvailability(clean);
        if (cancelled) return;
        if (res.available) {
          setUsernameStatus({
            state: "available",
            message: `@${clean} is available across JTG!`
          });
        } else {
          setUsernameStatus({
            state: "taken",
            message: res.error || `@${clean} is already taken. Choose another.`
          });
        }
      } catch {
        if (!cancelled) {
          setUsernameStatus({ state: "idle", message: "" });
        }
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [username, isSignUp, activeUsernameSetup, isOpen, checkUsernameAvailability]);

  if (!isOpen) return null;

  const resetFormState = () => {
    setError("");
    setInfoMessage("");
    setNeedsUsernameStep(false);
    setUsernameStatus({ state: "idle", message: "" });
  };

  const handleClose = () => {
    if (needsUsername && currentUser) return;
    resetFormState();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setInfoMessage("");

    // Step for first-time Google users or earlier JTG Themes users to claim a unique JTG username
    if (activeUsernameSetup) {
      const clean = username.trim().toLowerCase().replace(/^@/, "");
      if (!/^[a-z0-9_]{3,20}$/.test(clean)) {
        setError("Username must be 3–20 characters (letters, numbers, and underscores only).");
        return;
      }
      setIsSubmitting(true);
      try {
        const result = await claimUsername(clean);
        resetFormState();
        if (onSuccess) onSuccess(result?.user);
        onClose();
      } catch (err) {
        setError(err.message || "Could not reserve username. Please try another.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!email || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (isForgotPass) {
      setIsSubmitting(true);
      try {
        await resetPassword(email);
        setInfoMessage(`Password reset link dispatched to ${email}. Check your inbox!`);
      } catch (err) {
        setError(err.message?.replace("Firebase: ", "") || "Failed to send reset link.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    setIsSubmitting(true);
    try {
      let authResult;
      if (isSignUp) {
        if (!name.trim()) {
          setError("Please enter your full name.");
          setIsSubmitting(false);
          return;
        }
        const cleanUser = username.trim().toLowerCase().replace(/^@/, "");
        if (!/^[a-z0-9_]{3,20}$/.test(cleanUser)) {
          setError("Please choose a valid unique username (3–20 characters: a-z, 0-9, _).");
          setIsSubmitting(false);
          return;
        }
        authResult = await signup(name, email, password, cleanUser);
      } else {
        authResult = await login(email, password);
      }

      if (authResult?.needsUsername) {
        setNeedsUsernameStep(true);
        setInfoMessage("Please choose or confirm a unique JTG username for your account.");
      } else {
        resetFormState();
        if (onSuccess) onSuccess(authResult?.user);
        onClose();
      }
    } catch (err) {
      setError(err.message?.replace("Firebase: ", "") || "Authentication failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setIsSubmitting(true);
    try {
      const authResult = await loginWithGoogle();
      if (authResult?.needsUsername) {
        setNeedsUsernameStep(true);
        setInfoMessage("One last step — pick a unique JTG username for your account.");
      } else {
        resetFormState();
        if (onSuccess) onSuccess(authResult?.user);
        onClose();
      }
    } catch (err) {
      setError(err.message?.replace("Firebase: ", "") || "Google sign-in was cancelled or failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md bg-[#0a0e29] border border-[rgba(22,44,153,0.4)] rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)] overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-[rgba(22,44,153,0.3)] bg-[#111633]/60">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="JTG Logo" className="w-8 h-8 object-contain drop-shadow-[0_0_10px_rgba(27,166,87,0.5)]" />
            <div>
              <h2 className="text-lg font-black text-white">
                {activeUsernameSetup
                  ? "Choose Your JTG Username"
                  : isForgotPass
                  ? "Reset Password"
                  : isSignUp
                  ? "Create JTG Account"
                  : "Sign In to JTG"}
              </h2>
              <span className="text-[10px] text-slate-400 font-mono">Unified JTG Account</span>
            </div>
          </div>
          {!(needsUsername && currentUser) && (
            <button
              onClick={handleClose}
              className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          
          {/* Quick Google Sign In Button */}
          {!isForgotPass && !activeUsernameSetup && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs sm:text-sm flex items-center justify-center gap-3 transition shadow-lg hover:shadow-xl cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-slate-800" />
                <span className="text-[11px] text-slate-500 uppercase tracking-widest font-mono">Or with Email</span>
                <div className="flex-1 h-px bg-slate-800" />
              </div>

              {/* Toggle Tabs */}
              <div className="flex rounded-xl bg-[#111633] p-1 border border-slate-800">
                <button
                  type="button"
                  onClick={() => { setIsSignUp(false); setError(""); setInfoMessage(""); }}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                    !isSignUp ? "bg-[#1BA657] text-white shadow-md" : "text-slate-400 hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setIsSignUp(true); setError(""); setInfoMessage(""); }}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                    isSignUp ? "bg-[#1BA657] text-white shadow-md" : "text-slate-400 hover:text-white"
                  }`}
                >
                  Create Account
                </button>
              </div>
            </>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-400 leading-relaxed">
              {error}
            </div>
          )}

          {infoMessage && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400 leading-relaxed">
              {infoMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {isSignUp && !isForgotPass && !activeUsernameSetup && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Full Name
                </label>
                <div className="relative flex items-center">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  <input
                    type="text"
                    required
                    placeholder="Your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full py-2.5 pl-10 pr-4 rounded-xl bg-[#111633] border border-[#162c99]/40 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#1BA657]"
                  />
                </div>
              </div>
            )}

            {((isSignUp && !isForgotPass) || activeUsernameSetup) && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Unique JTG Username
                </label>
                <div className="relative flex items-center">
                  <AtSign className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. john_fx"
                    value={username}
                    onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                    maxLength={20}
                    className="w-full py-2.5 pl-10 pr-9 rounded-xl bg-[#111633] border border-[#162c99]/40 text-xs text-white font-mono placeholder-slate-500 focus:outline-none focus:border-[#1BA657]"
                  />
                  {usernameStatus.state === "checking" && (
                    <Loader2 className="w-4 h-4 text-slate-400 animate-spin absolute right-3" />
                  )}
                  {usernameStatus.state === "available" && (
                    <CheckCircle2 className="w-4 h-4 text-[#1BA657] absolute right-3" />
                  )}
                  {(usernameStatus.state === "taken" || usernameStatus.state === "invalid") && (
                    <AlertCircle className="w-4 h-4 text-rose-400 absolute right-3" />
                  )}
                </div>
                {usernameStatus.message ? (
                  <p
                    className={`text-[11px] mt-1 ${
                      usernameStatus.state === "available"
                        ? "text-[#1BA657]"
                        : usernameStatus.state === "checking"
                        ? "text-slate-400"
                        : "text-rose-400"
                    }`}
                  >
                    {usernameStatus.message}
                  </p>
                ) : (
                  <p className="text-[10px] text-slate-500 mt-1">
                    Shared across JTG Journal, JTG Ecosystem & JTG Themes (3–20 chars).
                  </p>
                )}
              </div>
            )}

            {!activeUsernameSetup && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Email Address
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full py-2.5 pl-10 pr-4 rounded-xl bg-[#111633] border border-[#162c99]/40 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#1BA657]"
                  />
                </div>
              </div>
            )}

            {!isForgotPass && !activeUsernameSetup && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-300">
                    Password
                  </label>
                  {!isSignUp && (
                    <button
                      type="button"
                      onClick={() => { setIsForgotPass(true); setError(""); setInfoMessage(""); }}
                      className="text-[11px] text-[#1BA657] hover:underline"
                    >
                      Forgot?
                    </button>
                  )}
                </div>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full py-2.5 pl-10 pr-4 rounded-xl bg-[#111633] border border-[#162c99]/40 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#1BA657]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || ((isSignUp || activeUsernameSetup) && usernameStatus.state === "taken")}
              className="w-full py-3 rounded-xl glass-button-primary font-bold text-xs flex items-center justify-center gap-2 shadow-lg mt-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Connecting...</span>
                </>
              ) : (
                <>
                  <span>
                    {activeUsernameSetup
                      ? "Save Username & Continue"
                      : isForgotPass
                      ? "Send Reset Email"
                      : isSignUp
                      ? "Create JTG Account"
                      : "Sign In to Account"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {activeUsernameSetup && (
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  resetFormState();
                  onClose();
                }}
                className="w-full text-center text-xs text-slate-400 hover:text-rose-400 pt-1 transition"
              >
                Use a different account (Sign Out)
              </button>
            )}

            {isForgotPass && (
              <button
                type="button"
                onClick={() => { setIsForgotPass(false); setError(""); setInfoMessage(""); }}
                className="w-full text-center text-xs text-slate-400 hover:text-white pt-1"
              >
                ← Back to Sign In
              </button>
            )}
          </form>

          <div className="pt-3 border-t border-slate-800">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1BA657]" />
              <span>One account across JTG Journal, Ecosystem & Themes</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
