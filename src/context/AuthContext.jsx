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

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem("jtg_user_session");
      return saved ? JSON.parse(saved) : null;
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
      return;
    }

    const email = firebaseUser.email || "";
    let localLibrary = [];
    try {
      const saved = localStorage.getItem(`jtg_library_${email.toLowerCase()}`);
      if (saved) localLibrary = JSON.parse(saved);
    } catch {
      localLibrary = [];
    }

    try {
      const userDocRef = doc(db, "users", firebaseUser.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const firestoreData = userDocSnap.data();
        const firestorePurchases = firestoreData.themes?.purchasedThemes || firestoreData.library || [];
        
        // Merge Firestore purchases with local cache without duplicates
        const combined = [...firestorePurchases];
        localLibrary.forEach((localItem) => {
          if (!combined.some((item) => (item.product?.id || item.id) === (localItem.product?.id || localItem.id))) {
            combined.push(localItem);
          }
        });

        setUserLibrary(combined);
        localStorage.setItem(`jtg_library_${email.toLowerCase()}`, JSON.stringify(combined));
        return;
      }
    } catch (err) {
      console.warn("Firestore library lookup notice (using local cache):", err);
    }

    setUserLibrary(localLibrary);
  }, []);

  // Listen to Firebase auth changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userObj = {
          uid: firebaseUser.uid,
          name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Trader",
          email: firebaseUser.email?.toLowerCase() || "",
          photoURL: firebaseUser.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${firebaseUser.email}`,
          isAnonymous: firebaseUser.isAnonymous
        };
        setCurrentUser(userObj);
        localStorage.setItem("jtg_user_session", JSON.stringify(userObj));
        await fetchUserData(firebaseUser);
      } else {
        // Check if there is a demo user in session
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

    const userObj = {
      uid: user.uid,
      name: user.displayName || user.email?.split("@")[0] || "Trader",
      email: user.email?.toLowerCase() || "",
      photoURL: user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`
    };

    // Sync user record to Master JTG Firestore
    try {
      const userRef = doc(db, "users", user.uid);
      await setDoc(
        userRef,
        {
          uid: user.uid,
          email: userObj.email,
          displayName: userObj.name,
          lastLoginAt: serverTimestamp(),
          themes: { lastVisitedAt: serverTimestamp() }
        },
        { merge: true }
      );
    } catch (err) {
      console.warn("Firestore user sync notice:", err);
    }

    setCurrentUser(userObj);
    localStorage.setItem("jtg_user_session", JSON.stringify(userObj));
    return { success: true, user: userObj };
  };

  // Email & Password Login
  const login = async (email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      const userObj = {
        uid: user.uid,
        name: user.displayName || email.split("@")[0],
        email: user.email?.toLowerCase(),
        photoURL: user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`
      };
      setCurrentUser(userObj);
      localStorage.setItem("jtg_user_session", JSON.stringify(userObj));
      return { success: true, user: userObj };
    } catch (err) {
      // If user not in Firebase yet, fall back to local test session for smooth UX
      console.warn("Firebase Auth sign-in failed, checking demo/local fallback:", err.message);
      throw err;
    }
  };

  // Email & Password Sign Up
  const signup = async (name, email, password) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    try {
      await updateProfile(user, { displayName: name });
    } catch (e) {
      console.warn("Could not update profile displayName:", e);
    }

    const userObj = {
      uid: user.uid,
      name,
      email: user.email?.toLowerCase(),
      photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${user.email}`
    };

    // Create user in Master JTG Firestore
    try {
      const userDocRef = doc(db, "users", user.uid);
      await setDoc(userDocRef, {
        uid: user.uid,
        email: userObj.email,
        displayName: name,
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
    localStorage.setItem("jtg_user_session", JSON.stringify(userObj));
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
      name: "Alex Turner (Pro FX)",
      email: "alex.turner@jtgthemes.com",
      avatar: "https://api.dicebear.com/7.x/bottts/svg?seed=alex.turner@jtgthemes.com",
      isDemo: true
    };
    localStorage.setItem("jtg_user_session", JSON.stringify(demoUser));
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

    // Update local state and localStorage
    let currentItems = [];
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) currentItems = JSON.parse(saved);
    } catch {}

    const alreadyExists = currentItems.some((item) => (item.product?.id || item.id) === orderData.product?.id);
    let updated = currentItems;
    if (!alreadyExists) {
      updated = [newPurchaseItem, ...currentItems];
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setUserLibrary(updated);
    }

    // Persist to Master JTG Firestore backend
    try {
      // 1. Record order in top-level 'orders' collection
      const orderDocRef = doc(db, "orders", orderData.reference);
      await setDoc(orderDocRef, {
        reference: orderData.reference,
        userUid: currentUser?.uid || "guest",
        email: targetEmail,
        productId: orderData.product.id,
        productTitle: orderData.product.title,
        amountNGN: orderData.product.priceNGN,
        amountUSD: orderData.product.priceUSD,
        deviceType: orderData.product.deviceType,
        status: "success",
        paymentGateway: "paystack",
        createdAt: serverTimestamp()
      }, { merge: true });

      // 2. If user is authenticated, attach to users/{uid} document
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
                downloadUrl: orderData.product.downloadFile || "#"
              })
            }
          },
          { merge: true }
        );
      }
    } catch (err) {
      console.warn("Firestore purchase record notice:", err);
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
