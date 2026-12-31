/**
 * Shared promo code evaluation for both CartDrawer and direct Buy Now (LicenseGateModal).
 */

export function evaluatePromoCode({ rawCode, items = [], isNewUser = false }) {
  const code = String(rawCode || "").trim().toUpperCase();
  const rawSubtotalNGN = items.reduce((acc, item) => acc + Number(item.priceNGN || 0), 0);
  const rawSubtotalUSD = items.reduce((acc, item) => acc + Number(item.priceUSD || 0), 0);
  const traderDnaItem = items.find((item) => item.id === "jtg-trader-dna");

  if (!code) {
    return {
      valid: false,
      appliedPromo: "",
      discountPercent: 0,
      discountNGN: 0,
      discountUSD: 0,
      finalNGN: rawSubtotalNGN,
      finalUSD: rawSubtotalUSD,
      message: "Enter a promo code.",
    };
  }

  if (code === "NEWYEAR") {
    if (!isNewUser) {
      return {
        valid: false,
        appliedPromo: "",
        discountPercent: 0,
        discountNGN: 0,
        discountUSD: 0,
        finalNGN: rawSubtotalNGN,
        finalUSD: rawSubtotalUSD,
        message: "The NEWYEAR code is for new users only.",
      };
    }
    if (!traderDnaItem) {
      return {
        valid: false,
        appliedPromo: "",
        discountPercent: 0,
        discountNGN: 0,
        discountUSD: 0,
        finalNGN: rawSubtotalNGN,
        finalUSD: rawSubtotalUSD,
        message: "The NEWYEAR code applies 100% off Trader DNA only.",
      };
    }

    const discountNGN = Number(traderDnaItem.priceNGN || 0);
    const discountUSD = Number(traderDnaItem.priceUSD || 0);
    return {
      valid: true,
      appliedPromo: "NEWYEAR",
      discountPercent: 100,
      discountNGN,
      discountUSD,
      finalNGN: Math.max(0, Math.round(rawSubtotalNGN - discountNGN)),
      finalUSD: Math.max(0, rawSubtotalUSD - discountUSD),
      message: "NEWYEAR applied! Trader DNA is 100% FREE for new users.",
    };
  }

  if (code === "JTG10" || code === "BULL10") {
    const discountNGN = Math.round(rawSubtotalNGN * 0.1);
    const discountUSD = rawSubtotalUSD * 0.1;
    return {
      valid: true,
      appliedPromo: code,
      discountPercent: 10,
      discountNGN,
      discountUSD,
      finalNGN: Math.max(0, Math.round(rawSubtotalNGN - discountNGN)),
      finalUSD: Math.max(0, rawSubtotalUSD - discountUSD),
      message: "10% discount applied.",
    };
  }

  if (code === "VIP20") {
    const discountNGN = Math.round(rawSubtotalNGN * 0.2);
    const discountUSD = rawSubtotalUSD * 0.2;
    return {
      valid: true,
      appliedPromo: code,
      discountPercent: 20,
      discountNGN,
      discountUSD,
      finalNGN: Math.max(0, Math.round(rawSubtotalNGN - discountNGN)),
      finalUSD: Math.max(0, rawSubtotalUSD - discountUSD),
      message: "20% discount applied.",
    };
  }

  return {
    valid: false,
    appliedPromo: "",
    discountPercent: 0,
    discountNGN: 0,
    discountUSD: 0,
    finalNGN: rawSubtotalNGN,
    finalUSD: rawSubtotalUSD,
    message: "Invalid promo code.",
  };
}
