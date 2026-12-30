/**
 * JTG Themes — Server-Side Order Recorder
 * Vercel Serverless Function: /api/record-order
 *
 * Records verified purchases in Firestore using Firebase Admin SDK
 * (handles single items, multi-item carts, and auto-recovery after mobile bank-app refreshes).
 */

import {
  getAdminDb,
  setCorsHeaders,
  verifyPaystackTransaction,
  persistVerifiedOrder,
  resolveProductsFromMetadata,
} from "./_orderHelper.js";

export default async function handler(req, res) {
  setCorsHeaders(req, res, "POST, OPTIONS");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const {
    reference,
    email,
    userUid,
    username,
    product,
    items,
    licenseAcceptedAt,
    promoCode,
  } = req.body || {};

  const inputItems = Array.isArray(items) && items.length > 0 ? items : product?.id ? [product] : [];

  if (!reference || inputItems.length === 0) {
    return res.status(400).json({ error: "Missing required fields: reference and product." });
  }

  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail) {
    return res.status(400).json({ error: "Missing buyer email." });
  }

  try {
    const db = getAdminDb();

    // Free NEWYEAR offer for Trader DNA (new users only)
    const isNewYearFree =
      String(promoCode || "").toUpperCase() === "NEWYEAR" &&
      inputItems.length === 1 &&
      inputItems[0].id === "jtg-trader-dna";

    if (isNewYearFree) {
      const prevOrders = await db
        .collection("orders")
        .where("email", "==", cleanEmail)
        .limit(1)
        .get();
      if (!prevOrders.empty) {
        return res.status(403).json({
          error: "The NEWYEAR code is for new users only.",
        });
      }
    }

    let paystackVerified = false;
    let verifiedEmail = cleanEmail;
    let finalItems = inputItems;

    if (!isNewYearFree) {
      const check = await verifyPaystackTransaction(reference);
      if (check.configured) {
        if (!check.verified) {
          return res.status(402).json({
            error: "Payment has not been completed on Paystack.",
            paymentStatus: check.status,
          });
        }
        paystackVerified = true;
        if (check.email) verifiedEmail = check.email;
        const metaItems = resolveProductsFromMetadata(check.metadata, check.amountKobo);
        if (metaItems.length > 0 && inputItems.length === 0) {
          finalItems = metaItems;
        }
      }
    }

    const { resolvedUid, productIds } = await persistVerifiedOrder({
      db,
      reference,
      email: verifiedEmail,
      userUid,
      username,
      items: finalItems,
      licenseAcceptedAt,
      promoCode,
      paystackVerified,
    });

    return res.status(200).json({
      success: true,
      reference,
      productIds,
      userUid: resolvedUid,
      paystackVerified,
    });
  } catch (err) {
    console.error("[JTG Record Order Error]", err);
    return res.status(500).json({
      error: "Failed to record order on server.",
    });
  }
}
