/**
 * JTG Themes — Unified Username Availability & Atomic Claim
 * Vercel Serverless Function: /api/check-username
 *
 * GET  ?username=john_fx  -> Checks `usernames/{username}` and `users` collection.
 * POST { uid, username, email, displayName } -> Atomically reserves `usernames/{username}`
 *      and attaches it to `users/{uid}` in Firestore (preserving existing JTG Journal / Ecosystem data).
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

function sanitizeUsername(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/^@/, "");
}

function isValidUsername(clean) {
  return /^[a-z0-9_]{3,20}$/.test(clean);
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
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  if (req.method === "GET") {
    const checkUserUid = String(req.query?.checkUserUid || "").trim();
    if (checkUserUid) {
      try {
        const db = getAdminDb();
        const [userSnap, claimedSnap] = await Promise.all([
          db.collection("users").doc(checkUserUid).get(),
          db.collection("usernames").where("uid", "==", checkUserUid).limit(1).get(),
        ]);

        const userData = userSnap.exists ? userSnap.data() : null;
        const currentUsername = userData?.username || "";
        const hasJournalData =
          userData?.journal && typeof userData.journal === "object" && Object.keys(userData.journal).length > 0;
        const hasEducationData =
          userData?.education && typeof userData.education === "object" && Object.keys(userData.education).length > 0;
        const hasAdvisoryData =
          userData?.advisory && typeof userData.advisory === "object" && Object.keys(userData.advisory).length > 0;

        const alreadyConfirmed =
          Boolean(userData?.usernameConfirmed) ||
          !claimedSnap.empty ||
          (Boolean(currentUsername) && (hasJournalData || hasEducationData || hasAdvisoryData));

        return res.status(200).json({
          needsUsername: !alreadyConfirmed,
          currentUsername,
        });
      } catch (err) {
        console.error("[JTG Check User Username Error]", err);
        return res.status(500).json({ needsUsername: false, error: "Check failed." });
      }
    }

    const clean = sanitizeUsername(req.query?.username);

    if (!isValidUsername(clean)) {
      return res.status(400).json({
        available: false,
        error: "Username must be 3–20 characters (letters, numbers, and underscores only).",
      });
    }

    try {
      const db = getAdminDb();

      const usernameDoc = await db.collection("usernames").doc(clean).get();
      if (usernameDoc.exists) {
        return res.status(200).json({ available: false, username: clean });
      }

      const usersSnap = await db
        .collection("users")
        .where("username", "==", clean)
        .limit(1)
        .get();

      if (!usersSnap.empty) {
        return res.status(200).json({ available: false, username: clean });
      }

      return res.status(200).json({ available: true, username: clean });
    } catch (err) {
      console.error("[JTG Username Check Error]", err);
      return res.status(500).json({
        available: false,
        error: "Could not verify username availability right now.",
      });
    }
  }

  if (req.method === "POST") {
    const { uid, username, email, displayName } = req.body || {};
    const clean = sanitizeUsername(username);

    if (!uid) {
      return res.status(400).json({ error: "Missing user ID." });
    }
    if (!isValidUsername(clean)) {
      return res.status(400).json({
        error: "Username must be 3–20 characters (letters, numbers, and underscores only).",
      });
    }

    try {
      const db = getAdminDb();
      const usernameRef = db.collection("usernames").doc(clean);
      const userRef = db.collection("users").doc(uid);

      await db.runTransaction(async (tx) => {
        const usernameSnap = await tx.get(usernameRef);
        if (usernameSnap.exists && usernameSnap.data()?.uid !== uid) {
          const conflict = new Error(
            "That username is already taken across the JTG Ecosystem. Please choose another."
          );
          conflict.statusCode = 409;
          throw conflict;
        }

        const existingUsers = await tx.get(
          db.collection("users").where("username", "==", clean).limit(2)
        );
        const takenByOther = existingUsers.docs.some((d) => d.id !== uid);
        if (takenByOther) {
          const conflict = new Error(
            "That username is already taken across the JTG Ecosystem. Please choose another."
          );
          conflict.statusCode = 409;
          throw conflict;
        }

        const userSnap = await tx.get(userRef);

        tx.set(
          usernameRef,
          {
            uid,
            username: clean,
            email: (email || "").trim().toLowerCase(),
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );

        const baseUserUpdate = {
          uid,
          username: clean,
          usernameConfirmed: true,
          displayName: displayName || clean,
          email: (email || "").trim().toLowerCase(),
          themes: {
            lastVisitedAt: FieldValue.serverTimestamp(),
          },
        };

        if (!userSnap.exists) {
          baseUserUpdate.createdAt = FieldValue.serverTimestamp();
          baseUserUpdate.journal = {};
          baseUserUpdate.education = {};
          baseUserUpdate.advisory = {};
          baseUserUpdate.themes.purchasedThemes = [];
        }

        tx.set(userRef, baseUserUpdate, { merge: true });
      });

      return res.status(200).json({ success: true, username: clean });
    } catch (err) {
      console.error("[JTG Username Claim Error]", err);
      const status = err.statusCode || 500;
      return res.status(status).json({
        error: err.statusCode ? err.message : "Could not claim username right now.",
      });
    }
  }

  return res.status(405).json({ error: "Method not allowed." });
}
