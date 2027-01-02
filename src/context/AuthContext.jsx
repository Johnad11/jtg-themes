import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import {
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile
} from "firebase/auth";
import {
  doc,
  setDoc,
  onSnapshot,
  serverTimestamp,
  arrayUnion
} from "firebase/firestore";
import { auth, db } from "../firebase";
import { PRODUCTS } from "../data/themesData";
import {
  normalizeEmail,
  normalizeUsername,
  isValidUsername,
  toMillis,
  isEcosystemRecord,
  PROFILE_FIELDS
} from "../../shared/jtgProfileEngine";
import {
  clearLegacyEmailCookie,
  setJtgUsernameCookie,
  clearJtgUsernameCookie
} from "../utils/cookieHelper";
import {
  checkUsernameAvailabilityRemote,
  reconcileUserProfile,
  claimOrChangeUsername,
  updateUnifiedProfile,
  deleteUnifiedAccount
} from "../services/userSyncService";

const AuthContext = createContext();

// Auto sign-out after 3 hours so users returning later must sign in again
const SESSION_MAX_AGE_MS = 3 * 60 * 60 * 1000;
const SESSION_TIMESTAMP_KEY = "jtg_login_at";

const hydrateLibraryEntry = (entry) => {
  if (!entry) return null;
  const pid = entry.product?.id || entry.id;
  const catalogMatch = PRODUCTS.find((p) => p.id === pid);
  if (entry.product) {
    return catalogMatch ? { ...entry, product: { ...catalogMatch, ...entry.product } } : entry;
  }
  return catalogMatch ? { ...entry, product: catalogMatch } : entry;
};

const mergeLibraryEntries = (incoming = [], existing = []) => {
  const seen = new Set();
  const result = [];
  const pushUnique = (raw) => {
    const item = hydrateLibraryEntry(raw);
    if (!item) return;
    const pid = item.product?.id || item.id || "";
    const ref = item.reference || "";
    const key = ref && ref !== "#" ? `${pid}::${ref}` : pid;
    if (!pid || seen.has(key)) return;
    seen.add(key);
    result.push(item);
  };
  incoming.forEach(pushUnique);
  existing.forEach(pushUnique);
  return result;
};

const getSessionRemainingMs = () => {
  try {
    const raw = localStorage.getItem(SESSION_TIMESTAMP_KEY);
    if (!raw) return 0;
    const loginAt = Number(raw);
    if (!Number.isFinite(loginAt) || loginAt <= 0) return 0;
    const elapsed = Date.now() - loginAt;
    if (elapsed < 0 || elapsed >= SESSION_MAX_AGE_MS) return 0;
    return SESSION_MAX_AGE_MS - elapsed;
  } catch {
    return 0;
  }
};

const isSessionExpired = () => getSessionRemainingMs() <= 0;

const markSessionLogin = () => {
  try {
    localStorage.setItem(SESSION_TIMESTAMP_KEY, String(Date.now()));
  } catch {}
};

const clearSessionStorage = (uid = "", email = "") => {
  try {
    localStorage.removeItem("jtg_user_session");
    localStorage.removeItem(SESSION_TIMESTAMP_KEY);
    if (uid) localStorage.removeItem(`jtg_username_${uid}`);
    if (email) {
      const cleanEmail = normalizeEmail(email);
      localStorage.removeItem(`jtg_library_${cleanEmail}`);
      localStorage.removeItem(`jtg_ratings_${cleanEmail}`);
    }
  } catch {}
};

const buildAvatarUrl = (photoURL, email) => {
  if (photoURL && String(photoURL).trim()) return String(photoURL).trim();
  const cleanEmail = normalizeEmail(email);
  return cleanEmail ? `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(cleanEmail)}` : "/logo.png";
};

const formatCurrentUser = (firebaseUser, profile = {}) => {
  const cleanEmail = normalizeEmail(profile.email || firebaseUser?.email);
  const cleanHandle = normalizeUsername(profile.username);
  const validHandle = isValidUsername(cleanHandle) ? cleanHandle : "";
  const displayName =
    String(profile.displayName || firebaseUser?.displayName || "").trim() ||
    validHandle ||
    "Trader";

  return {
    uid: firebaseUser.uid,
    username: validHandle,
    name: validHandle || displayName,
    displayName,
    email: cleanEmail,
    emailVerified: Boolean(firebaseUser.emailVerified),
    photoURL: buildAvatarUrl(profile.photoURL || firebaseUser.photoURL, cleanEmail),
    tradingStyle: String(profile.tradingStyle || "").trim(),
    preferredPair: String(profile.preferredPair || "").trim(),
    bio: String(profile.bio || "").trim(),
    source: profile.source || "jtg-themes",
    ecosystemPrimary: Boolean(profile.ecosystemPrimary),
    needsUsernameReset: Boolean(profile.needsUsernameReset),
    isAnonymous: Boolean(firebaseUser.isAnonymous),
  };
};

export function AuthProvider({ children }) {
  const [launchUsernameHint, setLaunchUsernameHint] = useState("");

  const [currentUser, setCurrentUser] = useState(() => {
    clearLegacyEmailCookie();
    try {
      if (isSessionExpired()) {
        clearSessionStorage();
        return null;
      }
      const saved = localStorage.getItem("jtg_user_session");
      const parsed = saved ? JSON.parse(saved) : null;
      if (!parsed || !parsed.uid) return null;
      return parsed;
    } catch {
      return null;
    }
  });

  const [userLibrary, setUserLibrary] = useState([]);
  const [needsUsername, setNeedsUsername] = useState(false);
  const [loading, setLoading] = useState(true);
  const lastReconcileAtRef = useRef(0);
  const latestUserDocTimeRef = useRef(0);
  const latestUserDocEcoRef = useRef(false);

  const persistUserToClientState = useCallback((firebaseUser, profileData) => {
    const formatted = formatCurrentUser(firebaseUser, profileData);
    const missingHandle = !formatted.username || Boolean(formatted.needsUsernameReset);

    setCurrentUser(formatted);
    setNeedsUsername(missingHandle);

    try {
      if (formatted.username) {
        localStorage.setItem(`jtg_username_${firebaseUser.uid}`, formatted.username);
        setJtgUsernameCookie(formatted.username);
        setLaunchUsernameHint(formatted.username);
      } else {
        localStorage.removeItem(`jtg_username_${firebaseUser.uid}`);
      }
      localStorage.setItem("jtg_user_session", JSON.stringify(formatted));
    } catch {}

    return formatted;
  }, []);

  // Reconcile & sync user profile + library from Firestore (trusting Firestore over localStorage)
  const fetchUserData = useCallback(
    async (firebaseUser) => {
      if (!firebaseUser) {
        setUserLibrary([]);
        setNeedsUsername(false);
        return null;
      }

      const cleanEmail = normalizeEmail(firebaseUser.email);
      let localLibrary = [];
      try {
        if (cleanEmail) {
          const saved = localStorage.getItem(`jtg_library_${cleanEmail}`);
          if (saved) localLibrary = JSON.parse(saved);
        }
      } catch {
        localLibrary = [];
      }

      try {
        const reconciled = await reconcileUserProfile(firebaseUser);
        if (reconciled) {
          const rawFirestorePurchases =
            reconciled.themes?.purchasedThemes || reconciled.library || [];
          const combined = mergeLibraryEntries(rawFirestorePurchases, localLibrary);

          setUserLibrary(combined);
          try {
            if (cleanEmail) {
              localStorage.setItem(`jtg_library_${cleanEmail}`, JSON.stringify(combined));
            }
          } catch {}

          return persistUserToClientState(firebaseUser, reconciled);
        }
      } catch (err) {
        console.warn("Firestore user lookup notice:", err);
      }

      const fallbackUser = persistUserToClientState(firebaseUser, {
        username: "",
        displayName: firebaseUser.displayName || "",
        photoURL: firebaseUser.photoURL || "",
      });
      setUserLibrary(localLibrary);
      return fallbackUser;
    },
    [persistUserToClientState]
  );

  // Listen to Firebase Auth changes + live onSnapshot on BOTH users/{uid} and email_usernames/{cleanEmail}
  useEffect(() => {
    clearLegacyEmailCookie();
    let unsubscribeUserDoc = () => {};
    let unsubscribeEmailDoc = () => {};

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      unsubscribeUserDoc();
      unsubscribeEmailDoc();
      unsubscribeUserDoc = () => {};
      unsubscribeEmailDoc = () => {};

      if (firebaseUser) {
        if (isSessionExpired()) {
          clearSessionStorage(firebaseUser.uid, firebaseUser.email);
          clearJtgUsernameCookie();
          setLaunchUsernameHint("");
          setCurrentUser(null);
          setUserLibrary([]);
          setNeedsUsername(false);
          try {
            await signOut(auth);
          } catch {}
          setLoading(false);
          return;
        }

        // Hydrate immediately using uid-specific cached username while Firestore loads,
        // then overwrite with authoritative Firestore data.
        const cleanEmail = normalizeEmail(firebaseUser.email);
        let cachedUidUsername = "";
        try {
          cachedUidUsername = localStorage.getItem(`jtg_username_${firebaseUser.uid}`) || "";
        } catch {}
        const initialUser = formatCurrentUser(firebaseUser, {
          username: cachedUidUsername || "",
          displayName: firebaseUser.displayName || "",
          photoURL: firebaseUser.photoURL || "",
        });
        setCurrentUser(initialUser);

        await fetchUserData(firebaseUser);

        // 1) Real-time listener on users/{uid}
        try {
          const userDocRef = doc(db, "users", firebaseUser.uid);
          unsubscribeUserDoc = onSnapshot(
            userDocRef,
            (snap) => {
              if (!snap.exists()) return;
              const data = snap.data() || {};
              latestUserDocTimeRef.current = toMillis(data.updatedAt) || toMillis(data.createdAt) || 0;
              latestUserDocEcoRef.current = isEcosystemRecord(data);

              const rawPurchases = data.themes?.purchasedThemes || data.library || [];
              if (Array.isArray(rawPurchases) && rawPurchases.length > 0) {
                setUserLibrary((prev) => {
                  const merged = mergeLibraryEntries(rawPurchases, prev);
                  try {
                    if (cleanEmail) {
                      localStorage.setItem(`jtg_library_${cleanEmail}`, JSON.stringify(merged));
                    }
                  } catch {}
                  return merged;
                });
              }

              const fsUsername = normalizeUsername(data.username || data.ecosystem?.username);
              const validFsUsername = isValidUsername(fsUsername) ? fsUsername : "";
              const resetRequired = Boolean(data.needsUsernameReset) || !validFsUsername;

              setNeedsUsername(resetRequired);
              setCurrentUser((prev) => {
                const next = formatCurrentUser(firebaseUser, {
                  ...(prev || {}),
                  ...data,
                  username: validFsUsername,
                });
                try {
                  if (validFsUsername) {
                    localStorage.setItem(`jtg_username_${firebaseUser.uid}`, validFsUsername);
                    setJtgUsernameCookie(validFsUsername);
                    setLaunchUsernameHint(validFsUsername);
                  } else {
                    localStorage.removeItem(`jtg_username_${firebaseUser.uid}`);
                  }
                  localStorage.setItem("jtg_user_session", JSON.stringify(next));
                } catch {}
                return next;
              });
            },
            () => {}
          );
        } catch {}

        // 2) Real-time listener on email_usernames/{cleanEmail} (strictly when verified)
        if (firebaseUser.emailVerified && cleanEmail) {
          try {
            const emailDocRef = doc(db, "email_usernames", cleanEmail);
            unsubscribeEmailDoc = onSnapshot(
              emailDocRef,
              (snap) => {
                if (!snap.exists()) return;
                const data = snap.data() || {};
                const emailDocTime = toMillis(data.updatedAt) || toMillis(data.createdAt) || 0;
                const emailIsEco = data.source === "jtg-ecosystem";
                const userIsEco = latestUserDocEcoRef.current;

                // Respect priority: if users/{uid} is ecosystemPrimary and email_usernames isn't, or users/{uid} is strictly newer, keep users/{uid}
                const shouldAdoptFromEmailMap =
                  (emailIsEco && !userIsEco) ||
                  emailDocTime > latestUserDocTimeRef.current;

                const mappedHandle = normalizeUsername(data.username);
                const validMappedHandle = isValidUsername(mappedHandle) ? mappedHandle : "";

                let needsBgReconcile = false;

                setCurrentUser((prev) => {
                  if (!prev || prev.uid !== firebaseUser.uid) return prev;

                  const patch = { ...prev };
                  let changed = false;

                  if (validMappedHandle && validMappedHandle !== prev.username && shouldAdoptFromEmailMap) {
                    patch.username = validMappedHandle;
                    patch.name = validMappedHandle;
                    patch.needsUsernameReset = false;
                    changed = true;
                    needsBgReconcile = true;
                    setNeedsUsername(false);
                    try {
                      localStorage.setItem(`jtg_username_${firebaseUser.uid}`, validMappedHandle);
                      setJtgUsernameCookie(validMappedHandle);
                      setLaunchUsernameHint(validMappedHandle);
                    } catch {}
                  }

                  for (const field of PROFILE_FIELDS) {
                    const incomingVal = typeof data[field] === "string" ? data[field].trim() : "";
                    if (!incomingVal) continue;
                    if (
                      incomingVal !== prev[field] &&
                      (shouldAdoptFromEmailMap || !prev[field])
                    ) {
                      patch[field] = incomingVal;
                      changed = true;
                    }
                  }

                  if (!changed) return prev;
                  try {
                    localStorage.setItem("jtg_user_session", JSON.stringify(patch));
                  } catch {}
                  return patch;
                });

                if (needsBgReconcile && Date.now() - lastReconcileAtRef.current > 3000) {
                  lastReconcileAtRef.current = Date.now();
                  reconcileUserProfile(firebaseUser).catch(() => {});
                }
              },
              () => {}
            );
          } catch {}
        }
      } else {
        clearSessionStorage();
        setLaunchUsernameHint("");
        setCurrentUser(null);
        setUserLibrary([]);
        setNeedsUsername(false);
      }
      setLoading(false);
    });

    return () => {
      unsubscribeUserDoc();
      unsubscribeEmailDoc();
      unsubscribeAuth();
    };
  }, [fetchUserData]);

  // Check if a username is available across JTG Journal, Ecosystem & Themes
  const checkUsernameAvailability = useCallback(async (rawUsername) => {
    return checkUsernameAvailabilityRemote(rawUsername, {
      uid: auth.currentUser?.uid || "",
      email: auth.currentUser?.email || "",
    });
  }, []);

  // Claim or change a unique username inside an atomic Firestore transaction
  const claimUsername = useCallback(
    async (rawUsername) => {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        throw new Error("Please sign in first before setting a username.");
      }

      const claimed = await claimOrChangeUsername(firebaseUser, rawUsername);
      try {
        await updateProfile(firebaseUser, {
          displayName: claimed.displayName || firebaseUser.displayName || claimed.username,
        });
      } catch {}

      const updatedUser = persistUserToClientState(firebaseUser, claimed);
      await fetchUserData(firebaseUser);
      return { success: true, user: updatedUser };
    },
    [fetchUserData, persistUserToClientState]
  );

  // Update complete unified profile fields (displayName, photoURL, tradingStyle, preferredPair, bio)
  const updateUserProfile = useCallback(
    async (updates) => {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        throw new Error("Please sign in first to update your profile.");
      }
      const saved = await updateUnifiedProfile(firebaseUser, updates);
      if (saved.displayName && saved.displayName !== firebaseUser.displayName) {
        try {
          await updateProfile(firebaseUser, { displayName: saved.displayName });
        } catch {}
      }
      const updatedUser = persistUserToClientState(firebaseUser, saved);
      return { success: true, user: updatedUser };
    },
    [persistUserToClientState]
  );

  // Resend verification email for unverified email/password signups
  const resendVerificationEmail = useCallback(async () => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) throw new Error("Please sign in first.");
    if (firebaseUser.emailVerified) return { alreadyVerified: true };
    await sendEmailVerification(firebaseUser);
    return { sent: true };
  }, []);

  // Reload auth user & run cross-site reconciliation once verified
  const refreshVerificationStatus = useCallback(async () => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) return { emailVerified: false };
    await firebaseUser.reload();
    const updatedUser = auth.currentUser;
    const verified = Boolean(updatedUser?.emailVerified);
    if (verified) {
      await fetchUserData(updatedUser);
    }
    return { emailVerified: verified };
  }, [fetchUserData]);

  // Google Sign In (emailVerified === true -> triggers full reconciliation)
  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    markSessionLogin();
    let result;
    try {
      result = await signInWithPopup(auth, provider);
    } catch (err) {
      clearSessionStorage();
      throw err;
    }
    markSessionLogin();
    const user = result.user;
    const reconciledUser = await fetchUserData(user);
    const missingUsername = !reconciledUser?.username || Boolean(reconciledUser?.needsUsernameReset);
    setNeedsUsername(missingUsername);
    return { success: true, needsUsername: missingUsername, user: reconciledUser };
  };

  // Email & Password Login
  const login = async (email, password) => {
    markSessionLogin();
    let userCredential;
    try {
      userCredential = await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      clearSessionStorage();
      throw err;
    }
    markSessionLogin();
    const user = userCredential.user;
    const reconciledUser = await fetchUserData(user);
    const missingUsername = !reconciledUser?.username || Boolean(reconciledUser?.needsUsernameReset);
    setNeedsUsername(missingUsername);
    return { success: true, needsUsername: missingUsername, user: reconciledUser };
  };

  // Email & Password Sign Up (enforces unique username & email verification gate)
  const signup = async (name, email, password, chosenUsername) => {
    const cleanUsername = normalizeUsername(chosenUsername);
    if (!isValidUsername(cleanUsername)) {
      throw new Error("Username must be 3–20 characters (letters, numbers, and underscores only).");
    }

    const cleanEmail = normalizeEmail(email);

    // 1. Check uniqueness across all JTG sites before creating auth account
    const check = await checkUsernameAvailability(cleanUsername);
    if (!check.available) {
      throw new Error(
        check.error || `@${cleanUsername} is already taken`
      );
    }

    // 2. Create Firebase Auth account
    markSessionLogin();
    let userCredential;
    try {
      userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    } catch (err) {
      clearSessionStorage();
      throw err;
    }
    markSessionLogin();
    const user = userCredential.user;

    const cleanDisplayName = String(name || "").trim() || cleanUsername;
    try {
      await updateProfile(user, { displayName: cleanDisplayName });
    } catch (e) {
      console.warn("Could not update profile displayName:", e);
    }

    // 3. Send verification email (unverified account will NOT write email_usernames/{cleanEmail} until verified)
    try {
      await sendEmailVerification(user);
    } catch (verErr) {
      console.warn("Verification email notice:", verErr);
    }

    // 4. Atomically reserve username & create users/{uid} (emailVerified is false, so email_usernames is gated)
    const claimed = await claimOrChangeUsername(user, cleanUsername, {
      displayName: cleanDisplayName,
    });

    const formatted = persistUserToClientState(user, claimed);
    return { success: true, user: formatted };
  };

  // Logout
  const logout = useCallback(async () => {
    const uid = auth.currentUser?.uid || currentUser?.uid || "";
    const email = auth.currentUser?.email || currentUser?.email || "";
    clearSessionStorage(uid, email);
    clearJtgUsernameCookie();
    setLaunchUsernameHint("");
    setCurrentUser(null);
    setUserLibrary([]);
    setNeedsUsername(false);
    try {
      await signOut(auth);
    } catch (e) {
      console.warn("Firebase signout error:", e);
    }
  }, [currentUser?.uid, currentUser?.email]);

  // Enforce the 3-hour session expiry while tabs stay open, return from background, or sign out in another tab
  useEffect(() => {
    if (!currentUser) return undefined;

    const enforceExpiry = () => {
      if (isSessionExpired()) {
        logout();
      }
    };

    const remainingMs = getSessionRemainingMs();
    const delayMs = remainingMs > 0 ? remainingMs + 250 : 0;

    const timerId = window.setTimeout(enforceExpiry, delayMs);
    const onVisibility = () => {
      if (document.visibilityState === "visible") enforceExpiry();
    };
    const onStorage = (e) => {
      if (e.key === SESSION_TIMESTAMP_KEY || e.key === "jtg_user_session") {
        if (!localStorage.getItem("jtg_user_session") || isSessionExpired()) {
          logout();
        }
      }
    };

    window.addEventListener("focus", enforceExpiry);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("storage", onStorage);

    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener("focus", enforceExpiry);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("storage", onStorage);
    };
  }, [currentUser, logout]);

  // Account Deletion: Auth user + users/{uid} + usernames/{cleanUsername} + email_usernames/{cleanEmail} + caches + cookies
  const deleteAccount = useCallback(async () => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) {
      throw new Error("Please sign in first to delete your account.");
    }
    const uid = firebaseUser.uid;
    const email = firebaseUser.email || currentUser?.email || "";

    await deleteUnifiedAccount(firebaseUser);

    clearSessionStorage(uid, email);
    try {
      localStorage.removeItem("jtg_pending_payment");
    } catch {}
    clearJtgUsernameCookie();
    setLaunchUsernameHint("");
    setCurrentUser(null);
    setUserLibrary([]);
    setNeedsUsername(false);

    try {
      await signOut(auth);
    } catch {}
  }, [currentUser?.email]);

  // Password Reset
  const resetPassword = async (email) => {
    return sendPasswordResetEmail(auth, normalizeEmail(email));
  };

  // Add purchased product & persist to both Firestore and localStorage
  const addPurchasedProduct = async (orderData) => {
    const targetEmail = normalizeEmail(currentUser?.email || orderData.email);
    const storageKey = `jtg_library_${targetEmail}`;

    const newPurchaseItem = {
      id: orderData.product.id,
      reference: orderData.reference,
      purchasedAt: new Date().toISOString(),
      product: orderData.product,
      email: targetEmail
    };

    let currentItems = [];
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) currentItems = JSON.parse(saved);
    } catch {}

    const alreadyExists = currentItems.some(
      (item) => (item.product?.id || item.id) === orderData.product?.id
    );
    let updated = currentItems;
    if (!alreadyExists) {
      updated = [newPurchaseItem, ...currentItems];
      try {
        localStorage.setItem(storageKey, JSON.stringify(updated));
      } catch {}
      setUserLibrary(updated);
    }

    // Persist order via serverless Admin endpoint (bypasses restrictive client Firestore rules)
    try {
      const orderRes = await fetch("/api/record-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: orderData.reference,
          email: targetEmail,
          userUid: currentUser?.uid || auth.currentUser?.uid || "guest",
          username: currentUser?.username || "guest",
          product: {
            id: orderData.product.id,
            title: orderData.product.title,
            priceNGN: orderData.product.priceNGN,
            priceUSD: orderData.product.priceUSD,
            deviceType: orderData.product.deviceType,
            downloadUrl:
              orderData.product.downloadUrl || "https://themes.johnadtradersgroup.name.ng/?library=open"
          },
          licenseAcceptedAt: orderData.licenseAcceptedAt || new Date().toISOString(),
          promoCode: orderData.promoCode || ""
        })
      });

      if (!orderRes.ok) {
        const errData = await orderRes.json().catch(() => ({}));
        console.warn("Server order record notice:", errData.error || orderRes.status);
      }
    } catch (serverErr) {
      console.warn("Server order record request failed, falling back to client Firestore:", serverErr);
      try {
        const orderDocRef = doc(db, "orders", orderData.reference);
        await setDoc(
          orderDocRef,
          {
            reference: orderData.reference,
            userUid: currentUser?.uid || "guest",
            username: currentUser?.username || "guest",
            email: targetEmail,
            productId: orderData.product.id,
            productIds: arrayUnion(orderData.product.id),
            productTitle: orderData.product.title,
            amountNGN: orderData.product.priceNGN,
            amountUSD: orderData.product.priceUSD,
            deviceType: orderData.product.deviceType,
            licenseAcceptedAt: orderData.licenseAcceptedAt || new Date().toISOString(),
            status: "success",
            paymentGateway: "paystack",
            createdAt: serverTimestamp()
          },
          { merge: true }
        );

        if (auth.currentUser) {
          const userDocRef = doc(db, "users", auth.currentUser.uid);
          await setDoc(
            userDocRef,
            {
              themes: {
                purchasedThemes: arrayUnion({
                  id: orderData.product.id,
                  title: orderData.product.title,
                  reference: orderData.reference,
                  purchasedAt: new Date().toISOString(),
                  downloadUrl: orderData.product.downloadUrl || "#"
                })
              }
            },
            { merge: true }
          );
        }
      } catch (err) {
        console.warn("Firestore purchase record notice:", err);
      }
    }
  };

  const restorePurchasesToLibrary = useCallback(
    ({ items = [], reference }) => {
      const cleanRef = String(reference || "").trim();
      const nowIso = new Date().toISOString();
      const newEntries = (items || [])
        .map((item) => {
          const pid = item?.id || item?.product?.id;
          if (!pid) return null;
          const catalogProduct = PRODUCTS.find((p) => p.id === pid) || item;
          return {
            id: pid,
            title: catalogProduct.title || item.title || pid,
            reference: cleanRef,
            purchasedAt: nowIso,
            downloadUrl:
              catalogProduct.downloadUrl || "https://themes.johnadtradersgroup.name.ng/?library=open",
            product: catalogProduct
          };
        })
        .filter(Boolean);

      if (newEntries.length === 0) return;

      setUserLibrary((prev) => {
        const merged = mergeLibraryEntries(newEntries, prev);
        try {
          const userEmail = normalizeEmail(auth.currentUser?.email || currentUser?.email);
          if (userEmail) {
            localStorage.setItem(`jtg_library_${userEmail}`, JSON.stringify(merged));
          }
        } catch {}
        return merged;
      });
    },
    [currentUser?.email]
  );

  const refreshUserLibrary = useCallback(async () => {
    if (auth.currentUser) {
      await fetchUserData(auth.currentUser);
    }
  }, [fetchUserData]);

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        launchUsernameHint,
        userLibrary,
        needsUsername,
        loading,
        login,
        signup,
        loginWithGoogle,
        resetPassword,
        logout,
        deleteAccount,
        checkUsernameAvailability,
        claimUsername,
        updateUserProfile,
        resendVerificationEmail,
        refreshVerificationStatus,
        addPurchasedProduct,
        restorePurchasesToLibrary,
        refreshUserLibrary
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
