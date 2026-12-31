import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile
} from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  onSnapshot,
  serverTimestamp,
  arrayUnion
} from "firebase/firestore";
import { auth, db } from "../firebase";
import { PRODUCTS } from "../data/themesData";

const AuthContext = createContext();

// Auto sign-out after 24 hours so users returning days or weeks later must sign in again
const SESSION_MAX_AGE_MS = 24 * 60 * 60 * 1000;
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

const isSessionExpired = () => {
  try {
    const raw = localStorage.getItem(SESSION_TIMESTAMP_KEY);
    if (!raw) return true;
    const loginAt = Number(raw);
    if (!Number.isFinite(loginAt)) return true;
    return Date.now() - loginAt > SESSION_MAX_AGE_MS;
  } catch {
    return true;
  }
};

const markSessionLogin = () => {
  try {
    localStorage.setItem(SESSION_TIMESTAMP_KEY, String(Date.now()));
  } catch {}
};

const clearSessionStorage = () => {
  try {
    localStorage.removeItem("jtg_user_session");
    localStorage.removeItem(SESSION_TIMESTAMP_KEY);
  } catch {}
};

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      if (isSessionExpired()) {
        clearSessionStorage();
        return null;
      }
      const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const urlUsername = params ? (params.get("username") || params.get("user")) : null;
      const saved = localStorage.getItem("jtg_user_session");
      const parsed = saved ? JSON.parse(saved) : null;
      if (urlUsername && parsed) {
        const clean = urlUsername.trim();
        const updated = { ...parsed, username: clean, name: clean };
        localStorage.setItem("jtg_user_session", JSON.stringify(updated));
        return updated;
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const [userLibrary, setUserLibrary] = useState([]);
  const [needsUsername, setNeedsUsername] = useState(false);
  const [loading, setLoading] = useState(true);

  const checkIfUserNeedsUsername = useCallback(async (uid) => {
    try {
      const res = await fetch(`/api/check-username?checkUserUid=${encodeURIComponent(uid)}`);
      if (!res.ok) return false;
      const data = await res.json();
      const missing = Boolean(data.needsUsername);
      setNeedsUsername(missing);

      // Sync reconciled dominant JTG Ecosystem username into local state/storage
      if (data.currentUsername) {
        try {
          localStorage.setItem(`jtg_username_${uid}`, data.currentUsername);
        } catch {}
        setCurrentUser((prev) => {
          if (!prev || prev.uid !== uid || prev.username === data.currentUsername) return prev;
          const updated = {
            ...prev,
            username: data.currentUsername,
            name: data.currentUsername,
          };
          try {
            localStorage.setItem("jtg_user_session", JSON.stringify(updated));
          } catch {}
          return updated;
        });
      }

      return missing;
    } catch {
      return false;
    }
  }, []);

  // Sync user profile & library from Firestore
  const fetchUserData = useCallback(async (firebaseUser) => {
    if (!firebaseUser) {
      setUserLibrary([]);
      setNeedsUsername(false);
      return null;
    }

    const email = firebaseUser.email || "";
    let localLibrary = [];
    try {
      const saved = localStorage.getItem(`jtg_library_${email.toLowerCase()}`);
      if (saved) localLibrary = JSON.parse(saved);
    } catch {
      localLibrary = [];
    }

    let resolvedUsername = "";
    try {
      resolvedUsername = localStorage.getItem(`jtg_username_${firebaseUser.uid}`) || "";
    } catch {}

    try {
      const userDocRef = doc(db, "users", firebaseUser.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const firestoreData = userDocSnap.data();
        
        // Extract dominant username: JTG Ecosystem -> top-level Master JTG Firestore
        const dominantUsername = firestoreData.ecosystem?.username || firestoreData.username;
        if (dominantUsername) {
          resolvedUsername = dominantUsername;
          try {
            localStorage.setItem(`jtg_username_${firebaseUser.uid}`, dominantUsername);
          } catch {}
        }

        const rawFirestorePurchases = firestoreData.themes?.purchasedThemes || firestoreData.library || [];
        const combined = mergeLibraryEntries(rawFirestorePurchases, localLibrary);

        setUserLibrary(combined);
        try {
          localStorage.setItem(`jtg_library_${email.toLowerCase()}`, JSON.stringify(combined));
        } catch {}

        const finalUsername =
          resolvedUsername ||
          firestoreData.username ||
          firestoreData.displayName ||
          firebaseUser.displayName ||
          firebaseUser.email?.split("@")[0] ||
          "Trader";

        const updatedUser = {
          uid: firebaseUser.uid,
          username: finalUsername,
          name: finalUsername,
          displayName: firestoreData.displayName || finalUsername,
          email: firebaseUser.email?.toLowerCase() || "",
          photoURL: firestoreData.photoURL || firebaseUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${firebaseUser.email}`
        };

        setCurrentUser(updatedUser);
        try {
          localStorage.setItem("jtg_user_session", JSON.stringify(updatedUser));
        } catch {}

        await checkIfUserNeedsUsername(firebaseUser.uid);
        return updatedUser;
      }
    } catch (err) {
      console.warn("Firestore user lookup notice (using local cache):", err);
    }

    await checkIfUserNeedsUsername(firebaseUser.uid);

    const fallbackUsername =
      resolvedUsername ||
      firebaseUser.displayName ||
      firebaseUser.email?.split("@")[0] ||
      "Trader";

    const fallbackUser = {
      uid: firebaseUser.uid,
      username: fallbackUsername,
      name: fallbackUsername,
      displayName: firebaseUser.displayName || fallbackUsername,
      email: firebaseUser.email?.toLowerCase() || "",
      photoURL: firebaseUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${firebaseUser.email}`
    };

    setCurrentUser(fallbackUser);
    try {
      localStorage.setItem("jtg_user_session", JSON.stringify(fallbackUser));
    } catch {}

    setUserLibrary(localLibrary);
    return fallbackUser;
  }, [checkIfUserNeedsUsername]);

  // Listen to Firebase auth changes, real-time JTG Ecosystem user doc sync, & 24-hour session expiration
  useEffect(() => {
    let unsubscribeUserDoc = () => {};

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      unsubscribeUserDoc();
      unsubscribeUserDoc = () => {};

      if (firebaseUser) {
        if (isSessionExpired()) {
          clearSessionStorage();
          setCurrentUser(null);
          setUserLibrary([]);
          try {
            await signOut(auth);
          } catch {}
          setLoading(false);
          return;
        }

        let cachedUsername = "";
        try {
          cachedUsername = localStorage.getItem(`jtg_username_${firebaseUser.uid}`) || "";
        } catch {}

        const initialUsername = cachedUsername || firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Trader";

        const userObj = {
          uid: firebaseUser.uid,
          username: initialUsername,
          name: initialUsername,
          email: firebaseUser.email?.toLowerCase() || "",
          photoURL: firebaseUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${firebaseUser.email}`,
          isAnonymous: firebaseUser.isAnonymous
        };
        setCurrentUser(userObj);
        try {
          localStorage.setItem("jtg_user_session", JSON.stringify(userObj));
        } catch {}

        await fetchUserData(firebaseUser);

        // Real-time listener on users/{uid} so username edits in JTG Ecosystem sync immediately
        try {
          const userDocRef = doc(db, "users", firebaseUser.uid);
          unsubscribeUserDoc = onSnapshot(
            userDocRef,
            (snap) => {
              if (!snap.exists()) return;
              const data = snap.data() || {};

              const rawPurchases = data.themes?.purchasedThemes || data.library || [];
              if (Array.isArray(rawPurchases) && rawPurchases.length > 0) {
                setUserLibrary((prev) => {
                  const merged = mergeLibraryEntries(rawPurchases, prev);
                  try {
                    const userEmail = (firebaseUser.email || data.email || "").toLowerCase();
                    if (userEmail) {
                      localStorage.setItem(`jtg_library_${userEmail}`, JSON.stringify(merged));
                    }
                  } catch {}
                  return merged;
                });
              }

              const dominant = (data.ecosystem?.username || data.username || "").trim().toLowerCase();
              if (!dominant) return;

              setCurrentUser((prev) => {
                if (!prev || prev.uid !== firebaseUser.uid || prev.username === dominant) return prev;
                const synced = {
                  ...prev,
                  username: dominant,
                  name: dominant,
                  displayName: data.displayName || dominant,
                };
                try {
                  localStorage.setItem(`jtg_username_${firebaseUser.uid}`, dominant);
                  localStorage.setItem("jtg_user_session", JSON.stringify(synced));
                } catch {}
                return synced;
              });

              // Reconcile if Ecosystem username differs from top-level/themes/usernames
              if (data.ecosystem?.username && data.ecosystem.username !== data.username) {
                checkIfUserNeedsUsername(firebaseUser.uid);
              }
            },
            () => {}
          );
        } catch {}
      } else {
        clearSessionStorage();
        setCurrentUser(null);
        setUserLibrary([]);
      }
      setLoading(false);
    });

    return () => {
      unsubscribeUserDoc();
      unsubscribe();
    };
  }, [fetchUserData, checkIfUserNeedsUsername]);

  // Check if a username is available across JTG Journal, Ecosystem & Themes
  const checkUsernameAvailability = async (rawUsername) => {
    const clean = String(rawUsername || "").trim().toLowerCase().replace(/^@/, "");
    if (!/^[a-z0-9_]{3,20}$/.test(clean)) {
      return {
        available: false,
        username: clean,
        error: "Username must be 3–20 characters (letters, numbers, underscores only)."
      };
    }

    const uidParam = auth.currentUser?.uid ? `&uid=${encodeURIComponent(auth.currentUser.uid)}` : "";
    const res = await fetch(`/api/check-username?username=${encodeURIComponent(clean)}${uidParam}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        available: false,
        username: clean,
        error: data.error || "Could not verify username."
      };
    }
    return { available: Boolean(data.available), username: clean };
  };

  // Claim a unique username for the currently signed-in Firebase user (e.g. first-time Google signup)
  const claimUsername = async (rawUsername) => {
    const firebaseUser = auth.currentUser;
    if (!firebaseUser) {
      throw new Error("Please sign in first before setting a username.");
    }

    const clean = String(rawUsername || "").trim().toLowerCase().replace(/^@/, "");
    if (!/^[a-z0-9_]{3,20}$/.test(clean)) {
      throw new Error("Username must be 3–20 characters (letters, numbers, underscores only).");
    }

    const res = await fetch("/api/check-username", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uid: firebaseUser.uid,
        username: clean,
        email: firebaseUser.email?.toLowerCase() || "",
        displayName: firebaseUser.displayName || clean
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Failed to claim username.");
    }

    try {
      await updateProfile(firebaseUser, { displayName: firebaseUser.displayName || clean });
    } catch {}

    try {
      localStorage.setItem(`jtg_username_${firebaseUser.uid}`, clean);
    } catch {}

    const updatedUser = {
      uid: firebaseUser.uid,
      username: clean,
      name: clean,
      displayName: firebaseUser.displayName || clean,
      email: firebaseUser.email?.toLowerCase() || "",
      photoURL: firebaseUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${firebaseUser.email}`
    };

    setCurrentUser(updatedUser);
    setNeedsUsername(false);
    try {
      localStorage.setItem("jtg_user_session", JSON.stringify(updatedUser));
    } catch {}
    await fetchUserData(firebaseUser);
    return { success: true, user: updatedUser };
  };

  // Google Sign In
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
    const user = result.user;

    // Check existing Firestore record for dominant JTG Ecosystem username
    let existingUsername = "";
    try {
      const userRef = doc(db, "users", user.uid);
      const userDocSnap = await getDoc(userRef);
      if (userDocSnap.exists()) {
        const d = userDocSnap.data();
        const dominant = d.ecosystem?.username || d.username;
        if (dominant) {
          existingUsername = dominant;
          try {
            localStorage.setItem(`jtg_username_${user.uid}`, existingUsername);
          } catch {}
        }
      }
    } catch (err) {
      console.warn("Firestore user lookup notice:", err);
    }

    if (!existingUsername) {
      // New user via Google — require them to pick a unique JTG username instead of auto-assigning one
      const tempUser = {
        uid: user.uid,
        username: "",
        name: user.displayName || user.email?.split("@")[0] || "Trader",
        displayName: user.displayName || "",
        email: user.email?.toLowerCase() || "",
        photoURL: user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`
      };
      setCurrentUser(tempUser);
      setNeedsUsername(true);
      return { success: true, needsUsername: true, user: tempUser };
    }

    const userObj = {
      uid: user.uid,
      username: existingUsername,
      name: existingUsername,
      email: user.email?.toLowerCase() || "",
      photoURL: user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`
    };

    setCurrentUser(userObj);
    try {
      localStorage.setItem("jtg_user_session", JSON.stringify(userObj));
    } catch {}
    await fetchUserData(user);
    const missingUsername = await checkIfUserNeedsUsername(user.uid);
    return { success: true, needsUsername: missingUsername, user: userObj };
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
    const user = userCredential.user;
    let resolvedUsername = user.displayName || email.split("@")[0] || "Trader";

    try {
      const userRef = doc(db, "users", user.uid);
      const userDocSnap = await getDoc(userRef);
      if (userDocSnap.exists()) {
        const d = userDocSnap.data();
        const dominant = d.ecosystem?.username || d.username;
        if (dominant) {
          resolvedUsername = dominant;
          try {
            localStorage.setItem(`jtg_username_${user.uid}`, resolvedUsername);
          } catch {}
        }
      }
    } catch (err) {
      console.warn("Firestore profile lookup notice:", err);
    }

    const userObj = {
      uid: user.uid,
      username: resolvedUsername,
      name: resolvedUsername,
      email: user.email?.toLowerCase(),
      photoURL: user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`
    };

    setCurrentUser(userObj);
    try {
      localStorage.setItem("jtg_user_session", JSON.stringify(userObj));
    } catch {}
    await fetchUserData(user);
    const missingUsername = await checkIfUserNeedsUsername(user.uid);
    return { success: true, needsUsername: missingUsername, user: userObj };
  };

  // Email & Password Sign Up (enforces unique username across JTG Journal, Ecosystem & Themes)
  const signup = async (name, email, password, chosenUsername) => {
    const cleanUsername = String(chosenUsername || "")
      .trim()
      .toLowerCase()
      .replace(/^@/, "");

    if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
      throw new Error("Username must be 3–20 characters (letters, numbers, and underscores only).");
    }

    // 1. Check uniqueness across all JTG subsidiaries before creating auth account
    const check = await checkUsernameAvailability(cleanUsername);
    if (!check.available) {
      throw new Error(
        check.error ||
          "That username is already taken across the JTG Ecosystem. Please choose another."
      );
    }

    // 2. Create Firebase Auth account
    markSessionLogin();
    let userCredential;
    try {
      userCredential = await createUserWithEmailAndPassword(auth, email, password);
    } catch (err) {
      clearSessionStorage();
      throw err;
    }
    const user = userCredential.user;

    try {
      await updateProfile(user, { displayName: name.trim() || cleanUsername });
    } catch (e) {
      console.warn("Could not update profile displayName:", e);
    }

    // 3. Atomically reserve username & create unified JTG user record via server Admin SDK
    const claimRes = await fetch("/api/check-username", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        uid: user.uid,
        username: cleanUsername,
        email: user.email?.toLowerCase() || email.toLowerCase(),
        displayName: name.trim() || cleanUsername
      })
    });

    if (!claimRes.ok) {
      // Fallback client write in case server env isn't configured locally
      try {
        const userDocRef = doc(db, "users", user.uid);
        await setDoc(userDocRef, {
          uid: user.uid,
          username: cleanUsername,
          usernameConfirmed: true,
          createdOn: "jtg-themes",
          displayName: name.trim() || cleanUsername,
          email: user.email?.toLowerCase(),
          createdAt: serverTimestamp(),
          ecosystem: { username: cleanUsername },
          journal: {},
          education: {},
          themes: { purchasedThemes: [] },
          advisory: {}
        }, { merge: true });
      } catch (firestoreErr) {
        console.warn("Firestore profile creation notice:", firestoreErr);
      }
    }

    const userObj = {
      uid: user.uid,
      username: cleanUsername,
      name: cleanUsername,
      displayName: name.trim() || cleanUsername,
      email: user.email?.toLowerCase(),
      photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`
    };

    try {
      localStorage.setItem(`jtg_username_${user.uid}`, cleanUsername);
    } catch {}

    setCurrentUser(userObj);
    try {
      localStorage.setItem("jtg_user_session", JSON.stringify(userObj));
    } catch {}
    return { success: true, user: userObj };
  };

  // Logout
  const logout = async () => {
    clearSessionStorage();
    setCurrentUser(null);
    setUserLibrary([]);
    setNeedsUsername(false);
    try {
      await signOut(auth);
    } catch (e) {
      console.warn("Firebase signout error:", e);
    }
  };

  // Password Reset
  const resetPassword = async (email) => {
    return sendPasswordResetEmail(auth, email);
  };

  // Add purchased product & persist to both Firestore and localStorage
  const addPurchasedProduct = async (orderData) => {
    const targetEmail = currentUser?.email || orderData.email || "";
    const storageKey = `jtg_library_${targetEmail.toLowerCase()}`;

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

    const alreadyExists = currentItems.some((item) => (item.product?.id || item.id) === orderData.product?.id);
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
          email: targetEmail.toLowerCase(),
          userUid: currentUser?.uid || auth.currentUser?.uid || "guest",
          username: currentUser?.username || "guest",
          product: {
            id: orderData.product.id,
            title: orderData.product.title,
            priceNGN: orderData.product.priceNGN,
            priceUSD: orderData.product.priceUSD,
            deviceType: orderData.product.deviceType,
            downloadUrl: orderData.product.downloadUrl || "https://themes.johnadtradersgroup.name.ng/?library=open"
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
      // Fallback: direct client Firestore write
      try {
        const orderDocRef = doc(db, "orders", orderData.reference);
        await setDoc(orderDocRef, {
          reference: orderData.reference,
          userUid: currentUser?.uid || "guest",
          username: currentUser?.username || "guest",
          email: targetEmail.toLowerCase(),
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
        }, { merge: true });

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
            downloadUrl: catalogProduct.downloadUrl || "https://themes.johnadtradersgroup.name.ng/?library=open",
            product: catalogProduct,
          };
        })
        .filter(Boolean);

      if (newEntries.length === 0) return;

      setUserLibrary((prev) => {
        const merged = mergeLibraryEntries(newEntries, prev);
        try {
          const userEmail = (auth.currentUser?.email || currentUser?.email || "").toLowerCase();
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
        userLibrary,
        needsUsername,
        loading,
        login,
        signup,
        loginWithGoogle,
        resetPassword,
        logout,
        checkUsernameAvailability,
        claimUsername,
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
