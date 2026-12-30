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

  if (isLoaded && window.PaystackPop) {
    try {
      const handler = window.PaystackPop.setup({
        key: publicKey,
        email,
        amount: amountInKobo,
        currency: "NGN",
        ref: reference,
        metadata: {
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
      console.error("Paystack checkout error:", err);
      if (onError) onError(err);
    }
  } else {
    const loadErr = new Error("Unable to load Paystack checkout. Please check your connection or disable ad blockers and try again.");
    console.error(loadErr.message);
    if (onError) onError(loadErr);
  }
};
