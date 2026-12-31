import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Routes, Route, useNavigate, useSearchParams, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import FilterBar from "./components/FilterBar";
import ProductCard from "./components/ProductCard";
import QuickViewModal from "./components/QuickViewModal";
import CartDrawer from "./components/CartDrawer";
import SuccessView from "./components/SuccessView";
import Footer from "./components/Footer";
import AuthModal from "./components/AuthModal";
import UserLibraryDrawer from "./components/UserLibraryDrawer";
import EmailPreviewModal from "./components/EmailPreviewModal";
import LicenseGateModal from "./components/LicenseGateModal";
import LegalModal from "./components/LegalModal";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { PRODUCTS } from "./data/themesData";
import { triggerPaystackCheckout, getPendingPayment, clearPendingPayment } from "./services/paystackService";
import { sendThemeDeliveryEmail } from "./services/emailDeliveryService";
import { fetchProductStats } from "./services/downloadService";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "./firebase";
import { Sparkles, RefreshCw, Download, Star, X } from "lucide-react";

// Catalog Storefront View Component
function CatalogStorefront({
  currentUser,
  storeSummary,
  selectedType,
  setSelectedType,
  selectedCategory,
  setSelectedCategory,
  selectedDevice,
  setSelectedDevice,
  sortBy,
  setSortBy,
  handleResetFilters,
  filteredProducts,
  onQuickView,
  onBuyNow,
  onAddToCart
}) {
  const usernameDisplay = (
    currentUser?.username ||
    currentUser?.displayName ||
    currentUser?.name ||
    "TRADER"
  ).toUpperCase();

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Sleek Compact Welcome Card */}
      <section className="relative rounded-2xl p-6 sm:p-7 glass-panel border border-[rgba(22,44,153,0.35)] overflow-hidden shadow-lg">
        <div className="absolute top-0 right-0 w-64 h-64 bg-glow-orb-1 opacity-40 pointer-events-none" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2 flex-wrap">
              <span>WELCOME</span>
              <span className="bg-gradient-to-r from-[#1BA657] via-emerald-400 to-[#FFB800] bg-clip-text text-transparent">
                {usernameDisplay}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Original wallpapers and theme packs for your phone, tablet, and desktop — by Johnad Traders Group.
            </p>
          </div>

          {(storeSummary?.totalDownloads > 0 || storeSummary?.totalReviews > 0) && (
            <div className="flex items-center gap-3 shrink-0">
              {storeSummary.totalDownloads > 0 && (
                <div className="px-3.5 py-2 rounded-xl bg-[#0a0e29]/80 border border-[rgba(22,44,153,0.4)] flex items-center gap-2">
                  <Download className="w-3.5 h-3.5 text-[#1BA657]" />
                  <div className="text-xs">
                    <span className="font-extrabold text-white">{storeSummary.totalDownloads.toLocaleString()}</span>
                    <span className="text-slate-400 ml-1">downloads</span>
                  </div>
                </div>
              )}
              {storeSummary.totalReviews > 0 && (
                <div className="px-3.5 py-2 rounded-xl bg-[#0a0e29]/80 border border-[rgba(22,44,153,0.4)] flex items-center gap-2">
                  <Star className="w-3.5 h-3.5 fill-[#FFB800] text-[#FFB800]" />
                  <div className="text-xs">
                    <span className="font-extrabold text-white">{storeSummary.overallRating}</span>
                    <span className="text-slate-400 ml-1">({storeSummary.totalReviews})</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Filter System & Pills */}
      <FilterBar
        selectedType={selectedType}
        setSelectedType={setSelectedType}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        selectedDevice={selectedDevice}
        setSelectedDevice={setSelectedDevice}
        sortBy={sortBy}
        setSortBy={setSortBy}
        totalResults={filteredProducts.length}
        onResetFilters={handleResetFilters}
      />

      {/* Product Catalog Grid */}
      {filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 rounded-3xl glass-panel border border-[rgba(22,44,153,0.3)] text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-[#111633] flex items-center justify-center border border-slate-700">
            <RefreshCw className="w-8 h-8 text-amber-400 animate-spin" />
          </div>
          <h3 className="text-lg font-bold text-white">No Results Found</h3>
          <p className="text-sm text-slate-400 max-w-sm">
            Nothing matches your current search or filters. Try clearing a filter or searching for something else.
          </p>
          <button
            onClick={handleResetFilters}
            className="px-5 py-2.5 rounded-xl glass-button-primary font-bold text-xs cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onQuickView={onQuickView}
              onBuyNow={onBuyNow}
              onAddToCart={onAddToCart}
            />
          ))}
        </div>
      )}
    </main>
  );
}

// Order Success Page Wrapper
function SuccessRouteWrapper({ onOpenEmailPreview, setActiveDeliveredEmail, onStatsUpdated }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentUser, addPurchasedProduct } = useAuth();

  const [fallbackRef] = useState(() => `TRX-JTG-${Math.floor(100000 + Math.random() * 900000)}`);
  const urlReference = searchParams.get("reference");
  const reference = urlReference || fallbackRef;
  const productId = searchParams.get("product_id");
  const matchedProduct = useMemo(
    () => PRODUCTS.find((p) => p.id === productId) || PRODUCTS[0],
    [productId]
  );
  const email = searchParams.get("email") || currentUser?.email || "";

  const orderData = useMemo(() => ({
    reference,
    product: matchedProduct,
    email
  }), [reference, matchedProduct, email]);

  useEffect(() => {
    if (!urlReference || !email) return;
    // Prevent duplicate dispatch if checkout already recorded this reference
    const dispatchKey = `jtg_dispatched_${reference}`;
    try {
      if (sessionStorage.getItem(dispatchKey)) return;
      sessionStorage.setItem(dispatchKey, "1");
    } catch {}

    // Record to user's library and dispatch email delivery receipt
    const emailResult = sendThemeDeliveryEmail({
      orderData,
      product: matchedProduct,
      email,
      reference
    });
    setActiveDeliveredEmail(emailResult);
    addPurchasedProduct(orderData);
  }, [urlReference, orderData, matchedProduct, email, reference, setActiveDeliveredEmail, addPurchasedProduct]);

  return (
    <SuccessView
      orderData={orderData}
      onReturnToStore={() => navigate("/")}
      onOpenEmailPreview={onOpenEmailPreview}
      onStatsUpdated={onStatsUpdated}
    />
  );
}

function MainStoreApp() {
  const navigate = useNavigate();
  const { currentUser, userLibrary, needsUsername, addPurchasedProduct, refreshUserLibrary } = useAuth();
  const recoveryInFlightRef = useRef(false);
  const [hasPendingPayment, setHasPendingPayment] = useState(() => Boolean(getPendingPayment()));

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("All");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedDevice, setSelectedDevice] = useState("All");
  const [sortBy, setSortBy] = useState("featured");

  // Cart & Modal State
  const [cartItems, setCartItems] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [toastMessage, setToastMessage] = useState("");

  // Modals State: Auth, Library, Email Preview, License Gate
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [activeDeliveredEmail, setActiveDeliveredEmail] = useState(null);
  const [pendingCheckout, setPendingCheckout] = useState(null);
  const [authResumeCheckout, setAuthResumeCheckout] = useState(null);
  const [legalTab, setLegalTab] = useState(null);
  const [productStats, setProductStats] = useState({});

  const refreshProductStats = async () => {
    const { stats } = await fetchProductStats();
    if (stats && typeof stats === "object") {
      setProductStats(stats);
    }
  };

  useEffect(() => {
    let active = true;

    // Initial fetch from API (works even if client Firestore rules restrict reads)
    fetchProductStats().then(({ stats }) => {
      if (active && stats && typeof stats === "object") {
        setProductStats(stats);
      }
    });

    // Real-time Firestore listener so ratings & downloads sync live across all devices/users
    let unsubscribeSnapshot = () => {};
    try {
      unsubscribeSnapshot = onSnapshot(
        collection(db, "productStats"),
        (snapshot) => {
          if (!active) return;
          const nextStats = {};
          snapshot.forEach((docSnap) => {
            if (docSnap.id === "_summary") return;
            const d = docSnap.data() || {};
            const reviewsCount = Number(d.reviewsCount || 0);
            const ratingSum = Number(d.ratingSum || 0);
            nextStats[docSnap.id] = {
              downloads: Number(d.downloads || 0),
              reviewsCount,
              rating: reviewsCount > 0 ? Number((ratingSum / reviewsCount).toFixed(1)) : 0,
            };
          });
          if (Object.keys(nextStats).length > 0) {
            setProductStats(nextStats);
          }
        },
        () => {
          // Silently rely on API polling/refresh if client rules restrict direct collection reads
        }
      );
    } catch {}

    const handleVisibilityRefresh = () => {
      if (document.visibilityState === "visible") {
        fetchProductStats().then(({ stats }) => {
          if (active && stats && typeof stats === "object") {
            setProductStats(stats);
          }
        });
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityRefresh);

    return () => {
      active = false;
      unsubscribeSnapshot();
      document.removeEventListener("visibilitychange", handleVisibilityRefresh);
    };
  }, []);

  const productsWithStats = useMemo(() => {
    return PRODUCTS.map((p) => {
      const live = productStats[p.id];
      if (!live) return p;
      return {
        ...p,
        downloads: typeof live.downloads === "number" ? live.downloads : p.downloads,
        reviewsCount: typeof live.reviewsCount === "number" ? live.reviewsCount : p.reviewsCount,
        rating: live.reviewsCount > 0 ? live.rating : p.rating,
      };
    });
  }, [productStats]);

  const storeSummary = useMemo(() => {
    let totalDownloads = 0;
    let totalReviews = 0;
    let weightedSum = 0;
    productsWithStats.forEach((p) => {
      totalDownloads += Number(p.downloads || 0);
      totalReviews += Number(p.reviewsCount || 0);
      if (p.reviewsCount > 0) {
        weightedSum += Number(p.rating || 0) * Number(p.reviewsCount || 0);
      }
    });
    return {
      totalDownloads,
      totalReviews,
      overallRating: totalReviews > 0 ? Number((weightedSum / totalReviews).toFixed(1)) : 0,
    };
  }, [productsWithStats]);

  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get("library") === "open") {
      if (currentUser) {
        setIsLibraryOpen(true);
      } else {
        setIsAuthOpen(true);
      }
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("library");
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams, currentUser]);

  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3500);
  }, []);

  // Auto-recover payment if mobile browser refreshed while switching to a bank app
  const checkPendingPaymentRecovery = useCallback(async (manual = false) => {
    if (recoveryInFlightRef.current) return;
    const pending = getPendingPayment();
    if (!pending?.reference || !pending?.items?.length) {
      setHasPendingPayment(false);
      return;
    }

    setHasPendingPayment(true);
    recoveryInFlightRef.current = true;
    try {
      const res = await fetch("/api/record-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: pending.reference,
          email: pending.email,
          userUid: pending.userUid || currentUser?.uid || "",
          username: pending.username || currentUser?.username || "",
          items: pending.items,
          licenseAcceptedAt: pending.licenseAcceptedAt,
          promoCode: pending.promoCode || "",
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success) {
        clearPendingPayment(pending.reference);
        setHasPendingPayment(false);
        const mainItem = pending.items[0];
        const fullProduct = PRODUCTS.find((p) => p.id === mainItem.id) || mainItem;

        try {
          const dispatchKey = `jtg_dispatched_${pending.reference}`;
          if (!sessionStorage.getItem(dispatchKey)) {
            sessionStorage.setItem(dispatchKey, "1");
            const deliveredMail = sendThemeDeliveryEmail({
              orderData: { reference: pending.reference, product: fullProduct, email: pending.email },
              product: fullProduct,
              email: pending.email,
              reference: pending.reference,
            });
            setActiveDeliveredEmail(deliveredMail);
          }
        } catch {}

        await refreshUserLibrary();
        showToast("Payment verified! Your download is ready.");
        navigate(`/success?reference=${pending.reference}&product_id=${mainItem.id}&email=${encodeURIComponent(pending.email)}`);
      } else if (res.status === 402 && data.paymentStatus === "failed") {
        clearPendingPayment(pending.reference);
        setHasPendingPayment(false);
        if (manual) showToast("This payment did not go through on Paystack.");
      } else if (manual) {
        showToast("Still waiting on Paystack confirmation. Try again in a few seconds.");
      }
    } catch {
      if (manual) showToast("Network error checking payment status.");
    } finally {
      recoveryInFlightRef.current = false;
    }
  }, [currentUser?.uid, currentUser?.username, navigate, refreshUserLibrary, showToast]);

  useEffect(() => {
    checkPendingPaymentRecovery(false);
    const onFocus = () => checkPendingPaymentRecovery(false);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        checkPendingPaymentRecovery(false);
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    // Poll every 5s (up to 3 minutes) while a mobile bank-transfer checkout is pending
    let attempts = 0;
    const pollInterval = setInterval(() => {
      attempts += 1;
      if (attempts > 36) {
        clearInterval(pollInterval);
        return;
      }
      if (getPendingPayment()) {
        checkPendingPaymentRecovery(false);
      }
    }, 5000);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      clearInterval(pollInterval);
    };
  }, [checkPendingPaymentRecovery]);

  const handleAddToCart = (product) => {
    if (cartItems.some((item) => item.id === product.id)) {
      showToast(`"${product.title}" is already in your cart.`);
      setIsCartOpen(true);
      return;
    }
    setCartItems((prev) => [...prev, product]);
    showToast(`Added "${product.title}" to cart!`);
    setIsCartOpen(true);
  };

  const handleRemoveFromCart = (productId) => {
    setCartItems((prev) => prev.filter((item) => item.id !== productId));
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedType("All");
    setSelectedCategory("All");
    setSelectedDevice("All");
    setSortBy("featured");
    navigate("/");
  };

  // Execute Single Product Paystack Checkout (after Auth + License Gate acceptance)
  const executeBuyNow = async (product, customEmail, licenseAcceptedAt, promoOptions = {}) => {
    const buyerEmail = currentUser?.email || customEmail;
    if (!buyerEmail) {
      setAuthResumeCheckout({ type: "single", product, displayProduct: product });
      setIsAuthOpen(true);
      showToast("Please sign in with your JTG account to buy.");
      return;
    }

    const promoCode = promoOptions?.promoCode || "";
    const chargeNGN = typeof promoOptions?.finalNGN === "number" ? promoOptions.finalNGN : product.priceNGN;

    // Free NEWYEAR promo (100% off Trader DNA) — bypass Paystack since Paystack rejects ₦0
    if (chargeNGN <= 0 && promoCode === "NEWYEAR") {
      const freeRef = `FREE-JTG-${Math.floor(100000 + Math.random() * 900000)}-${Date.now().toString().slice(-4)}`;
      showToast("Claiming your free NEWYEAR Trader DNA bundle...");
      await finalizeCartOrder({
        reference: freeRef,
        buyerEmail,
        items: [product],
        licenseAcceptedAt,
        promoCode
      });
      setQuickViewProduct(null);
      return;
    }

    showToast(`Initializing Checkout for ${product.title}...`);
    setHasPendingPayment(true);

    triggerPaystackCheckout({
      email: buyerEmail,
      amountNGN: chargeNGN,
      product,
      items: [product],
      userUid: currentUser?.uid || "",
      username: currentUser?.username || "",
      licenseAcceptedAt,
      promoCode,
      onSuccess: async (response) => {
        showToast("Payment confirmed! Preparing your download...");

        const orderInfo = {
          reference: response.reference,
          product,
          email: response.email || buyerEmail,
          licenseAcceptedAt,
          promoCode
        };

        try {
          sessionStorage.setItem(`jtg_dispatched_${orderInfo.reference}`, "1");
        } catch {}

        // Automated Email Delivery
        const deliveredMail = sendThemeDeliveryEmail({
          orderData: orderInfo,
          product,
          email: orderInfo.email,
          reference: orderInfo.reference
        });
        setActiveDeliveredEmail(deliveredMail);

        // Save to user's permanent library & Firestore backend
        await addPurchasedProduct(orderInfo);
        clearPendingPayment(orderInfo.reference);
        setHasPendingPayment(false);

        setQuickViewProduct(null);
        navigate(`/success?reference=${response.reference}&product_id=${product.id}&email=${encodeURIComponent(orderInfo.email)}`);
      },
      onClose: () => {
        showToast("Checkout window closed.");
        checkPendingPaymentRecovery(false);
      },
      onError: (err) => {
        showToast(err?.message || "Unable to open checkout. Please try again.");
      }
    });
  };

  // Direct Buy Handler — requires unified JTG Sign In, then opens License Agreement Gate
  const handleBuyNow = (product) => {
    if (!currentUser?.email) {
      setQuickViewProduct(null);
      setAuthResumeCheckout({
        type: "single",
        product,
        displayProduct: product
      });
      setIsAuthOpen(true);
      showToast("Please sign in with your JTG account to continue checkout.");
      return;
    }
    setPendingCheckout({
      type: "single",
      product,
      customEmail: currentUser.email,
      displayProduct: product
    });
  };

  // Complete a verified cart order (shared by Paystack callback & free NEWYEAR promo)
  const finalizeCartOrder = async ({ reference, buyerEmail, items, licenseAcceptedAt, promoCode }) => {
    const mainProduct = items[0] || PRODUCTS[0];
    const orderInfo = {
      reference,
      product: mainProduct,
      email: buyerEmail,
      licenseAcceptedAt,
      promoCode
    };

    try {
      sessionStorage.setItem(`jtg_dispatched_${orderInfo.reference}`, "1");
    } catch {}

    // Automated Email Delivery & Firestore record for all items in cart
    for (const item of items) {
      sendThemeDeliveryEmail({
        orderData: orderInfo,
        product: item,
        email: buyerEmail,
        reference: orderInfo.reference
      });
      await addPurchasedProduct({
        reference: orderInfo.reference,
        product: item,
        email: buyerEmail,
        licenseAcceptedAt,
        promoCode
      });
    }

    const deliveredMail = sendThemeDeliveryEmail({
      orderData: orderInfo,
      product: mainProduct,
      email: buyerEmail,
      reference: orderInfo.reference
    });
    setActiveDeliveredEmail(deliveredMail);

    setCartItems([]);
    setIsCartOpen(false);
    navigate(`/success?reference=${reference}&product_id=${mainProduct.id}&email=${encodeURIComponent(buyerEmail)}`);
  };

  // Execute Cart Checkout (after Auth + License Gate acceptance)
  const executeCheckoutCart = async ({ email, amountNGN, items, licenseAcceptedAt, promoCode }) => {
    const mainProduct = items[0] || PRODUCTS[0];
    const buyerEmail = currentUser?.email || email;
    if (!buyerEmail) {
      setAuthResumeCheckout({
        type: "cart",
        amountNGN,
        items,
        promoCode,
        displayProduct: {
          ...mainProduct,
          title: items.length > 1 ? `${mainProduct.title} + ${items.length - 1} more` : mainProduct.title,
          priceNGN: amountNGN,
          priceUSD: amountNGN === 0 ? 0 : items.reduce((sum, item) => sum + (item.priceUSD || 0), 0)
        }
      });
      setIsAuthOpen(true);
      showToast("Please sign in with your JTG account to continue checkout.");
      return;
    }

    // Free NEWYEAR promo (100% off Trader DNA) — bypass Paystack since Paystack rejects ₦0
    if (amountNGN <= 0 && promoCode === "NEWYEAR") {
      const freeRef = `FREE-JTG-${Math.floor(100000 + Math.random() * 900000)}-${Date.now().toString().slice(-4)}`;
      showToast("Claiming your free NEWYEAR Trader DNA bundle...");
      await finalizeCartOrder({
        reference: freeRef,
        buyerEmail,
        items,
        licenseAcceptedAt,
        promoCode
      });
      return;
    }

    showToast("Initializing Checkout for Cart items...");
    setHasPendingPayment(true);
    triggerPaystackCheckout({
      email: buyerEmail,
      amountNGN,
      product: {
        ...mainProduct,
        title: items.length > 1 ? `${mainProduct.title} + ${items.length - 1} more` : mainProduct.title
      },
      items,
      userUid: currentUser?.uid || "",
      username: currentUser?.username || "",
      licenseAcceptedAt,
      promoCode,
      onSuccess: async (response) => {
        showToast("Payment confirmed! Preparing your downloads...");
        await finalizeCartOrder({
          reference: response.reference,
          buyerEmail,
          items,
          licenseAcceptedAt,
          promoCode
        });
        clearPendingPayment(response.reference);
        setHasPendingPayment(false);
      },
      onClose: () => {
        showToast("Checkout window closed.");
        checkPendingPaymentRecovery(false);
      },
      onError: (err) => {
        showToast(err?.message || "Unable to open checkout. Please try again.");
      }
    });
  };

  // Cart Checkout Handler — requires unified JTG Sign In, then opens License Agreement Gate
  const handleCheckoutCart = ({ email, amountNGN, items, promoCode }) => {
    const mainProduct = items[0] || PRODUCTS[0];
    const totalUSD = amountNGN === 0 ? 0 : items.reduce((sum, item) => sum + (item.priceUSD || 0), 0);
    const displayProduct = {
      ...mainProduct,
      title: items.length > 1 ? `${mainProduct.title} + ${items.length - 1} more` : mainProduct.title,
      priceNGN: amountNGN,
      priceUSD: totalUSD
    };

    if (!currentUser?.email) {
      setIsCartOpen(false);
      setAuthResumeCheckout({
        type: "cart",
        amountNGN,
        items,
        promoCode,
        displayProduct
      });
      setIsAuthOpen(true);
      showToast("Please sign in with your JTG account to continue checkout.");
      return;
    }

    setPendingCheckout({
      type: "cart",
      email: currentUser.email || email,
      amountNGN,
      items,
      promoCode,
      displayProduct
    });
  };

  const handleAcceptLicense = (promoOptions = {}) => {
    if (!pendingCheckout) return;
    const checkout = pendingCheckout;
    const licenseAcceptedAt = new Date().toISOString();
    setPendingCheckout(null);

    if (checkout.type === "single") {
      executeBuyNow(checkout.product, checkout.customEmail, licenseAcceptedAt, promoOptions);
    } else if (checkout.type === "cart") {
      executeCheckoutCart({
        email: checkout.email,
        amountNGN: checkout.amountNGN,
        items: checkout.items,
        licenseAcceptedAt,
        promoCode: checkout.promoCode
      });
    }
  };

  // Filter Products Logic (using live Firestore ratings & downloads)
  const filteredProducts = productsWithStats.filter((product) => {
    if (selectedType !== "All") {
      if (selectedType === "Wallpapers" && product.productType !== "Wallpaper") {
        return false;
      }
      if (selectedType === "Themes" && product.productType !== "Theme") {
        return false;
      }
    }
    const productCategories = Array.isArray(product.categories)
      ? product.categories
      : [product.category];
    if (selectedCategory !== "All" && !productCategories.includes(selectedCategory)) {
      return false;
    }
    if (selectedDevice !== "All" && product.deviceType !== selectedDevice) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = product.title.toLowerCase().includes(q);
      const matchTagline = product.tagline.toLowerCase().includes(q);
      const matchCategory = product.category.toLowerCase().includes(q);
      const matchIncluded = product.includedAssets.some((asset) => asset.toLowerCase().includes(q));
      if (!matchTitle && !matchTagline && !matchCategory && !matchIncluded) {
        return false;
      }
    }
    return true;
  }).sort((a, b) => {
    if (sortBy === "price-low") return a.priceNGN - b.priceNGN;
    if (sortBy === "price-high") return b.priceNGN - a.priceNGN;
    if (sortBy === "rating") return b.rating - a.rating;
    if (sortBy === "downloads") return b.downloads - a.downloads;
    return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
  });

  return (
    <div className="min-h-screen flex flex-col bg-[#0a0e29] text-slate-100 selection:bg-[#1BA657] selection:text-white">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl bg-[#111633] border border-[#1BA657] shadow-[0_0_25px_rgba(27,166,87,0.4)] text-sm font-semibold text-white flex items-center gap-3 animate-slideUp">
          <Sparkles className="w-5 h-5 text-[#1BA657]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Navbar */}
      <Navbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        cartCount={cartItems.length}
        onOpenCart={() => setIsCartOpen(true)}
        onResetFilters={handleResetFilters}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenLibrary={() => setIsLibraryOpen(true)}
      />

      {/* Pending Payment Auto-Recovery Bar (helps mobile users returning from bank apps) */}
      {hasPendingPayment && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#111633] border border-[#1BA657]/50 shadow-lg text-xs">
            <div className="flex items-center gap-2.5 text-slate-200">
              <RefreshCw className="w-4 h-4 text-[#1BA657] animate-spin shrink-0" />
              <span>Already paid in your bank app? We're checking Paystack automatically.</span>
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={() => checkPendingPaymentRecovery(true)}
                className="px-3 py-1.5 rounded-lg glass-button-primary font-bold text-xs cursor-pointer"
              >
                Verify Payment Now
              </button>
              <button
                type="button"
                onClick={() => {
                  clearPendingPayment();
                  setHasPendingPayment(false);
                }}
                title="Dismiss"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* React Router Views */}
      <Routes>
        <Route
          path="/"
          element={
            <CatalogStorefront
              currentUser={currentUser}
              storeSummary={storeSummary}
              selectedType={selectedType}
              setSelectedType={setSelectedType}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
              selectedDevice={selectedDevice}
              setSelectedDevice={setSelectedDevice}
              sortBy={sortBy}
              setSortBy={setSortBy}
              handleResetFilters={handleResetFilters}
              filteredProducts={filteredProducts}
              onQuickView={(p) => setQuickViewProduct(p)}
              onBuyNow={(p) => handleBuyNow(p)}
              onAddToCart={handleAddToCart}
            />
          }
        />
        <Route
          path="/success"
          element={
            <SuccessRouteWrapper
              onOpenEmailPreview={() => setIsEmailModalOpen(true)}
              setActiveDeliveredEmail={setActiveDeliveredEmail}
              onStatsUpdated={refreshProductStats}
            />
          }
        />
        {/* Wildcard redirect back to root */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Quick View Modal */}
      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
          onBuyNow={handleBuyNow}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        onRemoveFromCart={handleRemoveFromCart}
        onClearCart={() => setCartItems([])}
        onCheckoutCart={handleCheckoutCart}
      />

      {/* Auth Modal (Sign Up / Sign In / Google / Firebase) */}
      <AuthModal
        isOpen={isAuthOpen || (Boolean(currentUser) && needsUsername)}
        onClose={() => {
          setIsAuthOpen(false);
          setAuthResumeCheckout(null);
        }}
        onSuccess={(signedInUser) => {
          if (authResumeCheckout) {
            const nextCheckout = authResumeCheckout;
            setAuthResumeCheckout(null);
            const verifiedEmail = signedInUser?.email || currentUser?.email || "";
            setPendingCheckout({
              ...nextCheckout,
              customEmail: verifiedEmail,
              email: verifiedEmail
            });
            showToast("Signed in! Please accept the license to continue.");
          } else {
            showToast("Welcome to JTG Themes!");
          }
        }}
      />

      {/* User Purchased Themes Library Drawer */}
      <UserLibraryDrawer
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        onStatsUpdated={refreshProductStats}
      />

      {/* Delivered Email Receipt Modal Simulator */}
      <EmailPreviewModal
        isOpen={isEmailModalOpen}
        onClose={() => setIsEmailModalOpen(false)}
        emailData={activeDeliveredEmail}
      />

      {/* Personal Use License Agreement Gate */}
      <LicenseGateModal
        isOpen={Boolean(pendingCheckout)}
        onClose={() => setPendingCheckout(null)}
        onAccept={handleAcceptLicense}
        product={pendingCheckout?.displayProduct}
        allowPromoInput={pendingCheckout?.type === "single"}
        isNewUser={!userLibrary || userLibrary.length === 0}
      />

      {/* Legal Policies Modal (Privacy, Terms, Refund) */}
      <LegalModal
        activeTab={legalTab}
        onChangeTab={setLegalTab}
        onClose={() => setLegalTab(null)}
      />

      {/* Footer */}
      <Footer onResetFilters={handleResetFilters} onOpenLegal={(tab) => setLegalTab(tab)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainStoreApp />
    </AuthProvider>
  );
}
