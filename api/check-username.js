/**
 * JTG Themes — Unified Username Sync & Uniqueness Across JTG Subsidiaries
 * Vercel Serverless Function: /api/check-username
 *
 * Rules:
 * - One unique username per user across JTG Ecosystem, JTG Journal, and JTG Themes.
 * - JTG Ecosystem username (`ecosystem.username` or top-level `username` on `users/{uid}`) is dominant.
 * - If conflicting/duplicate usernames exist for the same `uid`, the JTG Ecosystem username is kept
 *   and all other stale `usernames/*` or `themes.username` entries are deleted.
 * - Changing username here syncs `users/{uid}.username` (and `ecosystem.username` if present) and
 *   deletes old `usernames/*` reservations atomically.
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

/**
 * Check if `clean` is already owned by a DIFFERENT uid in `usernames`, `users.username`, or `users.ecosystem.username`.
 */
async function isUsernameTakenByOther(db, clean, selfUid = null) {
  const [usernameDoc, usersSnap, ecoUsersSnap] = await Promise.all([
    db.collection("usernames").doc(clean).get(),
    db.collection("users").where("username", "==", clean).limit(2).get(),
    db.collection("users").where("ecosystem.username", "==", clean).limit(2).get(),
  ]);

  if (usernameDoc.exists && usernameDoc.data()?.uid !== selfUid) {
    return true;
  }
  if (usersSnap.docs.some((d) => d.id !== selfUid)) {
    return true;
  }
  if (ecoUsersSnap.docs.some((d) => d.id !== selfUid)) {
    return true;
  }
  return false;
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
  res.setHeader("Cache-Control", "no-store, max-age=0");

  if (req.method === "OPTIONS") return res.status(200).end();

  if (req.method === "GET") {
    const checkUserUid = String(req.query?.checkUserUid || "").trim();
    if (checkUserUid) {
      try {
        const db = getAdminDb();
        const userRef = db.collection("users").doc(checkUserUid);
        const [userSnap, claimedSnap] = await Promise.all([
          userRef.get(),
          db.collection("usernames").where("uid", "==", checkUserUid).get(),
        ]);

        const userData = userSnap.exists ? userSnap.data() : null;
        const ecoUsername = sanitizeUsername(userData?.ecosystem?.username);
        const topUsername = sanitizeUsername(userData?.username);
        const themesUsername = sanitizeUsername(userData?.themes?.username);

        // Dominant username priority: JTG Ecosystem -> top-level JTG Master username
        const dominantRaw = ecoUsername || topUsername;
        const dominantClean = isValidUsername(dominantRaw) ? dominantRaw : "";

        const hasEcosystemData =
          Boolean(ecoUsername) ||
          (userData?.ecosystem && typeof userData.ecosystem === "object" && Object.keys(userData.ecosystem).length > 0);
        const hasJournalData =
          userData?.journal && typeof userData.journal === "object" && Object.keys(userData.journal).length > 0;
        const hasEducationData =
          userData?.education && typeof userData.education === "object" && Object.keys(userData.education).length > 0;
        const hasAdvisoryData =
          userData?.advisory && typeof userData.advisory === "object" && Object.keys(userData.advisory).length > 0;

        const alreadyConfirmed =
          Boolean(userData?.usernameConfirmed) ||
          Boolean(ecoUsername) ||
          !claimedSnap.empty ||
          (Boolean(dominantClean) && (hasEcosystemData || hasJournalData || hasEducationData || hasAdvisoryData));

        // Reconcile if dominant JTG Ecosystem username differs from themes/top-level or stale `usernames/*` docs exist
        if (dominantClean && alreadyConfirmed) {
          const staleDocs = claimedSnap.docs.filter((d) => d.id !== dominantClean);
          const needsTopSync = topUsername !== dominantClean;
          const hasSeparateThemesUsername = Boolean(themesUsername);
          const needsConfirmFlag = !userData?.usernameConfirmed;
          const hasDominantDoc = claimedSnap.docs.some((d) => d.id === dominantClean);

          if (staleDocs.length > 0 || needsTopSync || hasSeparateThemesUsername || needsConfirmFlag || !hasDominantDoc) {
            const batch = db.batch();

            // Delete any duplicate/old username reservations for this uid
            staleDocs.forEach((d) => batch.delete(d.ref));

            // Ensure dominant username doc exists (only if not held by a different uid)
            if (!hasDominantDoc) {
              const domRef = db.collection("usernames").doc(dominantClean);
              const domSnap = await domRef.get();
              if (!domSnap.exists || domSnap.data()?.uid === checkUserUid) {
                batch.set(
                  domRef,
                  {
                    uid: checkUserUid,
                    username: dominantClean,
                    email: (userData?.email || "").toLowerCase(),
                    updatedAt: FieldValue.serverTimestamp(),
                  },
                  { merge: true }
                );
              }
            }

            // Overwrite top-level username with dominant JTG Ecosystem username & delete any separate themes.username
            const userPatch = {
              username: dominantClean,
              usernameConfirmed: true,
            };
            if (hasSeparateThemesUsername) {
              userPatch["themes.username"] = FieldValue.delete();
            }
            batch.update(userRef, userPatch);

            await batch.commit();
          }
        }

        return res.status(200).json({
          needsUsername: !alreadyConfirmed,
          currentUsername: dominantClean || topUsername || "",
        });
      } catch (err) {
        console.error("[JTG Check User Username Error]", err);
        return res.status(500).json({ needsUsername: false, error: "Check failed." });
      }
    }

    const clean = sanitizeUsername(req.query?.username);
    const selfUid = String(req.query?.uid || "").trim() || null;

    if (!isValidUsername(clean)) {
      return res.status(400).json({
        available: false,
        error: "Username must be 3–20 characters (letters, numbers, and underscores only).",
      });
    }

    try {
      const db = getAdminDb();
      const taken = await isUsernameTakenByOther(db, clean, selfUid);
      return res.status(200).json({ available: !taken, username: clean });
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

      // Find all old username reservations owned by this uid so we can delete them atomically
      const oldClaimedSnap = await db.collection("usernames").where("uid", "==", uid).get();

      await db.runTransaction(async (tx) => {
        const [usernameSnap, existingUsers, existingEcoUsers, userSnap] = await Promise.all([
          tx.get(usernameRef),
          tx.get(db.collection("users").where("username", "==", clean).limit(2)),
          tx.get(db.collection("users").where("ecosystem.username", "==", clean).limit(2)),
          tx.get(userRef),
        ]);

        if (usernameSnap.exists && usernameSnap.data()?.uid !== uid) {
          const conflict = new Error(
            "That username is already taken across the JTG Ecosystem. Please choose another."
          );
          conflict.statusCode = 409;
          throw conflict;
        }

        const takenByOther =
          existingUsers.docs.some((d) => d.id !== uid) ||
          existingEcoUsers.docs.some((d) => d.id !== uid);

        if (takenByOther) {
          const conflict = new Error(
            "That username is already taken across the JTG Ecosystem. Please choose another."
          );
          conflict.statusCode = 409;
          throw conflict;
        }

        // Delete any old `usernames/*` reservations belonging to this uid
        oldClaimedSnap.docs.forEach((docSnap) => {
          if (docSnap.id !== clean) {
            tx.delete(docSnap.ref);
          }
        });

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

        const existingData = userSnap.exists ? userSnap.data() : null;
        const cleanEmail = (email || existingData?.email || "").trim().toLowerCase();

        const userPatch = {
          uid,
          username: clean,
          usernameConfirmed: true,
          email: cleanEmail,
          displayName: displayName || existingData?.displayName || clean,
          "themes.lastVisitedAt": FieldValue.serverTimestamp(),
          "themes.username": FieldValue.delete(),
        };

        // Sync directly into JTG Ecosystem sub-object if it exists (or initialize for new themes signups)
        if (existingData?.ecosystem && typeof existingData.ecosystem === "object") {
          userPatch["ecosystem.username"] = clean;
        }

        if (!userSnap.exists) {
          tx.set(userRef, {
            uid,
            username: clean,
            usernameConfirmed: true,
            createdOn: "jtg-themes",
            displayName: displayName || clean,
            email: cleanEmail,
            createdAt: FieldValue.serverTimestamp(),
            ecosystem: { username: clean },
            journal: {},
            education: {},
            advisory: {},
            themes: {
              purchasedThemes: [],
              lastVisitedAt: FieldValue.serverTimestamp(),
            },
          });
        } else {
          tx.update(userRef, userPatch);
        }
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
