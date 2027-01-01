/**
 * Server-side Firebase Admin SDK helpers for unified JTG profile sync,
 * atomic username claiming/changing, legacy duplicate doc merging, and account deletion.
 */

import { getAuth } from "firebase-admin/auth";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { getAdminDb } from "./_orderHelper.js";
import {
  normalizeEmail,
  normalizeUsername,
  isValidUsername,
  reconcileEmailUserRecords,
  PROFILE_FIELDS,
} from "../shared/jtgProfileEngine.js";

export { getAdminDb };

export function getAdminAuth() {
  getAdminDb(); // ensures Firebase Admin app is initialized
  return getAuth();
}

/**
 * Check if `clean` is already taken by another user across `usernames`, `users`, and `email_usernames`.
 */
export async function isUsernameTakenByOther(db, clean, { selfUid = null, selfEmail = null, emailVerified = false } = {}) {
  const cleanEmail = normalizeEmail(selfEmail);
  const [lockSnap, usersSnap, ecoUsersSnap, emailMapSnap] = await Promise.all([
    db.collection("usernames").doc(clean).get(),
    db.collection("users").where("username", "==", clean).limit(5).get(),
    db.collection("users").where("ecosystem.username", "==", clean).limit(5).get(),
    db.collection("email_usernames").where("username", "==", clean).limit(5).get(),
  ]);

  if (lockSnap.exists) {
    const lock = lockSnap.data() || {};
    const lockEmail = normalizeEmail(lock.email);
    const sameUser =
      (selfUid && lock.uid === selfUid) ||
      (emailVerified && cleanEmail && lockEmail === cleanEmail);
    if (!sameUser) return true;
  }

  for (const d of [...usersSnap.docs, ...ecoUsersSnap.docs]) {
    if (selfUid && d.id === selfUid) continue;
    const dEmail = normalizeEmail(d.data()?.email);
    if (emailVerified && cleanEmail && dEmail === cleanEmail) continue;
    return true;
  }

  for (const d of emailMapSnap.docs) {
    const dUid = d.data()?.uid;
    if (selfUid && dUid === selfUid) continue;
    if (emailVerified && cleanEmail && d.id === cleanEmail) continue;
    return true;
  }

  return false;
}

/**
 * Recursively copy all subcollections from `sourceRef` to `targetRef`.
 */
export async function copySubcollections(sourceRef, targetRef) {
  const subcols = await sourceRef.listCollections();
  for (const subcol of subcols) {
    const snap = await subcol.get();
    for (const docSnap of snap.docs) {
      const targetDocRef = targetRef.collection(subcol.id).doc(docSnap.id);
      const existing = await targetDocRef.get();
      if (!existing.exists) {
        await targetDocRef.set(docSnap.data());
      } else {
        await targetDocRef.set(docSnap.data(), { merge: true });
      }
      await copySubcollections(docSnap.ref, targetDocRef);
    }
  }
}

/**
 * Query all records matching uid / verified email across `users`, `email_usernames`, and `usernames`.
 */
export async function fetchAllServerRecordsForEmail(db, { uid, rawEmail, emailVerified }) {
  const cleanEmail = normalizeEmail(rawEmail);
  const emailVariants = Array.from(
    new Set([cleanEmail, String(rawEmail || "").trim()].filter(Boolean))
  );

  const canonicalRef = db.collection("users").doc(uid);
  const canonicalPromise = canonicalRef.get();
  const emailMapPromise =
    emailVerified && cleanEmail
      ? db.collection("email_usernames").doc(cleanEmail).get()
      : Promise.resolve(null);

  const usersEmailPromises =
    emailVerified && emailVariants.length > 0
      ? emailVariants.map((variant) =>
          db.collection("users").where("email", "==", variant).get()
        )
      : [];

  const usernamesByUidPromise = db.collection("usernames").where("uid", "==", uid).get();
  const usernamesByEmailPromises =
    emailVerified && emailVariants.length > 0
      ? emailVariants.map((variant) =>
          db.collection("usernames").where("email", "==", variant).get()
        )
      : [];

  const [canonicalSnap, emailMapSnap, ...rest] = await Promise.all([
    canonicalPromise,
    emailMapPromise,
    ...usersEmailPromises,
    usernamesByUidPromise,
    ...usernamesByEmailPromises,
  ]);

  const usersCount = usersEmailPromises.length;
  const usersEmailSnaps = rest.slice(0, usersCount);
  const usernamesUidSnap = rest[usersCount];
  const usernamesEmailSnaps = rest.slice(usersCount + 1);

  const matchedUserDocsMap = new Map();
  if (canonicalSnap.exists) {
    matchedUserDocsMap.set(canonicalSnap.id, {
      id: canonicalSnap.id,
      data: canonicalSnap.data(),
    });
  }
  usersEmailSnaps.forEach((snap) => {
    snap.docs.forEach((d) => {
      matchedUserDocsMap.set(d.id, { id: d.id, data: d.data() });
    });
  });

  const usernameDocsMap = new Map();
  [usernamesUidSnap, ...usernamesEmailSnaps].forEach((snap) => {
    snap?.docs.forEach((d) => {
      usernameDocsMap.set(d.id, { id: d.id, data: d.data() });
    });
  });

  return {
    canonicalUserDoc: canonicalSnap.exists ? canonicalSnap.data() : null,
    matchedUserDocs: Array.from(matchedUserDocsMap.values()),
    emailUsernameDoc: emailMapSnap?.exists ? emailMapSnap.data() : null,
    usernameDocs: Array.from(usernameDocsMap.values()),
  };
}

/**
 * Full cross-app reconciliation for a verified user (or read-only user doc fetch if unverified).
 */
export async function reconcileUserOnServer(db, authUser) {
  const uid = authUser.uid;
  const rawEmail = authUser.rawEmail || authUser.email || "";
  const cleanEmail = normalizeEmail(rawEmail);
  const emailVerified = Boolean(authUser.emailVerified);

  if (!emailVerified) {
    const userSnap = await db.collection("users").doc(uid).get();
    const data = userSnap.exists ? userSnap.data() : null;
    const cleanHandle = normalizeUsername(data?.username || data?.ecosystem?.username);
    const validHandle = isValidUsername(cleanHandle) ? cleanHandle : "";
    return {
      uid,
      email: cleanEmail,
      emailVerified: false,
      username: validHandle,
      displayName: data?.displayName || authUser.displayName || "",
      photoURL: data?.photoURL || authUser.photoURL || "",
      tradingStyle: data?.tradingStyle || "",
      preferredPair: data?.preferredPair || "",
      bio: data?.bio || "",
      source: data?.source || "jtg-themes",
      ecosystemPrimary: Boolean(data?.ecosystemPrimary),
      needsUsernameReset: Boolean(data?.needsUsernameReset),
      journal: data?.journal || {},
      education: data?.education || {},
      themes: data?.themes || {},
      advisory: data?.advisory || {},
    };
  }

  const records = await fetchAllServerRecordsForEmail(db, {
    uid,
    rawEmail,
    emailVerified: true,
  });

  const prePlan = reconcileEmailUserRecords({
    uid,
    cleanEmail,
    emailVerified: true,
    authDisplayName: authUser.displayName || "",
    authPhotoURL: authUser.photoURL || "",
    canonicalUserDoc: records.canonicalUserDoc,
    matchedUserDocs: records.matchedUserDocs,
    emailUsernameDoc: records.emailUsernameDoc,
    usernameDocs: records.usernameDocs,
    defaultSource: "jtg-themes",
  });

  const userRef = db.collection("users").doc(uid);
  const emailMapRef = cleanEmail ? db.collection("email_usernames").doc(cleanEmail) : null;

  const finalPlan = await db.runTransaction(async (tx) => {
    const [txCanonicalSnap, txEmailMapSnap, txLockSnap] = await Promise.all([
      tx.get(userRef),
      emailMapRef ? tx.get(emailMapRef) : Promise.resolve(null),
      prePlan.winningHandle
        ? tx.get(db.collection("usernames").doc(prePlan.winningHandle))
        : Promise.resolve(null),
    ]);

    const lockMap = {};
    if (prePlan.winningHandle && txLockSnap?.exists) {
      lockMap[prePlan.winningHandle] = txLockSnap.data();
    }

    const plan = reconcileEmailUserRecords({
      uid,
      cleanEmail,
      emailVerified: true,
      authDisplayName: authUser.displayName || "",
      authPhotoURL: authUser.photoURL || "",
      canonicalUserDoc: txCanonicalSnap.exists ? txCanonicalSnap.data() : null,
      matchedUserDocs: records.matchedUserDocs,
      emailUsernameDoc: txEmailMapSnap?.exists ? txEmailMapSnap.data() : null,
      usernameDocs: records.usernameDocs,
      existingUsernameLocksByHandle: lockMap,
      defaultSource: "jtg-themes",
    });

    // Delete stale username claims owned by this user/email
    for (const staleId of plan.staleUsernameIds) {
      tx.delete(db.collection("usernames").doc(staleId));
    }

    if (plan.winningHandle) {
      const lockRef = db.collection("usernames").doc(plan.winningHandle);
      tx.set(lockRef, {
        username: plan.winningHandle,
        uid,
        email: cleanEmail,
        source: plan.source || "jtg-themes",
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    const canonicalData = txCanonicalSnap.exists ? txCanonicalSnap.data() : null;
    const userPayload = {
      uid,
      email: cleanEmail,
      username: plan.winningHandle,
      displayName: plan.profile.displayName,
      photoURL: plan.profile.photoURL,
      tradingStyle: plan.profile.tradingStyle,
      preferredPair: plan.profile.preferredPair,
      bio: plan.profile.bio,
      source: plan.source || "jtg-themes",
      ecosystemPrimary: plan.ecosystemPrimary,
      needsUsernameReset: plan.needsUsernameReset,
      usernameConfirmed: Boolean(plan.winningHandle),
      updatedAt: FieldValue.serverTimestamp(),
      journal: plan.buckets.journal,
      education: plan.buckets.education,
      themes: plan.buckets.themes,
      advisory: plan.buckets.advisory,
    };

    if (!canonicalData?.createdAt) {
      userPayload.createdAt =
        plan.earliestCreatedAtMs > 0
          ? Timestamp.fromMillis(plan.earliestCreatedAtMs)
          : FieldValue.serverTimestamp();
    }

    tx.set(userRef, userPayload, { merge: true });

    if (emailMapRef) {
      tx.set(
        emailMapRef,
        {
          email: cleanEmail,
          username: plan.winningHandle,
          displayName: plan.profile.displayName,
          photoURL: plan.profile.photoURL,
          tradingStyle: plan.profile.tradingStyle,
          preferredPair: plan.profile.preferredPair,
          bio: plan.profile.bio,
          uid,
          verified: true,
          source: plan.source || "jtg-themes",
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }

    return plan;
  });

  // Merge subcollections & reassign orders from any legacy duplicate users/{legacyUid} docs before retiring them
  if (finalPlan.legacyUserIds.length > 0) {
    for (const legacyUid of finalPlan.legacyUserIds) {
      try {
        const legacyRef = db.collection("users").doc(legacyUid);
        await copySubcollections(legacyRef, userRef);

        const ordersSnap = await db
          .collection("orders")
          .where("userUid", "==", legacyUid)
          .get();
        if (!ordersSnap.empty) {
          const batch = db.batch();
          ordersSnap.docs.forEach((orderDoc) => {
            batch.update(orderDoc.ref, { userUid: uid });
          });
          await batch.commit();
        }

        await db.recursiveDelete(legacyRef);
      } catch (legacyErr) {
        console.warn(`[JTG Legacy Doc Merge Warning] ${legacyUid} -> ${uid}:`, legacyErr);
      }
    }
  }

  return {
    uid,
    email: cleanEmail,
    emailVerified: true,
    username: finalPlan.winningHandle,
    displayName: finalPlan.profile.displayName,
    photoURL: finalPlan.profile.photoURL,
    tradingStyle: finalPlan.profile.tradingStyle,
    preferredPair: finalPlan.profile.preferredPair,
    bio: finalPlan.profile.bio,
    source: finalPlan.source,
    ecosystemPrimary: finalPlan.ecosystemPrimary,
    needsUsernameReset: finalPlan.needsUsernameReset,
    journal: finalPlan.buckets.journal,
    education: finalPlan.buckets.education,
    themes: finalPlan.buckets.themes,
    advisory: finalPlan.buckets.advisory,
  };
}

/**
 * Atomically claim or change `@username` inside a Firestore `runTransaction`.
 */
export async function claimUsernameOnServer(db, authUser, rawUsername, profileOverrides = {}) {
  const clean = normalizeUsername(rawUsername);
  if (!isValidUsername(clean)) {
    const err = new Error("Username must be 3–20 characters (letters, numbers, and underscores only).");
    err.statusCode = 400;
    throw err;
  }

  const uid = authUser.uid;
  const cleanEmail = normalizeEmail(authUser.email);
  const emailVerified = Boolean(authUser.emailVerified);

  const [oldUidClaims, oldEmailClaims] = await Promise.all([
    db.collection("usernames").where("uid", "==", uid).get(),
    emailVerified && cleanEmail
      ? db.collection("usernames").where("email", "==", cleanEmail).get()
      : Promise.resolve(null),
  ]);

  const oldRefsMap = new Map();
  oldUidClaims.docs.forEach((d) => oldRefsMap.set(d.id, d.ref));
  oldEmailClaims?.docs.forEach((d) => oldRefsMap.set(d.id, d.ref));

  const usernameRef = db.collection("usernames").doc(clean);
  const userRef = db.collection("users").doc(uid);
  const emailMapRef = emailVerified && cleanEmail ? db.collection("email_usernames").doc(cleanEmail) : null;

  return db.runTransaction(async (tx) => {
    const [
      lockSnap,
      existingUsers,
      existingEcoUsers,
      existingEmailMaps,
      userSnap,
      emailMapSnap,
    ] = await Promise.all([
      tx.get(usernameRef),
      tx.get(db.collection("users").where("username", "==", clean).limit(5)),
      tx.get(db.collection("users").where("ecosystem.username", "==", clean).limit(5)),
      tx.get(db.collection("email_usernames").where("username", "==", clean).limit(5)),
      tx.get(userRef),
      emailMapRef ? tx.get(emailMapRef) : Promise.resolve(null),
    ]);

    if (lockSnap.exists) {
      const lockData = lockSnap.data() || {};
      const lockEmail = normalizeEmail(lockData.email);
      const allowed =
        lockData.uid === uid || (emailVerified && cleanEmail && lockEmail === cleanEmail);
      if (!allowed) {
        const conflict = new Error(`@${clean} is already taken`);
        conflict.statusCode = 409;
        throw conflict;
      }
    }

    const takenInUsers = [...existingUsers.docs, ...existingEcoUsers.docs].some((d) => {
      if (d.id === uid) return false;
      const dEmail = normalizeEmail(d.data()?.email);
      return !(emailVerified && cleanEmail && dEmail === cleanEmail);
    });

    const takenInEmailMaps = existingEmailMaps.docs.some((d) => {
      if (emailVerified && cleanEmail && d.id === cleanEmail) return false;
      const dUid = d.data()?.uid;
      return dUid !== uid;
    });

    if (takenInUsers || takenInEmailMaps) {
      const conflict = new Error(`@${clean} is already taken`);
      conflict.statusCode = 409;
      throw conflict;
    }

    // Delete previous usernames/{oldHandle} docs inside the same transaction
    for (const [oldHandle, oldRef] of oldRefsMap.entries()) {
      if (oldHandle !== clean) {
        tx.delete(oldRef);
      }
    }

    // Never blindly overwrite with merge: true — write canonical lock document
    tx.set(usernameRef, {
      username: clean,
      uid,
      email: cleanEmail,
      source: "jtg-themes",
      updatedAt: FieldValue.serverTimestamp(),
    });

    const existingUser = userSnap.exists ? userSnap.data() : {};
    const existingEmailMap = emailMapSnap?.exists ? emailMapSnap.data() : {};

    const mergedProfile = {};
    for (const field of PROFILE_FIELDS) {
      const existingVal = typeof existingUser[field] === "string" ? existingUser[field].trim() : "";
      const emailMapVal = typeof existingEmailMap[field] === "string" ? existingEmailMap[field].trim() : "";
      const overrideVal = typeof profileOverrides[field] === "string" ? profileOverrides[field].trim() : "";
      const authVal =
        field === "displayName"
          ? String(authUser.displayName || "").trim()
          : field === "photoURL"
          ? String(authUser.photoURL || "").trim()
          : "";
      mergedProfile[field] = existingVal || emailMapVal || overrideVal || authVal || "";
    }

    const userSource = existingUser.source || "jtg-themes";
    const userPayload = {
      uid,
      email: cleanEmail,
      username: clean,
      usernameConfirmed: true,
      needsUsernameReset: false,
      ...mergedProfile,
      source: userSource,
      ecosystemPrimary: Boolean(existingUser.ecosystemPrimary),
      updatedAt: FieldValue.serverTimestamp(),
      "themes.lastVisitedAt": FieldValue.serverTimestamp(),
      "themes.username": FieldValue.delete(),
    };

    if (existingUser?.ecosystem && typeof existingUser.ecosystem === "object") {
      userPayload["ecosystem.username"] = clean;
    }

    if (!userSnap.exists) {
      tx.set(userRef, {
        uid,
        email: cleanEmail,
        username: clean,
        usernameConfirmed: true,
        needsUsernameReset: false,
        ...mergedProfile,
        source: "jtg-themes",
        ecosystemPrimary: false,
        createdOn: "jtg-themes",
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
        journal: {},
        education: {},
        advisory: {},
        themes: {
          purchasedThemes: [],
          lastVisitedAt: FieldValue.serverTimestamp(),
        },
      });
    } else {
      tx.update(userRef, userPayload);
    }

    // Email verification gate: only write email_usernames/{cleanEmail} when emailVerified === true
    if (emailVerified && emailMapRef) {
      tx.set(
        emailMapRef,
        {
          email: cleanEmail,
          username: clean,
          ...mergedProfile,
          uid,
          verified: true,
          source: userSource,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }

    return {
      uid,
      email: cleanEmail,
      emailVerified,
      username: clean,
      ...mergedProfile,
      source: userSource,
      ecosystemPrimary: Boolean(existingUser.ecosystemPrimary),
      needsUsernameReset: false,
      journal: existingUser.journal || {},
      education: existingUser.education || {},
      themes: existingUser.themes || { purchasedThemes: [] },
      advisory: existingUser.advisory || {},
    };
  });
}

/**
 * Update profile fields (`displayName`, `photoURL`, `tradingStyle`, `preferredPair`, `bio`)
 * across `users/{uid}` and (if verified) `email_usernames/{cleanEmail}`.
 */
export async function updateProfileOnServer(db, authUser, updates = {}) {
  const uid = authUser.uid;
  const cleanEmail = normalizeEmail(authUser.email);
  const emailVerified = Boolean(authUser.emailVerified);

  const sanitized = {};
  for (const field of PROFILE_FIELDS) {
    if (typeof updates[field] === "string") {
      sanitized[field] = updates[field].trim();
    }
  }

  const userRef = db.collection("users").doc(uid);
  const emailMapRef = emailVerified && cleanEmail ? db.collection("email_usernames").doc(cleanEmail) : null;

  return db.runTransaction(async (tx) => {
    const [userSnap, emailMapSnap] = await Promise.all([
      tx.get(userRef),
      emailMapRef ? tx.get(emailMapRef) : Promise.resolve(null),
    ]);

    const existingUser = userSnap.exists ? userSnap.data() : {};
    const existingEmailMap = emailMapSnap?.exists ? emailMapSnap.data() : {};

    const nextProfile = {};
    for (const field of PROFILE_FIELDS) {
      if (field in sanitized) {
        nextProfile[field] = sanitized[field];
      } else {
        nextProfile[field] = existingUser[field] || existingEmailMap[field] || "";
      }
    }

    const currentUsername = normalizeUsername(existingUser.username || existingEmailMap.username);
    const userSource = existingUser.source || "jtg-themes";

    tx.set(
      userRef,
      {
        uid,
        email: cleanEmail,
        ...(currentUsername ? { username: currentUsername } : {}),
        ...nextProfile,
        source: userSource,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    if (emailVerified && emailMapRef) {
      tx.set(
        emailMapRef,
        {
          email: cleanEmail,
          ...(currentUsername ? { username: currentUsername } : {}),
          ...nextProfile,
          uid,
          verified: true,
          source: userSource,
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
    }

    return {
      uid,
      email: cleanEmail,
      emailVerified,
      username: currentUsername,
      ...nextProfile,
      source: userSource,
      ecosystemPrimary: Boolean(existingUser.ecosystemPrimary),
      needsUsernameReset: Boolean(existingUser.needsUsernameReset),
      journal: existingUser.journal || {},
      education: existingUser.education || {},
      themes: existingUser.themes || { purchasedThemes: [] },
      advisory: existingUser.advisory || {},
    };
  });
}

/**
 * Permanently delete Firebase Auth user, `users/{uid}`, `usernames/*`, and `email_usernames/{cleanEmail}`.
 */
export async function deleteAccountOnServer(db, authUser) {
  const uid = authUser.uid;
  const cleanEmail = normalizeEmail(authUser.email);
  const emailVerified = Boolean(authUser.emailVerified);

  const [uidClaims, emailClaims] = await Promise.all([
    db.collection("usernames").where("uid", "==", uid).get(),
    emailVerified && cleanEmail
      ? db.collection("usernames").where("email", "==", cleanEmail).get()
      : Promise.resolve(null),
  ]);

  const batch = db.batch();
  const seenRefs = new Set();
  const queueDelete = (ref) => {
    if (!ref || seenRefs.has(ref.path)) return;
    seenRefs.add(ref.path);
    batch.delete(ref);
  };

  uidClaims.docs.forEach((d) => queueDelete(d.ref));
  emailClaims?.docs.forEach((d) => queueDelete(d.ref));

  if (cleanEmail) {
    const emailMapRef = db.collection("email_usernames").doc(cleanEmail);
    const emailMapSnap = await emailMapRef.get();
    if (
      emailMapSnap.exists &&
      (emailMapSnap.data()?.uid === uid || emailVerified)
    ) {
      queueDelete(emailMapRef);
    }
  }

  await batch.commit();

  // Recursively delete users/{uid} and any subcollections
  await db.recursiveDelete(db.collection("users").doc(uid));

  // Delete Firebase Auth account
  try {
    await getAdminAuth().deleteUser(uid);
  } catch (err) {
    if (err?.code !== "auth/user-not-found") {
      throw err;
    }
  }

  return { deleted: true, uid };
}
