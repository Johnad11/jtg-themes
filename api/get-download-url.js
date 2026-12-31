/**
 * JTG Themes — Secure Download URL Generator (GitHub Private Releases)
 * Vercel Serverless Function: /api/get-download-url
 *
 * 1. Validates purchase in Firestore (order ref, productId, buyer email, 5-download cap).
 * 2. Fetches the matching release asset (<productId>.zip) from a PRIVATE GitHub repo.
 * 3. Returns GitHub's short-lived signed CDN redirect URL directly to the buyer's browser
 *    (your GitHub token is never exposed to the client, and Vercel never proxies the ZIP).
 *
 * Required Environment Variables (set in Vercel dashboard):
 *   FIREBASE_PROJECT_ID    — your Firebase project ID (e.g. jtg-journal)
 *   FIREBASE_CLIENT_EMAIL  — Firebase service account client email
 *   FIREBASE_PRIVATE_KEY   — Firebase service account private key (with \n newlines)
 *   GITHUB_ASSETS_REPO     — private repo in "owner/repo" format (e.g. johnad/jtg-themes-assets)
 *   GITHUB_ASSETS_TOKEN    — fine-grained PAT with Contents: Read-only on that repo
 *
 * Optional Environment Variable:
 *   GITHUB_ASSETS_TAG      — release tag to read from (defaults to "latest" release)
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

const MAX_DOWNLOADS = 5;

// Map product IDs to exact filenames in your private GitHub release (supports any extension)
const ASSET_FILENAMES = {
  "jtg-starter-pack-v1": "JTG.STARTER.PACK.01.zip",
  "jtg-starter-pack-v2": "JTG.STARTER.PACK.02.zip",
  "jtg-trader-dna": "JTG.TRADER.DNA.zip",
  "jtg-t01-pc-lonely-candles": "T01.PC.png",
  "jtg-t02-pc-scaling": "T02.PC.png",
  "jtg-t03-i-lonely-candles": "T03.I.png",
  "jtg-t04-a-space-traders": "T04.A.png",
  "jtg-t05-a-lonely-candles": "T05.A.png",
  "jtg-t06-a-scaling": "T06.A.png",
  "jtg-do-not-disturb-android": "Do_Not_Disturb_Android.png",
  "jtg-one-more-rep-android": "One_More_Rep_Android.png",
  "jtg-quiet-work-android": "Quiet_Work_Android.png",
  "jtg-show-up-android": "Show_Up_Android.png",
  "jtg-slow-is-smooth-android": "Slow_Is_Smooth_Android.png",
  "jtg-do-not-disturb-iphone": "Do_Not_Disturb_iPhone.png",
  "jtg-quiet-work-iphone": "Quiet_Work_iPhone.png",
  "jtg-one-more-rep-iphone": "One_More_Rep_iPhone.png",
  "jtg-show-up-iphone": "Show_Up_iPhone.png",
  "jtg-slow-is-smooth-iphone": "Slow_Is_Smooth_iPhone.png",
  "jtg-365-chances-ipad": "365_Chances_iPad.png",
  "jtg-true-north-ipad": "True_North_iPad.png",
  "jtg-blank-canvas-desktop": "Blank_Canvas_Desktop.png",
  "jtg-deep-work-desktop": "Deep_Work_Desktop.png",
  "jtg-mile-20-desktop": "Mile_20_Desktop.png",
  "jtg-compound-android": "Compound_Android.png",
  "jtg-dips-are-discounts-android": "Dips_Are_Discounts_Android.png",
  "jtg-diversify-android": "Diversify_Android.png",
  "jtg-market-pulse-android": "Market_Pulse_Android.png",
  "jtg-risk-first-android": "Risk_First_Android.png",
  "jtg-compound-iphone": "Compound_iPhone.png",
  "jtg-dips-are-discounts-iphone": "Dips_Are_Discounts_iPhone.png",
  "jtg-diversify-iphone": "Diversify_iPhone.png",
  "jtg-market-pulse-iphone": "Market_Pulse_iPhone.png",
  "jtg-risk-first-iphone": "Risk_First_iPhone.png",
  "jtg-the-ledger-ipad": "The_Ledger_iPad.png",
  "jtg-two-moons-ipad": "Two_Moons_iPad.png",
  "jtg-doubling-desktop": "Doubling_Desktop.png",
  "jtg-market-hours-desktop": "Market_Hours_Desktop.png",
  "jtg-order-book-desktop": "Order_Book_Desktop.png",
};

const ALLOWED_ORIGINS = [
  "https://themes.johnadtradersgroup.name.ng",
  "https://www.themes.johnadtradersgroup.name.ng",
  "http://localhost:5173",
  "http://localhost:3000",
];

/**
 * Resolve a private GitHub release asset to a short-lived signed download URL.
 */
async function getGitHubSignedAssetUrl(productId) {
  const rawRepo = process.env.GITHUB_ASSETS_REPO?.trim() || "";
  const repo = rawRepo
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/\/+$/, "");
  const token = process.env.GITHUB_ASSETS_TOKEN?.trim();
  const tag = process.env.GITHUB_ASSETS_TAG?.trim();

  if (!repo || !token) {
    const err = new Error("GitHub assets storage is not configured yet.");
    err.statusCode = 500;
    throw err;
  }

  const ghHeaders = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "jtg-themes-store",
  };

  // Use specified tag or fall back to latest release
  const releaseEndpoint = tag
    ? `https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`
    : `https://api.github.com/repos/${repo}/releases/latest`;

  const releaseRes = await fetch(releaseEndpoint, { headers: ghHeaders });
  if (!releaseRes.ok) {
    const ghDetail = await releaseRes.json().catch(() => ({}));
    console.error("[GitHub Release Error]", releaseRes.status, repo, tag || "latest", ghDetail.message);
    const reason = ghDetail.message ? ` (${releaseRes.status}: ${ghDetail.message})` : ` (${releaseRes.status})`;
    const err = new Error(
      releaseRes.status === 404
        ? `Assets release not found in GitHub repository${reason}.`
        : `Could not access private assets repository${reason}.`
    );
    err.statusCode = releaseRes.status === 404 ? 404 : 502;
    throw err;
  }

  const release = await releaseRes.json();
  const assets = release.assets || [];
  const mappedFilename = ASSET_FILENAMES[productId];
  const lowerId = productId.toLowerCase();

  // Match exact mapped filename first; otherwise fall back to <productId>.zip or <productId>.<any-ext>
  const asset = mappedFilename
    ? assets.find((a) => a.name?.toLowerCase() === mappedFilename.toLowerCase())
    : assets.find((a) => a.name?.toLowerCase() === `${lowerId}.zip`) ||
      assets.find((a) => {
        const name = (a.name || "").toLowerCase();
        const dotIdx = name.lastIndexOf(".");
        return dotIdx > 0 ? name.slice(0, dotIdx) === lowerId : name === lowerId;
      });

  if (!asset) {
    const err = new Error(
      "File not yet available in storage. Please check back shortly or contact nwabuezejohnad11@gmail.com."
    );
    err.statusCode = 404;
    throw err;
  }

  // Request the binary asset with redirect: "manual" to capture GitHub's signed CDN Location URL
  const assetRes = await fetch(asset.url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/octet-stream",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "jtg-themes-store",
    },
    redirect: "manual",
  });

  const signedUrl = assetRes.headers.get("location");
  if (!signedUrl || (assetRes.status !== 301 && assetRes.status !== 302 && assetRes.status !== 307)) {
    const err = new Error("Failed to generate temporary download link from GitHub.");
    err.statusCode = 502;
    throw err;
  }

  return signedUrl;
}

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
    const db = getAdminDb();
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

    // ── Step 2: Get short-lived signed download URL from private GitHub release ──
    const signedUrl = await getGitHubSignedAssetUrl(productId);

    // ── Step 3: Increment download counters in Firestore (order, product, store summary, user profile) ──
    const statUpdates = [
      orderRef.update({
        [`downloadCounts.${productId}`]: txResult.nextCount,
        downloadCount: txResult.nextCount,
        lastDownloadAt: new Date().toISOString(),
        lastDownloadEmail: userEmail || txResult.order.email || "unknown",
      }),
      db.collection("productStats").doc(productId).set(
        {
          downloads: FieldValue.increment(1),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      ),
      db.collection("productStats").doc("_summary").set(
        {
          totalDownloads: FieldValue.increment(1),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      ),
    ];

    const uid = txResult.order.userUid;
    if (uid && uid !== "guest" && !String(uid).startsWith("demo-")) {
      statUpdates.push(
        db.collection("users").doc(uid).set(
          {
            themes: {
              totalDownloads: FieldValue.increment(1),
            },
          },
          { merge: true }
        )
      );
    }

    await Promise.all(statUpdates);

    return res.status(200).json({
      url: signedUrl,
      downloadsUsed: txResult.nextCount,
      downloadsRemaining: MAX_DOWNLOADS - txResult.nextCount,
      expiresIn: "5 minutes",
    });
  } catch (err) {
    console.error("[JTG Download URL Error]", err);
    const status = err.statusCode || 500;
    return res.status(status).json({
      error:
        err.statusCode
          ? err.message
          : "Server error while generating your link. Please try again or contact nwabuezejohnad11@gmail.com.",
    });
  }
}
