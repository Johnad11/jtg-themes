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
  serverTimestamp,
  arrayUnion
} from "firebase/firestore";
import { auth, db } from "../firebase";
import { PRODUCTS } from "../data/themesData";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const urlUsername = params ? (params.get("username") || params.get("user")) : null;
      const saved = localStorage.getItem("jtg_user_session");
      const parsed = saved ? JSON.parse(saved) : null;
      if (urlUsername) {
        const clean = urlUsername.trim();
        const updated = { ...(parsed || {}), username: clean, name: clean };
        localStorage.setItem("jtg_user_session", JSON.stringify(updated));
        return updated;
      }
      return parsed;
    } catch {
      return null;
    }
  });

  const [userLibrary, setUserLibrary] = useState([]);
  const [loading, setLoading] = useState(true);

  // Sync user profile & library from Firestore
  const fetchUserData = useCallback(async (firebaseUser) => {
    if (!firebaseUser) {
      setUserLibrary([]);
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
        
        // Extract real claimed username from Master JTG Firestore
        if (firestoreData.username) {
          resolvedUsername = firestoreData.username;
          try {
            localStorage.setItem(`jtg_username_${firebaseUser.uid}`, firestoreData.username);
          } catch {}
        }

        const rawFirestorePurchases = firestoreData.themes?.purchasedThemes || firestoreData.library || [];
        const firestorePurchases = rawFirestorePurchases.map((item) => {
          if (item.product) return item;
          const matched = PRODUCTS.find((p) => p.id === item.id);
          return matched ? { ...item, product: matched } : item;
        });
        
        // Merge Firestore purchases with local cache without duplicates
        const combined = [...firestorePurchases];
        localLibrary.forEach((localItem) => {
          if (!combined.some((item) => (item.product?.id || item.id) === (localItem.product?.id || localItem.id))) {
            combined.push(localItem);
          }
        });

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

        return updatedUser;
      }
    } catch (err) {
      console.warn("Firestore user lookup notice (using local cache):", err);
    }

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
  }, []);

  // Listen to Firebase auth changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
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
      } else {
        // Check if there is a demo or cached user in session
        const saved = localStorage.getItem("jtg_user_session");
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (parsed?.isDemo) {
              setCurrentUser(parsed);
              const libSaved = localStorage.getItem(`jtg_library_${parsed.email}`);
              setUserLibrary(libSaved ? JSON.parse(libSaved) : []);
              setLoading(false);
              return;
            }
          } catch {}
        }
        setCurrentUser(null);
        setUserLibrary([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [fetchUserData]);

  // Google Sign In
  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    // Check existing Firestore record for claimed username
    let resolvedUsername = user.displayName || user.email?.split("@")[0] || "Trader";
    try {
      const userRef = doc(db, "users", user.uid);
      const userDocSnap = await getDoc(userRef);
      if (userDocSnap.exists() && userDocSnap.data().username) {
        resolvedUsername = userDocSnap.data().username;
        try {
          localStorage.setItem(`jtg_username_${user.uid}`, resolvedUsername);
        } catch {}
      } else {
        await setDoc(
          userRef,
          {
            uid: user.uid,
            username: resolvedUsername,
            email: user.email?.toLowerCase() || "",
            displayName: user.displayName || resolvedUsername,
            lastLoginAt: serverTimestamp(),
            themes: { lastVisitedAt: serverTimestamp() }
          },
          { merge: true }
        );
      }
    } catch (err) {
      console.warn("Firestore user lookup notice:", err);
    }

    const userObj = {
      uid: user.uid,
      username: resolvedUsername,
      name: resolvedUsername,
      email: user.email?.toLowerCase() || "",
      photoURL: user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`
    };

    setCurrentUser(userObj);
    try {
      localStorage.setItem("jtg_user_session", JSON.stringify(userObj));
    } catch {}
    await fetchUserData(user);
    return { success: true, user: userObj };
  };

  // Email & Password Login
  const login = async (email, password) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    let resolvedUsername = user.displayName || email.split("@")[0] || "Trader";

    try {
      const userRef = doc(db, "users", user.uid);
      const userDocSnap = await getDoc(userRef);
      if (userDocSnap.exists() && userDocSnap.data().username) {
        resolvedUsername = userDocSnap.data().username;
        try {
          localStorage.setItem(`jtg_username_${user.uid}`, resolvedUsername);
        } catch {}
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
    return { success: true, user: userObj };
  };

  // Email & Password Sign Up
  const signup = async (name, email, password) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    const cleanUsername = name.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_") || email.split("@")[0];

    try {
      await updateProfile(user, { displayName: cleanUsername });
    } catch (e) {
      console.warn("Could not update profile displayName:", e);
    }

    const userObj = {
      uid: user.uid,
      username: cleanUsername,
      name: cleanUsername,
      displayName: name,
      email: user.email?.toLowerCase(),
      photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`
    };

    try {
      localStorage.setItem(`jtg_username_${user.uid}`, cleanUsername);
    } catch {}

    // Create user in Master JTG Firestore
    try {
      const userDocRef = doc(db, "users", user.uid);
      await setDoc(userDocRef, {
        uid: user.uid,
        username: cleanUsername,
        displayName: name,
        email: userObj.email,
        createdAt: serverTimestamp(),
        journal: {},
        education: {},
        themes: { purchasedThemes: [] },
        advisory: {}
      }, { merge: true });
    } catch (firestoreErr) {
      console.warn("Firestore profile creation notice:", firestoreErr);
    }

    setCurrentUser(userObj);
    try {
      localStorage.setItem("jtg_user_session", JSON.stringify(userObj));
    } catch {}
    return { success: true, user: userObj };
  };

  // Logout
  const logout = async () => {
    localStorage.removeItem("jtg_user_session");
    setCurrentUser(null);
    setUserLibrary([]);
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

  // One-Click Demo Mode (Quick testing)
  const loginAsDemo = () => {
    const demoUser = {
      uid: "demo-alex-turner",
      username: "alex_turner",
      name: "alex_turner",
      displayName: "Alex Turner (Pro FX)",
      email: "alex.turner@jtgthemes.com",
      avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=alex.turner@jtgthemes.com",
      isDemo: true
    };
    try {
      localStorage.setItem("jtg_user_session", JSON.stringify(demoUser));
      localStorage.setItem("jtg_username_demo-alex-turner", "alex_turner");
    } catch {}
    setCurrentUser(demoUser);
    const libSaved = localStorage.getItem(`jtg_library_${demoUser.email}`);
    setUserLibrary(libSaved ? JSON.parse(libSaved) : []);
    return { success: true, user: demoUser };
  };

  // Add purchased product & persist to both Firestore and localStorage
  const addPurchasedProduct = async (orderData) => {
    const targetEmail = currentUser?.email || orderData.email || "guest@jtgthemes.com";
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

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        userLibrary,
        loading,
        login,
        signup,
        loginWithGoogle,
        resetPassword,
        logout,
        loginAsDemo,
        addPurchasedProduct
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
