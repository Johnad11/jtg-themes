import React, { createContext, useContext, useState, useEffect } from "react";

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

  // Load library whenever user changes
  useEffect(() => {
    if (currentUser?.email) {
      try {
        const savedLib = localStorage.getItem(`jtg_library_${currentUser.email}`);
        if (savedLib) {
          setUserLibrary(JSON.parse(savedLib));
        } else {
          setUserLibrary([]);
        }
      } catch {
        setUserLibrary([]);
      }
    } else {
      setUserLibrary([]);
    }
  }, [currentUser]);

  const login = (email, password) => {
    // In demo app, retrieve or create user
    const users = JSON.parse(localStorage.getItem("jtg_registered_users") || "[]");
    const existing = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

    const userObj = {
      name: existing?.name || email.split("@")[0],
      email: email.toLowerCase(),
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${email}`,
      joinedAt: existing?.joinedAt || new Date().toISOString()
    };

    localStorage.setItem("jtg_user_session", JSON.stringify(userObj));
    setCurrentUser(userObj);
    return { success: true, user: userObj };
  };

  const signup = (name, email, password) => {
    const users = JSON.parse(localStorage.getItem("jtg_registered_users") || "[]");
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      // User already exists, log them in
      return login(email, password);
    }

    const newUser = {
      name,
      email: email.toLowerCase(),
      avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${email}`,
      joinedAt: new Date().toISOString()
    };

    users.push(newUser);
    localStorage.setItem("jtg_registered_users", JSON.stringify(users));
    localStorage.setItem("jtg_user_session", JSON.stringify(newUser));
    setCurrentUser(newUser);
    return { success: true, user: newUser };
  };

  const logout = () => {
    localStorage.removeItem("jtg_user_session");
    setCurrentUser(null);
  };

  const loginAsDemo = () => {
    return signup("Alex Turner (Pro FX)", "alex.turner@jtgthemes.com", "trader123");
  };

  const addPurchasedProduct = (orderData) => {
    const targetEmail = currentUser?.email || orderData.email || "guest@jtgthemes.com";
    const storageKey = `jtg_library_${targetEmail}`;
    
    let currentItems = [];
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) currentItems = JSON.parse(saved);
    } catch {}

    // Check if already in library
    const alreadyExists = currentItems.some((item) => item.product?.id === orderData.product?.id);
    if (!alreadyExists) {
      const updated = [
        {
          id: orderData.product.id,
          reference: orderData.reference,
          purchasedAt: new Date().toISOString(),
          product: orderData.product,
          email: targetEmail
        },
        ...currentItems
      ];
      localStorage.setItem(storageKey, JSON.stringify(updated));
      if (currentUser?.email === targetEmail) {
        setUserLibrary(updated);
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        userLibrary,
        login,
        signup,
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
