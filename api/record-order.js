/**
 * JTG Themes — Server-Side Order Recorder
 * Vercel Serverless Function: /api/record-order
 *
 * Records verified purchases in Firestore using Firebase Admin SDK
 * (so restrictive client Firestore rules never block legitimate orders).
 *
 * If PAYSTACK_SECRET_KEY is configured in Vercel, it also verifies the
 * transaction directly against Paystack's API before recording the order.
 *
 * Required Environment Variables (Vercel):
 *   FIREBASE_PROJECT_ID
 *   FIREBASE_CLIENT_EMAIL
 *   FIREBASE_PRIVATE_KEY
 *
 * Recommended Environment Variable (Vercel):
 *   PAYSTACK_SECRET_KEY    — sk_test_... or sk_live_... (verifies payment server-side)
 */

import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

function getAdminDb() {
  if (!getApps().length) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

    if (!projectId || !clientEmail || !privateKey) {
      throw new Error("Firebase Admin environment variables are not configured.");
    }

    initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });
  }

  return getFirestore();
}

const ALLOWED_ORIGINS = [
  "https://themes.johnadtradersgroup.name.ng",
  "https://www.themes.johnadtradersgroup.name.ng",
  "http://localhost:5173",
  "http://localhost:3000",
];

export default async function handler(req, res) {
  const origin = req.headers.origin;
  if (
    origin &&
    (ALLOWED_ORIGINS.includes(origin) || origin.endsWith(".vercel.app"))
  ) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  } else {
    res.setHeader("Access-Control-Allow-Origin", "https://themes.johnadtradersgroup.name.ng");
  }
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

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
    licenseAcceptedAt,
    promoCode,
  } = req.body || {};

  if (!reference || !product?.id) {
    return res.status(400).json({ error: "Missing required fields: reference and product.id." });
  }

  const cleanEmail = (email || "").trim().toLowerCase();
  if (!cleanEmail) {
    return res.status(400).json({ error: "Missing buyer email." });
  }

  try {
    const db = getAdminDb();

    // Check if this is the eligible NEWYEAR free offer for Trader DNA (new users only)
    const isNewYearFree =
      String(promoCode || "").toUpperCase() === "NEWYEAR" &&
      product.id === "jtg-trader-dna";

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

    // Optional (recommended) server-side Paystack verification (skipped only for free NEWYEAR Trader DNA)
    const paystackSecret = process.env.PAYSTACK_SECRET_KEY?.trim();
    let paystackVerified = false;
    let verifiedEmail = cleanEmail;

    if (paystackSecret && !isNewYearFree) {
      const verifyRes = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
          headers: {
            Authorization: `Bearer ${paystackSecret}`,
          },
        }
      );

      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData?.status || verifyData?.data?.status !== "success") {
        return res.status(402).json({
          error: "Payment could not be verified with Paystack.",
        });
      }

      paystackVerified = true;
      if (verifyData.data.customer?.email) {
        verifiedEmail = verifyData.data.customer.email.trim().toLowerCase();
      }
    }

    const orderRef = db.collection("orders").doc(reference);

    await orderRef.set(
      {
        reference,
        userUid: userUid || "guest",
        username: username || "guest",
        email: verifiedEmail,
        productId: product.id,
        productIds: FieldValue.arrayUnion(product.id),
        productTitle: product.title || product.id,
        amountNGN: product.priceNGN ?? 0,
        amountUSD: product.priceUSD ?? 0,
        deviceType: product.deviceType || "Bundle",
        licenseAcceptedAt: licenseAcceptedAt || new Date().toISOString(),
        status: "success",
        paymentGateway: "paystack",
        paystackVerified,
        createdAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    // If user has a real UID, also attach to their Firestore library
    if (userUid && userUid !== "guest" && !String(userUid).startsWith("demo-")) {
      const userRef = db.collection("users").doc(userUid);
      await userRef.set(
        {
          themes: {
            purchasedThemes: FieldValue.arrayUnion({
              id: product.id,
              title: product.title || product.id,
              reference,
              purchasedAt: new Date().toISOString(),
              downloadUrl: product.downloadUrl || "https://themes.johnadtradersgroup.name.ng/?library=open",
            }),
          },
        },
        { merge: true }
      );
    }

    return res.status(200).json({
      success: true,
      reference,
      productId: product.id,
      paystackVerified,
    });
  } catch (err) {
    console.error("[JTG Record Order Error]", err);
    return res.status(500).json({
      error: "Failed to record order on server.",
    });
  }
}
