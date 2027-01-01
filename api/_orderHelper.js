/**
 * Shared server-side order verification & Firestore persistence helpers.
 */

import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

export function getAdminDb() {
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

export function setCorsHeaders(req, res, methods = "POST, OPTIONS") {
  const origin = req.headers.origin;
  if (
    origin &&
    (ALLOWED_ORIGINS.includes(origin) || origin.endsWith(".vercel.app"))
  ) {
    res.setHeader("Access-Control-Allow-Origin", origin);
  } else {
    res.setHeader("Access-Control-Allow-Origin", "https://themes.johnadtradersgroup.name.ng");
  }
  res.setHeader("Access-Control-Allow-Methods", methods);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

// Catalog reference for webhook / recovery fallback when metadata only provides product IDs or amount
export const CATALOG_PRODUCTS = [
  { id: "jtg-starter-pack-v1", title: "JTG STARTER PACK V1", priceNGN: 1500, priceUSD: 1.95, deviceType: "Complete Ecosystem Bundle" },
  { id: "jtg-starter-pack-v2", title: "JTG STARTER PACK V2", priceNGN: 1000, priceUSD: 1.30, deviceType: "Complete Ecosystem Bundle" },
  { id: "jtg-trader-dna", title: "Trader DNA", priceNGN: 800, priceUSD: 1.00, deviceType: "Complete Ecosystem Bundle" },
  { id: "jtg-t01-pc-lonely-candles", title: "Bull vs Bear", priceNGN: 250, priceUSD: 0.35, deviceType: "Mac/PC" },
  { id: "jtg-t02-pc-scaling", title: "Start Scaling", priceNGN: 250, priceUSD: 0.35, deviceType: "Mac/PC" },
  { id: "jtg-t03-i-lonely-candles", title: "Bull vs Bear (iPhone)", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-t04-a-space-traders", title: "The Climb", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-t05-a-lonely-candles", title: "Bull vs Bear (Android)", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-t06-a-scaling", title: "Start Scaling (Android)", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-do-not-disturb-android", title: "Do Not Disturb Android", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-one-more-rep-android", title: "One More Rep Android", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-quiet-work-android", title: "Quiet Work Android", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-show-up-android", title: "Show Up Android", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-slow-is-smooth-android", title: "Slow Is Smooth Android", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-do-not-disturb-iphone", title: "Do Not Disturb iPhone", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-quiet-work-iphone", title: "Quiet Work iPhone", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-one-more-rep-iphone", title: "One More Rep iPhone", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-show-up-iphone", title: "Show Up iPhone", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-slow-is-smooth-iphone", title: "Slow Is Smooth iPhone", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-365-chances-ipad", title: "365 Chances", priceNGN: 350, priceUSD: 0.45, deviceType: "iPad/Tablet" },
  { id: "jtg-true-north-ipad", title: "True North", priceNGN: 350, priceUSD: 0.45, deviceType: "iPad/Tablet" },
  { id: "jtg-blank-canvas-desktop", title: "Blank Canvas", priceNGN: 500, priceUSD: 0.65, deviceType: "Mac/PC" },
  { id: "jtg-deep-work-desktop", title: "Deep Work", priceNGN: 500, priceUSD: 0.65, deviceType: "Mac/PC" },
  { id: "jtg-mile-20-desktop", title: "Mile 20", priceNGN: 500, priceUSD: 0.65, deviceType: "Mac/PC" },
  { id: "jtg-compound-android", title: "Compound Android", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-dips-are-discounts-android", title: "Dips Are Discounts Android", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-diversify-android", title: "Diversify Android", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-market-pulse-android", title: "Market Pulse Android", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-risk-first-android", title: "Risk First Android", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-compound-iphone", title: "Compound iPhone", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-dips-are-discounts-iphone", title: "Dips Are Discounts iPhone", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-diversify-iphone", title: "Diversify iPhone", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-market-pulse-iphone", title: "Market Pulse iPhone", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-risk-first-iphone", title: "Risk First iPhone", priceNGN: 250, priceUSD: 0.35, deviceType: "iPhone/Android" },
  { id: "jtg-the-ledger-ipad", title: "The Ledger", priceNGN: 350, priceUSD: 0.45, deviceType: "iPad/Tablet" },
  { id: "jtg-two-moons-ipad", title: "Two Moons", priceNGN: 350, priceUSD: 0.45, deviceType: "iPad/Tablet" },
  { id: "jtg-doubling-desktop", title: "Doubling", priceNGN: 500, priceUSD: 0.65, deviceType: "Mac/PC" },
  { id: "jtg-market-hours-desktop", title: "Market Hours", priceNGN: 500, priceUSD: 0.65, deviceType: "Mac/PC" },
  { id: "jtg-order-book-desktop", title: "Order Book", priceNGN: 500, priceUSD: 0.65, deviceType: "Mac/PC" },
];

export async function verifyPaystackTransaction(reference) {
  const paystackSecret = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!paystackSecret) {
    return { configured: false, verified: false, status: "unconfigured" };
  }

  const verifyRes = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: `Bearer ${paystackSecret}`,
      },
    }
  );

  const verifyData = await verifyRes.json().catch(() => ({}));
  const txData = verifyData?.data || {};
  const txStatus = String(txData.status || "").toLowerCase();

  return {
    configured: true,
    verified: Boolean(verifyRes.ok && verifyData?.status && txStatus === "success"),
    status: txStatus || (verifyRes.ok ? "unknown" : "not_found"),
    email: txData.customer?.email ? txData.customer.email.trim().toLowerCase() : "",
    amountKobo: Number(txData.amount || 0),
    metadata: txData.metadata || {},
  };
}

/**
 * Extract product objects from Paystack transaction metadata (custom_fields or product_ids).
 */
export function resolveProductsFromMetadata(metadata = {}, amountKobo = 0) {
  const ids = new Set();

  if (Array.isArray(metadata.product_ids)) {
    metadata.product_ids.forEach((id) => id && ids.add(String(id).trim()));
  } else if (typeof metadata.product_ids === "string") {
    metadata.product_ids
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((id) => ids.add(id));
  }

  if (Array.isArray(metadata.custom_fields)) {
    metadata.custom_fields.forEach((field) => {
      const key = String(field?.variable_name || "").toLowerCase();
      const val = String(field?.value || "").trim();
      if (!val) return;
      if (key === "product_id") ids.add(val);
      if (key === "product_ids") {
        val.split(",").map((s) => s.trim()).filter(Boolean).forEach((id) => ids.add(id));
      }
    });
  }

  const matched = Array.from(ids)
    .map((id) => CATALOG_PRODUCTS.find((p) => p.id === id) || { id, title: id, priceNGN: 0, priceUSD: 0, deviceType: "Bundle" })
    .filter(Boolean);

  if (matched.length > 0) return matched;

  // Fallback by matching product_title in custom_fields
  const titleField = Array.isArray(metadata.custom_fields)
    ? metadata.custom_fields.find((f) => f?.variable_name === "product_title")?.value
    : "";
  if (titleField) {
    const byTitle = CATALOG_PRODUCTS.find(
      (p) => p.title.toLowerCase() === String(titleField).trim().toLowerCase()
    );
    if (byTitle) return [byTitle];
  }

  // Last-resort match if paid amount uniquely matches a catalog item
  const paidNGN = Math.round(amountKobo / 100);
  if (paidNGN > 0) {
    const priceMatches = CATALOG_PRODUCTS.filter((p) => p.priceNGN === paidNGN);
    if (priceMatches.length === 1) return priceMatches;
  }

  return [];
}

/**
 * Look up real Firebase UID by email if `preferredUid` is missing or "guest".
 */
export async function resolveUserUid(db, preferredUid, email) {
  if (
    preferredUid &&
    preferredUid !== "guest" &&
    !String(preferredUid).startsWith("demo-")
  ) {
    return preferredUid;
  }
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!cleanEmail) return "guest";

  try {
    const emailMapSnap = await db.collection("email_usernames").doc(cleanEmail).get();
    if (emailMapSnap.exists && emailMapSnap.data()?.uid) {
      return emailMapSnap.data().uid;
    }
    const snap = await db
      .collection("users")
      .where("email", "==", cleanEmail)
      .limit(1)
      .get();
    if (!snap.empty) return snap.docs[0].id;
  } catch (err) {
    console.warn("[resolveUserUid notice]", err);
  }
  return "guest";
}

/**
 * Persist verified order + attach all items to `users/{uid}.themes.purchasedThemes` without duplicates.
 */
export async function persistVerifiedOrder({
  db,
  reference,
  email,
  userUid,
  username,
  items,
  licenseAcceptedAt,
  promoCode,
  paystackVerified,
}) {
  const cleanEmail = (email || "").trim().toLowerCase();
  const resolvedUid = await resolveUserUid(db, userUid, cleanEmail);
  const validItems = (items || []).filter((it) => it && it.id);
  if (validItems.length === 0) {
    throw new Error("No valid products found for order.");
  }

  const firstItem = validItems[0];
  const orderRef = db.collection("orders").doc(reference);
  const productIds = validItems.map((it) => it.id);

  await orderRef.set(
    {
      reference,
      userUid: resolvedUid,
      username: username || "user",
      email: cleanEmail,
      productId: firstItem.id,
      productIds: FieldValue.arrayUnion(...productIds),
      productTitle:
        validItems.length > 1
          ? `${firstItem.title || firstItem.id} + ${validItems.length - 1} more`
          : firstItem.title || firstItem.id,
      amountNGN: validItems.reduce((sum, it) => sum + Number(it.priceNGN || 0), 0),
      amountUSD: validItems.reduce((sum, it) => sum + Number(it.priceUSD || 0), 0),
      deviceType: firstItem.deviceType || "Bundle",
      licenseAcceptedAt: licenseAcceptedAt || new Date().toISOString(),
      promoCode: promoCode || "",
      status: "success",
      paymentGateway: "paystack",
      paystackVerified: Boolean(paystackVerified),
      createdAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  if (resolvedUid && resolvedUid !== "guest") {
    const userRef = db.collection("users").doc(resolvedUid);
    await db.runTransaction(async (tx) => {
      const userSnap = await tx.get(userRef);
      const existingData = userSnap.exists ? userSnap.data() : {};
      const existingThemes = Array.isArray(existingData?.themes?.purchasedThemes)
        ? existingData.themes.purchasedThemes
        : [];

      const nowIso = new Date().toISOString();
      const merged = [...existingThemes];

      validItems.forEach((item) => {
        const alreadyHas = merged.some(
          (entry) => (entry.id || entry.product?.id) === item.id && entry.reference === reference
        );
        if (!alreadyHas) {
          merged.push({
            id: item.id,
            title: item.title || item.id,
            reference,
            purchasedAt: nowIso,
            downloadUrl: "https://themes.johnadtradersgroup.name.ng/?library=open",
          });
        }
      });

      tx.set(
        userRef,
        {
          themes: {
            purchasedThemes: merged,
          },
        },
        { merge: true }
      );
    });
  }

  return { resolvedUid, productIds };
}
