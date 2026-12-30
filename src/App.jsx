import React, { useState, useEffect, useMemo } from "react";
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
import { AuthProvider, useAuth } from "./context/AuthContext";
import { PRODUCTS } from "./data/themesData";
import { triggerPaystackCheckout } from "./services/paystackService";
import { sendThemeDeliveryEmail } from "./services/emailDeliveryService";
import { Sparkles, RefreshCw } from "lucide-react";

// Catalog Storefront View Component
function CatalogStorefront({
  currentUser,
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
        <div className="relative z-10 space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2 flex-wrap">
            <span>WELCOME</span>
            <span className="bg-gradient-to-r from-[#1BA657] via-emerald-400 to-[#FFB800] bg-clip-text text-transparent">
              {usernameDisplay}
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Elevate your gadgets with sleek, handcrafted wallpapers and themes from Johnad Traders Group
          </p>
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
          <h3 className="text-lg font-bold text-white">No Matching Themes Found</h3>
          <p className="text-sm text-slate-400 max-w-sm">
            No products match your active search or filter selection. Try adjusting your category or device filter.
          </p>
          <button
            onClick={handleResetFilters}
            className="px-5 py-2.5 rounded-xl glass-button-primary font-bold text-xs cursor-pointer"
          >
            Reset All Filters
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
function SuccessRouteWrapper({ onOpenEmailPreview, setActiveDeliveredEmail }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentUser, addPurchasedProduct } = useAuth();

  const [fallbackRef] = useState(() => `TRX-JTG-${Math.floor(100000 + Math.random() * 900000)}`);
  const reference = searchParams.get("reference") || fallbackRef;
  const productId = searchParams.get("product_id");
  const matchedProduct = useMemo(
    () => PRODUCTS.find((p) => p.id === productId) || PRODUCTS[0],
    [productId]
  );
  const email = searchParams.get("email") || currentUser?.email || "trader@jtgthemes.com";

  const orderData = useMemo(() => ({
    reference,
    product: matchedProduct,
    email
  }), [reference, matchedProduct, email]);

  useEffect(() => {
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
  }, [orderData, matchedProduct, email, reference, setActiveDeliveredEmail, addPurchasedProduct]);

  return (
    <SuccessView
      orderData={orderData}
      onReturnToStore={() => navigate("/")}
      onOpenEmailPreview={onOpenEmailPreview}
    />
  );
}

function MainStoreApp() {
  const navigate = useNavigate();
  const { currentUser, addPurchasedProduct } = useAuth();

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

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3500);
  };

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

  // Execute Single Product Paystack Checkout (after License Gate acceptance)
  const executeBuyNow = (product, customEmail, licenseAcceptedAt) => {
    const buyerEmail = customEmail || currentUser?.email || "trader@jtgthemes.com";
    showToast(`Initializing Checkout for ${product.title}...`);

    triggerPaystackCheckout({
      email: buyerEmail,
      amountNGN: product.priceNGN,
      product,
      onSuccess: async (response) => {
        showToast("Payment verified! Digital theme dispatched to email...");

        const orderInfo = {
          reference: response.reference,
          product,
          email: response.email || buyerEmail,
          licenseAcceptedAt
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

        setQuickViewProduct(null);
        navigate(`/success?reference=${response.reference}&product_id=${product.id}&email=${encodeURIComponent(orderInfo.email)}`);
      },
      onClose: () => {
        showToast("Checkout window closed.");
      }
    });
  };

  // Direct Buy Handler — opens License Agreement Gate first
  const handleBuyNow = (product, customEmail) => {
    setPendingCheckout({
      type: "single",
      product,
      customEmail,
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

  // Execute Cart Checkout (after License Gate acceptance)
  const executeCheckoutCart = async ({ email, amountNGN, items, licenseAcceptedAt, promoCode }) => {
    const mainProduct = items[0] || PRODUCTS[0];
    const buyerEmail = email || currentUser?.email || "trader@jtgthemes.com";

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
    triggerPaystackCheckout({
      email: buyerEmail,
      amountNGN,
      product: {
        ...mainProduct,
        title: items.length > 1 ? `${mainProduct.title} + ${items.length - 1} more` : mainProduct.title
      },
      onSuccess: async (response) => {
        showToast("Payment verified! Digital themes dispatched to email...");
        await finalizeCartOrder({
          reference: response.reference,
          buyerEmail,
          items,
          licenseAcceptedAt,
          promoCode
        });
      },
      onClose: () => {
        showToast("Checkout window closed.");
      }
    });
  };

  // Cart Checkout Handler — opens License Agreement Gate first
  const handleCheckoutCart = ({ email, amountNGN, items, promoCode }) => {
    const mainProduct = items[0] || PRODUCTS[0];
    const totalUSD = amountNGN === 0 ? 0 : items.reduce((sum, item) => sum + (item.priceUSD || 0), 0);
    setPendingCheckout({
      type: "cart",
      email,
      amountNGN,
      items,
      promoCode,
      displayProduct: {
        ...mainProduct,
        title: items.length > 1 ? `${mainProduct.title} + ${items.length - 1} more` : mainProduct.title,
        priceNGN: amountNGN,
        priceUSD: totalUSD
      }
    });
  };

  const handleAcceptLicense = () => {
    if (!pendingCheckout) return;
    const checkout = pendingCheckout;
    const licenseAcceptedAt = new Date().toISOString();
    setPendingCheckout(null);

    if (checkout.type === "single") {
      executeBuyNow(checkout.product, checkout.customEmail, licenseAcceptedAt);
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

  // Filter Products Logic
  const filteredProducts = PRODUCTS.filter((product) => {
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

      {/* React Router Views */}
      <Routes>
        <Route
          path="/"
          element={
            <CatalogStorefront
              currentUser={currentUser}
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
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={() => showToast("Welcome to JTG Themes!")}
      />

      {/* User Purchased Themes Library Drawer */}
      <UserLibraryDrawer
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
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
      />

      {/* Footer */}
      <Footer onResetFilters={handleResetFilters} />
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
