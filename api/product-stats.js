/**
 * JTG Themes — Live Product Ratings & Download Stats
 * Vercel Serverless Function: /api/product-stats
 *
 * Syncs across every platform, dashboard, and user via central Firestore (`productStats` & `users/{uid}`).
 *
 * GET  -> Returns live per-product stats + storewide summary `{ stats, summary }`
 * POST -> Saves a verified buyer rating (1–5 stars), updates per-product stats, storewide summary, and user profile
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
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "OPTIONS") return res.status(200).end();

  if (req.method === "GET") {
    try {
      const db = getAdminDb();
      const snap = await db.collection("productStats").get();
      const stats = {};
      let totalDownloads = 0;
      let totalReviews = 0;
      let totalRatingSum = 0;

      snap.forEach((doc) => {
        if (doc.id === "_summary") return;
        const d = doc.data() || {};
        const downloads = Number(d.downloads || 0);
        const reviewsCount = Number(d.reviewsCount || 0);
        const ratingSum = Number(d.ratingSum || 0);
        const avgRating =
          reviewsCount > 0 ? Number((ratingSum / reviewsCount).toFixed(1)) : 0;

        stats[doc.id] = {
          downloads,
          reviewsCount,
          rating: avgRating,
        };

        totalDownloads += downloads;
        totalReviews += reviewsCount;
        totalRatingSum += ratingSum;
      });

      const overallRating =
        totalReviews > 0 ? Number((totalRatingSum / totalReviews).toFixed(1)) : 0;

      return res.status(200).json({
        stats,
        summary: {
          totalDownloads,
          totalReviews,
          overallRating,
        },
      });
    } catch (err) {
      console.error("[JTG Product Stats GET Error]", err);
      return res.status(500).json({
        stats: {},
        summary: { totalDownloads: 0, totalReviews: 0, overallRating: 0 },
        error: "Could not load product stats.",
      });
    }
  }

  if (req.method === "POST") {
    const { productId, reference, userEmail, rating } = req.body || {};
    const numericRating = Number(rating);

    if (!productId || !reference) {
      return res.status(400).json({ error: "Missing order reference or product ID." });
    }
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ error: "Please select a rating between 1 and 5 stars." });
    }

    try {
      const db = getAdminDb();
      const orderRef = db.collection("orders").doc(reference);
      const statRef = db.collection("productStats").doc(productId);
      const summaryRef = db.collection("productStats").doc("_summary");

      const result = await db.runTransaction(async (tx) => {
        const orderSnap = await tx.get(orderRef);
        if (!orderSnap.exists) {
          const err = new Error("Purchase not found for this rating.");
          err.statusCode = 403;
          throw err;
        }

        const order = orderSnap.data() || {};
        const purchasedIds = Array.isArray(order.productIds)
          ? order.productIds
          : order.productId
          ? [order.productId]
          : [];

        if (!purchasedIds.includes(productId)) {
          const err = new Error("You can only rate designs you purchased.");
          err.statusCode = 403;
          throw err;
        }

        if (
          userEmail &&
          order.email &&
          userEmail.trim().toLowerCase() !== order.email.trim().toLowerCase()
        ) {
          const err = new Error("Account email does not match this purchase.");
          err.statusCode = 403;
          throw err;
        }

        const [statSnap, summarySnap] = await Promise.all([
          tx.get(statRef),
          tx.get(summaryRef),
        ]);

        const statData = statSnap.exists ? statSnap.data() : {};
        const summaryData = summarySnap.exists ? summarySnap.data() : {};
        const existingRating = order.ratings?.[productId];
        const prevRatingValue =
          typeof existingRating?.rating === "number" ? existingRating.rating : null;

        let newSum = Number(statData.ratingSum || 0);
        let newCount = Number(statData.reviewsCount || 0);
        let globalSum = Number(summaryData.ratingSum || 0);
        let globalCount = Number(summaryData.totalReviews || 0);

        if (prevRatingValue !== null) {
          newSum = Math.max(0, newSum - prevRatingValue) + numericRating;
          globalSum = Math.max(0, globalSum - prevRatingValue) + numericRating;
        } else {
          newSum += numericRating;
          newCount += 1;
          globalSum += numericRating;
          globalCount += 1;
        }

        const avgRating =
          newCount > 0 ? Number((newSum / newCount).toFixed(1)) : numericRating;
        const globalAvg =
          globalCount > 0 ? Number((globalSum / globalCount).toFixed(1)) : numericRating;

        tx.set(
          statRef,
          {
            ratingSum: newSum,
            reviewsCount: newCount,
            avgRating,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );

        tx.set(
          summaryRef,
          {
            ratingSum: globalSum,
            totalReviews: globalCount,
            overallRating: globalAvg,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );

        tx.set(
          orderRef,
          {
            ratings: {
              [productId]: {
                rating: numericRating,
                ratedAt: new Date().toISOString(),
              },
            },
          },
          { merge: true }
        );

        if (order.userUid && order.userUid !== "guest" && !String(order.userUid).startsWith("demo-")) {
          const userRef = db.collection("users").doc(order.userUid);
          tx.set(
            userRef,
            {
              themes: {
                ratings: {
                  [productId]: numericRating,
                },
              },
            },
            { merge: true }
          );
        }

        return {
          rating: avgRating,
          reviewsCount: newCount,
          userRating: numericRating,
          downloads: Number(statData.downloads || 0),
        };
      });

      return res.status(200).json({ success: true, ...result });
    } catch (err) {
      console.error("[JTG Product Rating Error]", err);
      const status = err.statusCode || 500;
      return res.status(status).json({
        error: err.statusCode ? err.message : "Could not save rating right now.",
      });
    }
  }

  return res.status(405).json({ error: "Method not allowed." });
}
