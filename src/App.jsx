import React, { useState, useEffect } from "react";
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
import { AuthProvider, useAuth } from "./context/AuthContext";
import { PRODUCTS } from "./data/themesData";
import { triggerPaystackCheckout } from "./services/paystackService";
import { sendThemeDeliveryEmail } from "./services/emailDeliveryService";
import { Sparkles, ShieldCheck, Zap, Layers, RefreshCw } from "lucide-react";

function MainStoreApp() {
  const { currentUser, addPurchasedProduct } = useAuth();

  // Navigation & View Routing State
  const [currentView, setCurrentView] = useState("store"); // 'store' | 'success'
  const [successOrderData, setSuccessOrderData] = useState(null);

  // Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedDevice, setSelectedDevice] = useState("All");
  const [sortBy, setSortBy] = useState("featured");

  // Currency State
  const [currency, setCurrency] = useState("NGN"); // 'NGN' | 'USD'

  // Cart & Modal State
  const [cartItems, setCartItems] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [toastMessage, setToastMessage] = useState("");

  // New Modals State: Auth, Library, Email Preview
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [activeDeliveredEmail, setActiveDeliveredEmail] = useState(null);

  // Check URL params on mount for /success?reference=...
  useEffect(() => {
    const handleUrlChange = () => {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get("reference");
      if (ref || window.location.pathname === "/success") {
        const prodId = params.get("product_id");
        const matchedProd = PRODUCTS.find((p) => p.id === prodId) || PRODUCTS[0];
        const userEmail = params.get("email") || currentUser?.email || "trader@jtgthemes.com";
        const orderInfo = {
          reference: ref || `TRX-JTG-${Math.floor(100000 + Math.random() * 900000)}`,
          product: matchedProd,
          email: userEmail
        };
        setSuccessOrderData(orderInfo);
        
        // Ensure email delivery record exists
        const emailResult = sendThemeDeliveryEmail({
          orderData: orderInfo,
          product: matchedProd,
          email: userEmail,
          reference: orderInfo.reference
        });
        setActiveDeliveredEmail(emailResult);
        addPurchasedProduct(orderInfo);

        setCurrentView("success");
      } else {
        setCurrentView("store");
      }
    };

    handleUrlChange();
    window.addEventListener("popstate", handleUrlChange);
    return () => window.removeEventListener("popstate", handleUrlChange);
  }, [currentUser]);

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
    setSelectedCategory("All");
    setSelectedDevice("All");
    setSortBy("featured");
  };

  // Direct Paystack Buy Handler
  const handleBuyNow = (product, customEmail) => {
    const buyerEmail = customEmail || currentUser?.email || "trader@jtgthemes.com";
    showToast(`Initializing Paystack Checkout for ${product.title}...`);
    
    triggerPaystackCheckout({
      email: buyerEmail,
      amountNGN: product.priceNGN,
      product,
      onSuccess: (response) => {
        showToast("Payment verified! Digital theme dispatched to email...");
        
        const orderInfo = {
          reference: response.reference,
          product,
          email: response.email || buyerEmail
        };

        // Automated Email Delivery
        const deliveredMail = sendThemeDeliveryEmail({
          orderData: orderInfo,
          product,
          email: orderInfo.email,
          reference: orderInfo.reference
        });
        setActiveDeliveredEmail(deliveredMail);

        // Save to user's permanent library
        addPurchasedProduct(orderInfo);

        const newUrl = `${window.location.pathname}?reference=${response.reference}&product_id=${product.id}&email=${encodeURIComponent(orderInfo.email)}`;
        window.history.pushState({}, "", newUrl);

        setSuccessOrderData(orderInfo);
        setCurrentView("success");
        setQuickViewProduct(null);
      },
      onClose: () => {
        showToast("Paystack payment cancelled.");
      }
    });
  };

  // Cart Paystack Checkout Handler
  const handleCheckoutCart = ({ email, amountNGN, items }) => {
    const mainProduct = items[0] || PRODUCTS[0];
    const buyerEmail = email || currentUser?.email || "trader@jtgthemes.com";

    showToast("Initializing Paystack Checkout for Cart items...");
    triggerPaystackCheckout({
      email: buyerEmail,
      amountNGN,
      product: {
        ...mainProduct,
        title: items.length > 1 ? `${mainProduct.title} + ${items.length - 1} more` : mainProduct.title
      },
      onSuccess: (response) => {
        showToast("Payment verified! Digital themes dispatched to email...");

        const orderInfo = {
          reference: response.reference,
          product: mainProduct,
          email: buyerEmail
        };

        // Automated Email Delivery for all items in cart
        items.forEach((item) => {
          sendThemeDeliveryEmail({
            orderData: orderInfo,
            product: item,
            email: buyerEmail,
            reference: orderInfo.reference
          });
          addPurchasedProduct({
            reference: orderInfo.reference,
            product: item,
            email: buyerEmail
          });
        });

        const deliveredMail = sendThemeDeliveryEmail({
          orderData: orderInfo,
          product: mainProduct,
          email: buyerEmail,
          reference: orderInfo.reference
        });
        setActiveDeliveredEmail(deliveredMail);

        const newUrl = `${window.location.pathname}?reference=${response.reference}&product_id=${mainProduct.id}&email=${encodeURIComponent(buyerEmail)}`;
        window.history.pushState({}, "", newUrl);

        setSuccessOrderData(orderInfo);
        setCartItems([]);
        setIsCartOpen(false);
        setCurrentView("success");
      },
      onClose: () => {
        showToast("Paystack payment window closed.");
      }
    });
  };

  const handleReturnToStore = () => {
    window.history.pushState({}, "", window.location.pathname);
    setCurrentView("store");
  };

  // Filter Products Logic
  const filteredProducts = PRODUCTS.filter((product) => {
    if (selectedCategory !== "All" && product.category !== selectedCategory) {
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
        currency={currency}
        setCurrency={setCurrency}
        cartCount={cartItems.length}
        onOpenCart={() => setIsCartOpen(true)}
        onResetFilters={handleResetFilters}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenLibrary={() => setIsLibraryOpen(true)}
      />

      {/* View Routing Conditional Render */}
      {currentView === "success" ? (
        <SuccessView
          orderData={successOrderData}
          onReturnToStore={handleReturnToStore}
          onOpenEmailPreview={() => setIsEmailModalOpen(true)}
        />
      ) : (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          
          {/* Hero Banner Section */}
          <section className="relative rounded-3xl p-8 sm:p-12 glass-panel border border-[rgba(22,44,153,0.35)] overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-glow-orb-1 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-80 h-80 bg-glow-orb-2 pointer-events-none" />

            <div className="relative z-10 max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1BA657]/20 border border-[#1BA657]/40 text-[#1BA657] text-xs font-bold uppercase tracking-wider">
                <Zap className="w-3.5 h-3.5 fill-[#1BA657]" />
                <span>Next-Gen FX & Web3 Digital Assets</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
                High-Performance <br />
                <span className="bg-gradient-to-r from-[#1BA657] via-emerald-400 to-[#FFB800] bg-clip-text text-transparent">
                  Digital Themes & Setups
                </span>
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Elevate your trading workstation with OLED candlestick wallpapers, handcrafted FX & Web3 app icons, and custom lockscreen widgets for iOS, Android & Desktop. Instant email delivery on every purchase.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  onClick={() => {
                    setSelectedDevice("Complete Ecosystem Bundle");
                  }}
                  className="px-6 py-3.5 rounded-xl glass-button-primary font-extrabold text-xs sm:text-sm flex items-center gap-2"
                >
                  <Layers className="w-4 h-4 text-white" />
                  Explore Ecosystem Bundles
                </button>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <ShieldCheck className="w-4 h-4 text-[#1BA657]" />
                  <span>Instant Automated Email Delivery • Paystack Verified</span>
                </div>
              </div>
            </div>
          </section>

          {/* Filter System & Pills */}
          <FilterBar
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
                className="px-5 py-2.5 rounded-xl glass-button-primary font-bold text-xs"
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
                  currency={currency}
                  onQuickView={(p) => setQuickViewProduct(p)}
                  onBuyNow={(p) => handleBuyNow(p)}
                  onAddToCart={handleAddToCart}
                />
              ))}
            </div>
          )}

        </main>
      )}

      {/* Quick View Modal */}
      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          currency={currency}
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
        currency={currency}
        onCheckoutCart={handleCheckoutCart}
      />

      {/* Auth Modal (Sign Up / Sign In) */}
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
