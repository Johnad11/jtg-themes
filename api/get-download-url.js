/**
 * JTG Themes — Secure Download URL Generator
 * Vercel Serverless Function: /api/get-download-url
 *
 * Validates purchase in Firestore, checks buyer email & download limits,
 * then generates a time-limited Firebase Storage signed URL.
 *
 * Required Environment Variables (set in Vercel dashboard):
 *   FIREBASE_PROJECT_ID      — your Firebase project ID
 *   FIREBASE_CLIENT_EMAIL    — service account client email
 *   FIREBASE_PRIVATE_KEY     — service account private key (with \n newlines)
 *   FIREBASE_STORAGE_BUCKET  — e.g. jtg-journal.firebasestorage.app
 */

import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

function getFirebaseAdmin() {
  if (!getApps().length) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
    const storageBucket = process.env.FIREBASE_STORAGE_BUCKET || "jtg-journal.firebasestorage.app";

    if (!projectId || !clientEmail || !privateKey) {
      throw new Error("Firebase Admin environment variables are not configured.");
    }

    initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
      storageBucket,
    });
  }

  return {
    db: getFirestore(),
    storage: getStorage(),
  };
}

const MAX_DOWNLOADS = 5;
const LINK_EXPIRY_MS = 48 * 60 * 60 * 1000; // 48 hours in milliseconds
const ALLOWED_ORIGINS = [
  "https://themes.johnadtradersgroup.name.ng",
  "https://www.themes.johnadtradersgroup.name.ng",
  "http://localhost:5173",
  "http://localhost:3000"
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

  const { reference, productId, userEmail } = req.body || {};

  if (!reference || !productId) {
    return res.status(400).json({ error: "Missing required fields: reference and productId." });
  }

  try {
    const { db, storage } = getFirebaseAdmin();
    const orderRef = db.collection("orders").doc(reference);

    // ── Step 1: Verify order, product match, email, and download limit inside a transaction ──
    const txResult = await db.runTransaction(async (tx) => {
      const orderSnap = await tx.get(orderRef);

      if (!orderSnap.exists) {
        return {
          status: 403,
          body: {
            error: "Purchase not found. Please contact nwabuezejohnad11@gmail.com with your order reference.",
          },
        };
      }

      const order = orderSnap.data();

      // Support both single-product orders and multi-item cart orders
      const purchasedIds = Array.isArray(order.productIds)
        ? order.productIds
        : order.productId
        ? [order.productId]
        : [];

      if (!purchasedIds.includes(productId)) {
        return {
          status: 403,
          body: { error: "Product mismatch. Access denied." },
        };
      }

      // Verify buyer email matches order email if provided
      if (
        userEmail &&
        order.email &&
        userEmail.trim().toLowerCase() !== order.email.trim().toLowerCase()
      ) {
        return {
          status: 403,
          body: { error: "Account email does not match this purchase." },
        };
      }

      // Track download count per productId (with fallback to legacy downloadCount field)
      const downloadCounts = order.downloadCounts || {};
      const currentCount =
        typeof downloadCounts[productId] === "number"
          ? downloadCounts[productId]
          : order.productId === productId && typeof order.downloadCount === "number"
          ? order.downloadCount
          : 0;

      if (currentCount >= MAX_DOWNLOADS) {
        return {
          status: 403,
          body: {
            error: `Download limit reached (${MAX_DOWNLOADS}/${MAX_DOWNLOADS}). Contact nwabuezejohnad11@gmail.com to request a reset.`,
            limitReached: true,
            downloadsUsed: currentCount,
            downloadsRemaining: 0,
          },
        };
      }

      return {
        status: 200,
        order,
        currentCount,
        nextCount: currentCount + 1,
      };
    });

    if (txResult.status !== 200) {
      return res.status(txResult.status).json(txResult.body);
    }

    // ── Step 2: Check Firebase Storage file & generate signed URL ──
    // Files must be uploaded to Storage at: products/{productId}/{productId}.zip
    const bucket = storage.bucket();
    const filePath = `products/${productId}/${productId}.zip`;
    const file = bucket.file(filePath);

    const [exists] = await file.exists();
    if (!exists) {
      return res.status(404).json({
        error: "File not yet available in storage. Please check back shortly or contact nwabuezejohnad11@gmail.com.",
      });
    }

    const expiresAt = Date.now() + LINK_EXPIRY_MS;
    const [signedUrl] = await file.getSignedUrl({
      action: "read",
      expires: expiresAt,
      responseDisposition: `attachment; filename="${productId}.zip"`,
    });

    // ── Step 3: Increment download counter in Firestore only after URL generation succeeds ──
    await orderRef.update({
      [`downloadCounts.${productId}`]: txResult.nextCount,
      downloadCount: txResult.nextCount,
      lastDownloadAt: new Date().toISOString(),
      lastDownloadEmail: userEmail || txResult.order.email || "unknown",
    });

    return res.status(200).json({
      url: signedUrl,
      downloadsUsed: txResult.nextCount,
      downloadsRemaining: MAX_DOWNLOADS - txResult.nextCount,
      expiresIn: "48 hours",
    });
  } catch (err) {
    console.error("[JTG Download URL Error]", err);
    return res.status(500).json({
      error: "Server error while generating your link. Please try again or contact nwabuezejohnad11@gmail.com.",
    });
  }
}
