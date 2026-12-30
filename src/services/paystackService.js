const PENDING_PAYMENT_KEY = "jtg_pending_payment";
const PENDING_PAYMENT_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export const savePendingPayment = (payload) => {
  try {
    localStorage.setItem(
      PENDING_PAYMENT_KEY,
      JSON.stringify({ ...payload, createdAt: Date.now() })
    );
  } catch {}
};

export const getPendingPayment = () => {
  try {
    const raw = localStorage.getItem(PENDING_PAYMENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.reference || !parsed?.createdAt) {
      localStorage.removeItem(PENDING_PAYMENT_KEY);
      return null;
    }
    if (Date.now() - parsed.createdAt > PENDING_PAYMENT_TTL_MS) {
      localStorage.removeItem(PENDING_PAYMENT_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const clearPendingPayment = (reference) => {
  try {
    if (!reference) {
      localStorage.removeItem(PENDING_PAYMENT_KEY);
      return;
    }
    const existing = getPendingPayment();
    if (!existing || existing.reference === reference) {
      localStorage.removeItem(PENDING_PAYMENT_KEY);
    }
  } catch {}
};

/**
 * Utility to load Paystack Inline JS script dynamically
 */
export const loadPaystackScript = () => {
  return new Promise((resolve) => {
    if (window.PaystackPop) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://js.paystack.co/v1/inline.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

/**
 * Trigger Paystack Inline checkout
 */
export const triggerPaystackCheckout = async ({
  email,
  amountNGN,
  product,
  items,
  userUid,
  username,
  licenseAcceptedAt,
  promoCode,
  publicKey =
    import.meta.env.VITE_PAYSTACK_PUBLIC_KEY ||
    import.meta.env.PAYSTACK_PUBLIC_KEY,
  onSuccess,
  onClose,
  onError
}) => {
  if (!publicKey) {
    console.error("Paystack public key is not configured.");
    if (onError) onError(new Error("Payment gateway is not configured. Please contact support."));
    return;
  }

  const isLoaded = await loadPaystackScript();
  const reference = `TRX-JTG-${Math.floor(100000 + Math.random() * 900000)}-${Date.now().toString().slice(-4)}`;
  const amountInKobo = Math.round(amountNGN * 100);
  const checkoutItems = Array.isArray(items) && items.length > 0 ? items : [product];
  const productIdsCsv = checkoutItems.map((it) => it.id).join(",");

  if (isLoaded && window.PaystackPop) {
    try {
      // Persist pending checkout before opening Paystack so switching to a bank app / browser refresh can auto-recover
      savePendingPayment({
        reference,
        email,
        userUid: userUid || "",
        username: username || "",
        items: checkoutItems.map((it) => ({
          id: it.id,
          title: it.title,
          priceNGN: it.priceNGN,
          priceUSD: it.priceUSD,
          deviceType: it.deviceType,
          downloadUrl: it.downloadUrl || "https://themes.johnadtradersgroup.name.ng/?library=open",
        })),
        licenseAcceptedAt: licenseAcceptedAt || new Date().toISOString(),
        promoCode: promoCode || "",
      });

      const handler = window.PaystackPop.setup({
        key: publicKey,
        email,
        amount: amountInKobo,
        currency: "NGN",
        ref: reference,
        metadata: {
          product_ids: productIdsCsv,
          user_uid: userUid || "",
          username: username || "",
          license_accepted_at: licenseAcceptedAt || new Date().toISOString(),
          promo_code: promoCode || "",
          custom_fields: [
            {
              display_name: "Product Title",
              variable_name: "product_title",
              value: product.title
            },
            {
              display_name: "Product ID",
              variable_name: "product_id",
              value: product.id
            },
            {
              display_name: "Product IDs",
              variable_name: "product_ids",
              value: productIdsCsv
            }
          ]
        },
        callback: (response) => {
          onSuccess({
            reference: response.reference || reference,
            status: "success",
            trans: response.trans || response.transaction,
            product,
            email
          });
        },
        onClose: () => {
          if (onClose) onClose();
        }
      });
      handler.openIframe();
    } catch (err) {
      clearPendingPayment(reference);
      console.error("Paystack checkout error:", err);
      if (onError) onError(err);
    }
  } else {
    const loadErr = new Error("Unable to load Paystack checkout. Please check your connection or disable ad blockers and try again.");
    console.error(loadErr.message);
    if (onError) onError(loadErr);
  }
};
