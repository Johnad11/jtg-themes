/**
 * JTG Themes — Order Recovery Endpoint
 * Vercel Serverless Function: /api/recover-order
 *
 * Allows a signed-in buyer to enter their Paystack Transaction Reference
 * (from their Paystack receipt email) to verify and restore any missing purchase
 * caused by a browser refresh during checkout.
 */

import {
  getAdminDb,
  setCorsHeaders,
  verifyPaystackTransaction,
  resolveProductsFromMetadata,
  persistVerifiedOrder,
  CATALOG_PRODUCTS,
} from "./_orderHelper.js";

export default async function handler(req, res) {
  setCorsHeaders(req, res, "POST, OPTIONS");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const { reference, email, userUid, username, fallbackProductId } = req.body || {};
  const cleanRef = String(reference || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();

  if (!cleanRef || !cleanEmail) {
    return res.status(400).json({ error: "Please enter your Paystack transaction reference." });
  }

  try {
    const check = await verifyPaystackTransaction(cleanRef);
    if (!check.configured) {
      return res.status(500).json({ error: "Payment verification is not configured on the server." });
    }

    if (!check.verified) {
      return res.status(402).json({
        error: `This reference (${cleanRef}) does not show a successful payment on Paystack (status: ${check.status}).`,
      });
    }

    if (check.email && check.email !== cleanEmail) {
      return res.status(403).json({
        error: "This payment belongs to a different email address. Sign in with the email you paid with.",
      });
    }

    let items = resolveProductsFromMetadata(check.metadata, check.amountKobo);

    // If an older transaction had no product metadata and shared a price tier (e.g. ₦200), let buyer select the item they bought
    if (items.length === 0 && fallbackProductId) {
      const paidNGN = Math.round(check.amountKobo / 100);
      const chosen = CATALOG_PRODUCTS.find((p) => p.id === fallbackProductId);
      if (chosen && (chosen.priceNGN === paidNGN || paidNGN > 0)) {
        items = [chosen];
      }
    }

    if (items.length === 0) {
      const paidNGN = Math.round(check.amountKobo / 100);
      const priceMatches = CATALOG_PRODUCTS.filter((p) => p.priceNGN === paidNGN);
      return res.status(422).json({
        needsProductSelection: true,
        paidNGN,
        matchingProducts: priceMatches.length > 0 ? priceMatches : CATALOG_PRODUCTS,
        error: "Please select which product you purchased for this reference.",
      });
    }

    const db = getAdminDb();
    await persistVerifiedOrder({
      db,
      reference: cleanRef,
      email: check.email || cleanEmail,
      userUid,
      username,
      items,
      paystackVerified: true,
    });

    return res.status(200).json({
      success: true,
      reference: cleanRef,
      items,
    });
  } catch (err) {
    console.error("[JTG Recover Order Error]", err);
    return res.status(500).json({
      error: "Could not verify this reference right now. Please try again or contact nwabuezejohnad11@gmail.com.",
    });
  }
}
