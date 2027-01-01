/**
 * JTG Themes — Unified Username Sync, Cross-App Reconciliation & Account Deletion
 * Vercel Serverless Function: /api/check-username
 */

import {
  getAdminDb,
  getAdminAuth,
  isUsernameTakenByOther,
  reconcileUserOnServer,
  claimUsernameOnServer,
  updateProfileOnServer,
  deleteAccountOnServer,
} from "./_userSyncHelper.js";
import {
  normalizeEmail,
  normalizeUsername,
  isValidUsername,
} from "../shared/jtgProfileEngine.js";

const ALLOWED_ORIGINS = [
  "https://themes.johnadtradersgroup.name.ng",
  "https://www.themes.johnadtradersgroup.name.ng",
  "https://johnadtradersgroup.name.ng",
  "https://www.johnadtradersgroup.name.ng",
  "https://jtgjournal.johnadtradersgroup.name.ng",
  "http://localhost:5173",
  "http://localhost:3000",
];

function setCors(req, res) {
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
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Cache-Control", "no-store, max-age=0");
}

async function verifyBearerUser(req) {
  const authHeader = String(req.headers.authorization || "");
  if (!authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const adminAuth = getAdminAuth();
  const decoded = await adminAuth.verifyIdToken(token);
  // Fetch authoritative Auth user record so emailVerified / displayName / photoURL are always fresh
  try {
    const record = await adminAuth.getUser(decoded.uid);
    return {
      uid: record.uid,
      email: normalizeEmail(record.email),
      rawEmail: record.email || "",
      emailVerified: Boolean(record.emailVerified),
      displayName: record.displayName || "",
      photoURL: record.photoURL || "",
    };
  } catch {
    return {
      uid: decoded.uid,
      email: normalizeEmail(decoded.email),
      rawEmail: decoded.email || "",
      emailVerified: Boolean(decoded.email_verified),
      displayName: decoded.name || "",
      photoURL: decoded.picture || "",
    };
  }
}

export default async function handler(req, res) {
  setCors(req, res);

  if (req.method === "OPTIONS") return res.status(200).end();

  if (req.method === "GET") {
    const checkUserUid = String(req.query?.checkUserUid || "").trim();
    if (checkUserUid) {
      try {
        const db = getAdminDb();
        const bearerUser = await verifyBearerUser(req).catch(() => null);
        if (bearerUser && bearerUser.uid !== checkUserUid) {
          return res.status(403).json({ needsUsername: false, error: "Forbidden." });
        }

        const authRecord =
          bearerUser ||
          (await getAdminAuth()
            .getUser(checkUserUid)
            .then((r) => ({
              uid: r.uid,
              email: normalizeEmail(r.email),
              rawEmail: r.email || "",
              emailVerified: Boolean(r.emailVerified),
              displayName: r.displayName || "",
              photoURL: r.photoURL || "",
            }))
            .catch(() => null));

        if (!authRecord) {
          return res.status(404).json({ needsUsername: true, currentUsername: "" });
        }

        const user = await reconcileUserOnServer(db, authRecord);
        const missing = !user.username || Boolean(user.needsUsernameReset);
        return res.status(200).json({
          needsUsername: missing,
          currentUsername: user.username || "",
          user,
        });
      } catch (err) {
        console.error("[JTG Check User Username Error]", err);
        return res.status(500).json({ needsUsername: false, error: "Check failed." });
      }
    }

    const clean = normalizeUsername(req.query?.username);
    const selfUid = String(req.query?.uid || "").trim() || null;
    const selfEmail = normalizeEmail(req.query?.email) || null;

    if (!isValidUsername(clean)) {
      return res.status(400).json({
        available: false,
        error: "Username must be 3–20 characters (letters, numbers, and underscores only).",
      });
    }

    try {
      const db = getAdminDb();
      let emailVerified = false;
      if (selfUid) {
        const record = await getAdminAuth().getUser(selfUid).catch(() => null);
        emailVerified = Boolean(record?.emailVerified);
      }
      const taken = await isUsernameTakenByOther(db, clean, {
        selfUid,
        selfEmail,
        emailVerified,
      });
      return res.status(200).json({
        available: !taken,
        username: clean,
        error: taken ? `@${clean} is already taken.` : "",
      });
    } catch (err) {
      console.error("[JTG Username Check Error]", err);
      return res.status(500).json({
        available: false,
        error: "Could not verify username availability right now.",
      });
    }
  }

  if (req.method === "POST") {
    let authUser;
    try {
      authUser = await verifyBearerUser(req);
    } catch {
      return res.status(401).json({ error: "Invalid or expired authentication token." });
    }

    if (!authUser) {
      return res.status(401).json({ error: "Authentication required." });
    }

    const body = req.body || {};
    if (body.uid && body.uid !== authUser.uid) {
      return res.status(403).json({ error: "User ID mismatch." });
    }

    const action = body.action || "claim";

    try {
      const db = getAdminDb();

      if (action === "reconcile") {
        const user = await reconcileUserOnServer(db, {
          ...authUser,
          displayName: authUser.displayName || body.displayName || "",
          photoURL: authUser.photoURL || body.photoURL || "",
        });
        return res.status(200).json({ success: true, user });
      }

      if (action === "updateProfile") {
        const user = await updateProfileOnServer(db, authUser, body.updates || {});
        return res.status(200).json({ success: true, user });
      }

      if (action === "deleteAccount") {
        const result = await deleteAccountOnServer(db, authUser);
        return res.status(200).json({ success: true, ...result });
      }

      // Default action: "claim"
      const user = await claimUsernameOnServer(db, authUser, body.username, {
        displayName: body.displayName || "",
        photoURL: body.photoURL || "",
      });
      return res.status(200).json({ success: true, username: user.username, user });
    } catch (err) {
      console.error(`[JTG Profile API Error (${action})]`, err);
      const status = err.statusCode || 500;
      return res.status(status).json({
        error: err.statusCode ? err.message : "Could not complete profile operation right now.",
      });
    }
  }

  return res.status(405).json({ error: "Method not allowed." });
}
