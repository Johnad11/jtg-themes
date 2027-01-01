import {
  doc,
  getDoc,
  getDocs,
  collection,
  query,
  where,
  runTransaction,
  serverTimestamp,
  deleteDoc,
} from "firebase/firestore";
import { deleteUser } from "firebase/auth";
import { db } from "../firebase";
import {
  normalizeEmail,
  normalizeUsername,
  isValidUsername,
  reconcileEmailUserRecords,
  PROFILE_FIELDS,
} from "../../shared/jtgProfileEngine";

async function getIdTokenSafe(firebaseUser) {
  if (!firebaseUser || typeof firebaseUser.getIdToken !== "function") return "";
  try {
    return await firebaseUser.getIdToken();
  } catch {
    return "";
  }
}

async function callUsernameApi(payload, firebaseUser) {
  const token = await getIdTokenSafe(firebaseUser);
  const headers = { "Content-Type": "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch("/api/check-username", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  return { res, data };
}

/**
 * Query all relevant Firestore records for a verified user/email on the client.
 */
async function fetchClientRecordsForUser(uid, rawEmail, emailVerified) {
  const cleanEmail = normalizeEmail(rawEmail);
  const emailVariants = Array.from(
    new Set([cleanEmail, String(rawEmail || "").trim()].filter(Boolean))
  );

  const userRef = doc(db, "users", uid);
  const canonicalPromise = getDoc(userRef);
  const emailMapPromise =
    emailVerified && cleanEmail
      ? getDoc(doc(db, "email_usernames", cleanEmail))
      : Promise.resolve(null);

  const usersEmailPromises =
    emailVerified && emailVariants.length > 0
      ? emailVariants.map((variant) =>
          getDocs(query(collection(db, "users"), where("email", "==", variant)))
        )
      : [];

  const usernamesByUidPromise = getDocs(
    query(collection(db, "usernames"), where("uid", "==", uid))
  );

  const usernamesByEmailPromises =
    emailVerified && emailVariants.length > 0
      ? emailVariants.map((variant) =>
          getDocs(query(collection(db, "usernames"), where("email", "==", variant)))
        )
      : [];

  const [canonicalSnap, emailMapSnap, ...rest] = await Promise.all([
    canonicalPromise,
    emailMapPromise,
    ...usersEmailPromises,
    usernamesByUidPromise,
    ...usernamesByEmailPromises,
  ]);

  const usersEmailCount = usersEmailPromises.length;
  const usersEmailSnaps = rest.slice(0, usersEmailCount);
  const usernamesUidSnap = rest[usersEmailCount];
  const usernamesEmailSnaps = rest.slice(usersEmailCount + 1);

  const matchedUserDocsMap = new Map();
  if (canonicalSnap?.exists()) {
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
    canonicalUserDoc: canonicalSnap?.exists() ? canonicalSnap.data() : null,
    matchedUserDocs: Array.from(matchedUserDocsMap.values()),
    emailUsernameDoc: emailMapSnap?.exists() ? emailMapSnap.data() : null,
    usernameDocs: Array.from(usernameDocsMap.values()),
  };
}

/**
 * Check if a username is available across `usernames`, `users`, and `email_usernames`.
 */
export async function checkUsernameAvailabilityRemote(rawUsername, { uid = "", email = "" } = {}) {
  const clean = normalizeUsername(rawUsername);
  if (!isValidUsername(clean)) {
    return {
      available: false,
      username: clean,
      error: "Username must be 3–20 characters (letters, numbers, underscores only).",
    };
  }

  try {
    const params = new URLSearchParams({ username: clean });
    if (uid) params.set("uid", uid);
    if (email) params.set("email", normalizeEmail(email));
    const res = await fetch(`/api/check-username?${params.toString()}`);
    const data = await res.json().catch(() => ({}));
    if (res.ok || res.status === 400) {
      return {
        available: Boolean(data.available),
        username: clean,
        error: data.error || (data.available ? "" : `@${clean} is already taken.`),
      };
    }
  } catch {}

  // Client Firestore fallback (for local Vite dev without serverless API)
  try {
    const cleanEmail = normalizeEmail(email);
    const [lockSnap, usersSnap, ecoUsersSnap, emailMapSnap] = await Promise.all([
      getDoc(doc(db, "usernames", clean)),
      getDocs(query(collection(db, "users"), where("username", "==", clean))),
      getDocs(query(collection(db, "users"), where("ecosystem.username", "==", clean))),
      getDocs(query(collection(db, "email_usernames"), where("username", "==", clean))),
    ]);

    if (lockSnap.exists()) {
      const lockData = lockSnap.data() || {};
      const lockEmail = normalizeEmail(lockData.email);
      const isSelf =
        (uid && lockData.uid === uid) || (cleanEmail && lockEmail === cleanEmail);
      if (!isSelf) {
        return { available: false, username: clean, error: `@${clean} is already taken.` };
      }
    }

    const otherUser = [...usersSnap.docs, ...ecoUsersSnap.docs].some((d) => {
      if (uid && d.id === uid) return false;
      const dEmail = normalizeEmail(d.data()?.email);
      return !(cleanEmail && dEmail === cleanEmail);
    });
    if (otherUser) {
      return { available: false, username: clean, error: `@${clean} is already taken.` };
    }

    const otherEmailMap = emailMapSnap.docs.some((d) => {
      if (cleanEmail && d.id === cleanEmail) return false;
      const dUid = d.data()?.uid;
      return !(uid && dUid === uid);
    });
    if (otherEmailMap) {
      return { available: false, username: clean, error: `@${clean} is already taken.` };
    }

    return { available: true, username: clean };
  } catch {
    return {
      available: false,
      username: clean,
      error: "Could not verify username availability right now.",
    };
  }
}

/**
 * Reconcile user records across `users/{uid}`, `email_usernames/{cleanEmail}`, `users`, and `usernames`.
 * Strictly gated by `emailVerified === true` for cross-record reconciliation & `email_usernames` writes.
 */
export async function reconcileUserProfile(firebaseUser) {
  if (!firebaseUser) return null;
  const uid = firebaseUser.uid;
  const rawEmail = firebaseUser.email || "";
  const cleanEmail = normalizeEmail(rawEmail);
  const emailVerified = Boolean(firebaseUser.emailVerified);

  // Unverified email/password user: never reconcile across records or touch email_usernames/{cleanEmail}
  if (!emailVerified) {
    try {
      const snap = await getDoc(doc(db, "users", uid));
      const data = snap.exists() ? snap.data() : null;
      const cleanHandle = normalizeUsername(data?.username || data?.ecosystem?.username);
      const validHandle = isValidUsername(cleanHandle) ? cleanHandle : "";
      return {
        uid,
        email: cleanEmail,
        emailVerified: false,
        username: validHandle,
        displayName: data?.displayName || firebaseUser.displayName || "",
        photoURL: data?.photoURL || firebaseUser.photoURL || "",
        tradingStyle: data?.tradingStyle || "",
        preferredPair: data?.preferredPair || "",
        bio: data?.bio || "",
        source: data?.source || "jtg-themes",
        ecosystemPrimary: Boolean(data?.ecosystemPrimary),
        needsUsernameReset: Boolean(data?.needsUsernameReset),
        themes: data?.themes || {},
        journal: data?.journal || {},
        education: data?.education || {},
        advisory: data?.advisory || {},
      };
    } catch {
      return {
        uid,
        email: cleanEmail,
        emailVerified: false,
        username: "",
        displayName: firebaseUser.displayName || "",
        photoURL: firebaseUser.photoURL || "",
        tradingStyle: "",
        preferredPair: "",
        bio: "",
        source: "jtg-themes",
        ecosystemPrimary: false,
        needsUsernameReset: false,
        themes: {},
      };
    }
  }

  // Verified user: prefer server Admin SDK reconciliation (handles subcollections & cross-uid queries cleanly)
  try {
    const { res, data } = await callUsernameApi(
      {
        action: "reconcile",
        uid,
        email: cleanEmail,
        rawEmail,
        displayName: firebaseUser.displayName || "",
        photoURL: firebaseUser.photoURL || "",
      },
      firebaseUser
    );
    if (res.ok && data?.user) {
      return {
        ...data.user,
        emailVerified: true,
      };
    }
  } catch {}

  // Client Firestore fallback when /api/* is unavailable locally
  const records = await fetchClientRecordsForUser(uid, rawEmail, true);
  const prePlan = reconcileEmailUserRecords({
    uid,
    cleanEmail,
    emailVerified: true,
    authDisplayName: firebaseUser.displayName || "",
    authPhotoURL: firebaseUser.photoURL || "",
    canonicalUserDoc: records.canonicalUserDoc,
    matchedUserDocs: records.matchedUserDocs,
    emailUsernameDoc: records.emailUsernameDoc,
    usernameDocs: records.usernameDocs,
    defaultSource: "jtg-themes",
  });

  // Verify winningHandle lock inside transaction
  const finalResult = await runTransaction(db, async (tx) => {
    let lockSnap = null;
    if (prePlan.winningHandle) {
      lockSnap = await tx.get(doc(db, "usernames", prePlan.winningHandle));
    }

    const lockMap = {};
    if (prePlan.winningHandle && lockSnap?.exists()) {
      lockMap[prePlan.winningHandle] = lockSnap.data();
    }

    const plan = reconcileEmailUserRecords({
      uid,
      cleanEmail,
      emailVerified: true,
      authDisplayName: firebaseUser.displayName || "",
      authPhotoURL: firebaseUser.photoURL || "",
      canonicalUserDoc: records.canonicalUserDoc,
      matchedUserDocs: records.matchedUserDocs,
      emailUsernameDoc: records.emailUsernameDoc,
      usernameDocs: records.usernameDocs,
      existingUsernameLocksByHandle: lockMap,
      defaultSource: "jtg-themes",
    });

    // Clean up stale usernames owned by this user/email
    for (const staleHandle of plan.staleUsernameIds) {
      tx.delete(doc(db, "usernames", staleHandle));
    }

    if (plan.winningHandle) {
      const handleRef = doc(db, "usernames", plan.winningHandle);
      tx.set(handleRef, {
        username: plan.winningHandle,
        uid,
        email: cleanEmail,
        source: plan.source || "jtg-themes",
        updatedAt: serverTimestamp(),
      });
    }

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
      updatedAt: serverTimestamp(),
      journal: plan.buckets.journal,
      education: plan.buckets.education,
      themes: plan.buckets.themes,
      advisory: plan.buckets.advisory,
    };
    if (!records.canonicalUserDoc?.createdAt) {
      userPayload.createdAt = serverTimestamp();
    }
    tx.set(doc(db, "users", uid), userPayload, { merge: true });

    tx.set(
      doc(db, "email_usernames", cleanEmail),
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
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return plan;
  });

  return {
    uid,
    email: cleanEmail,
    emailVerified: true,
    username: finalResult.winningHandle,
    displayName: finalResult.profile.displayName,
    photoURL: finalResult.profile.photoURL,
    tradingStyle: finalResult.profile.tradingStyle,
    preferredPair: finalResult.profile.preferredPair,
    bio: finalResult.profile.bio,
    source: finalResult.source,
    ecosystemPrimary: finalResult.ecosystemPrimary,
    needsUsernameReset: finalResult.needsUsernameReset,
    themes: finalResult.buckets.themes,
    journal: finalResult.buckets.journal,
    education: finalResult.buckets.education,
    advisory: finalResult.buckets.advisory,
  };
}

/**
 * Atomically claim or change a username inside a Firestore `runTransaction`.
 * Only updates `email_usernames/{cleanEmail}` when `firebaseUser.emailVerified === true`.
 */
export async function claimOrChangeUsername(firebaseUser, rawUsername, profileOverrides = {}) {
  if (!firebaseUser) {
    throw new Error("Please sign in first before setting a username.");
  }

  const clean = normalizeUsername(rawUsername);
  if (!isValidUsername(clean)) {
    throw new Error("Username must be 3–20 characters (letters, numbers, underscores only).");
  }

  const uid = firebaseUser.uid;
  const cleanEmail = normalizeEmail(firebaseUser.email);
  const emailVerified = Boolean(firebaseUser.emailVerified);

  // Prefer server Admin SDK transaction
  try {
    const { res, data } = await callUsernameApi(
      {
        action: "claim",
        uid,
        username: clean,
        email: cleanEmail,
        displayName: profileOverrides.displayName || firebaseUser.displayName || "",
        photoURL: profileOverrides.photoURL || firebaseUser.photoURL || "",
      },
      firebaseUser
    );
    if (res.ok && data?.success) {
      return data.user || { uid, username: clean, email: cleanEmail };
    }
    if (res.status >= 400 && res.status < 500) {
      throw new Error(data.error || `@${clean} is already taken`);
    }
  } catch (err) {
    // Re-throw explicit 4xx validation / conflict errors; only fall back on network/500 local dev errors
    if (err?.message && (err.message.includes("already taken") || err.message.includes("Username must be"))) {
      throw err;
    }
  }

  // Client Firestore transaction fallback
  const oldClaimsSnap = await getDocs(query(collection(db, "usernames"), where("uid", "==", uid)));
  const extraEmailClaimsSnap =
    emailVerified && cleanEmail
      ? await getDocs(query(collection(db, "usernames"), where("email", "==", cleanEmail)))
      : null;

  const oldRefsMap = new Map();
  oldClaimsSnap.docs.forEach((d) => oldRefsMap.set(d.id, d.ref));
  extraEmailClaimsSnap?.docs.forEach((d) => oldRefsMap.set(d.id, d.ref));

  const userRef = doc(db, "users", uid);
  const usernameRef = doc(db, "usernames", clean);
  const emailMapRef = emailVerified && cleanEmail ? doc(db, "email_usernames", cleanEmail) : null;

  return runTransaction(db, async (tx) => {
    const [lockSnap, userSnap, emailMapSnap] = await Promise.all([
      tx.get(usernameRef),
      tx.get(userRef),
      emailMapRef ? tx.get(emailMapRef) : Promise.resolve(null),
    ]);

    if (lockSnap.exists()) {
      const lockData = lockSnap.data() || {};
      const lockEmail = normalizeEmail(lockData.email);
      const allowed =
        lockData.uid === uid || (emailVerified && cleanEmail && lockEmail === cleanEmail);
      if (!allowed) {
        throw new Error(`@${clean} is already taken`);
      }
    }

    // Delete user's previous usernames/{oldHandle} doc(s) inside the same transaction
    for (const [oldHandle, oldRef] of oldRefsMap.entries()) {
      if (oldHandle !== clean) {
        tx.delete(oldRef);
      }
    }

    tx.set(usernameRef, {
      username: clean,
      uid,
      email: cleanEmail,
      source: "jtg-themes",
      updatedAt: serverTimestamp(),
    });

    const existingUser = userSnap.exists() ? userSnap.data() : {};
    const existingEmailMap = emailMapSnap?.exists() ? emailMapSnap.data() : {};

    const mergedProfile = {};
    for (const field of PROFILE_FIELDS) {
      const overrideVal = typeof profileOverrides[field] === "string" ? profileOverrides[field].trim() : "";
      const existingVal = typeof existingUser[field] === "string" ? existingUser[field].trim() : "";
      const emailMapVal = typeof existingEmailMap[field] === "string" ? existingEmailMap[field].trim() : "";
      const authVal =
        field === "displayName"
          ? String(firebaseUser.displayName || "").trim()
          : field === "photoURL"
          ? String(firebaseUser.photoURL || "").trim()
          : "";
      mergedProfile[field] = existingVal || emailMapVal || overrideVal || authVal || "";
    }

    const userPatch = {
      uid,
      email: cleanEmail,
      username: clean,
      usernameConfirmed: true,
      needsUsernameReset: false,
      ...mergedProfile,
      source: existingUser.source || "jtg-themes",
      ecosystemPrimary: Boolean(existingUser.ecosystemPrimary),
      updatedAt: serverTimestamp(),
    };

    if (!userSnap.exists()) {
      userPatch.createdAt = serverTimestamp();
      userPatch.journal = {};
      userPatch.education = {};
      userPatch.themes = { purchasedThemes: [] };
      userPatch.advisory = {};
    }

    tx.set(userRef, userPatch, { merge: true });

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
          source: existingUser.source || "jtg-themes",
          updatedAt: serverTimestamp(),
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
      needsUsernameReset: false,
    };
  });
}

/**
 * Update profile fields (`displayName`, `photoURL`, `tradingStyle`, `preferredPair`, `bio`)
 * across `users/{uid}` and (when verified) `email_usernames/{cleanEmail}`.
 */
export async function updateUnifiedProfile(firebaseUser, updates = {}) {
  if (!firebaseUser) {
    throw new Error("Please sign in to update your profile.");
  }

  const uid = firebaseUser.uid;
  const cleanEmail = normalizeEmail(firebaseUser.email);
  const emailVerified = Boolean(firebaseUser.emailVerified);

  const sanitized = {};
  for (const field of PROFILE_FIELDS) {
    if (typeof updates[field] === "string") {
      sanitized[field] = updates[field].trim();
    }
  }

  try {
    const { res, data } = await callUsernameApi(
      {
        action: "updateProfile",
        uid,
        email: cleanEmail,
        updates: sanitized,
      },
      firebaseUser
    );
    if (res.ok && data?.success) {
      return data.user;
    }
  } catch {}

  const userRef = doc(db, "users", uid);
  const emailMapRef = emailVerified && cleanEmail ? doc(db, "email_usernames", cleanEmail) : null;

  return runTransaction(db, async (tx) => {
    const [userSnap, emailMapSnap] = await Promise.all([
      tx.get(userRef),
      emailMapRef ? tx.get(emailMapRef) : Promise.resolve(null),
    ]);

    const existingUser = userSnap.exists() ? userSnap.data() : {};
    const existingEmailMap = emailMapSnap?.exists() ? emailMapSnap.data() : {};

    const nextProfile = {};
    for (const field of PROFILE_FIELDS) {
      if (field in sanitized) {
        nextProfile[field] = sanitized[field];
      } else {
        nextProfile[field] = existingUser[field] || existingEmailMap[field] || "";
      }
    }

    const currentUsername = normalizeUsername(existingUser.username || existingEmailMap.username);

    tx.set(
      userRef,
      {
        uid,
        email: cleanEmail,
        ...(currentUsername ? { username: currentUsername } : {}),
        ...nextProfile,
        source: existingUser.source || "jtg-themes",
        updatedAt: serverTimestamp(),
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
          source: existingUser.source || "jtg-themes",
          updatedAt: serverTimestamp(),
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
    };
  });
}

/**
 * Permanently delete user account across Firebase Auth, `users/{uid}`,
 * `usernames/{cleanUsername}`, and `email_usernames/{cleanEmail}`.
 */
export async function deleteUnifiedAccount(firebaseUser) {
  if (!firebaseUser) {
    throw new Error("No authenticated user to delete.");
  }

  const uid = firebaseUser.uid;
  const cleanEmail = normalizeEmail(firebaseUser.email);
  const emailVerified = Boolean(firebaseUser.emailVerified);

  let serverDeleted = false;
  try {
    const { res, data } = await callUsernameApi(
      {
        action: "deleteAccount",
        uid,
        email: cleanEmail,
      },
      firebaseUser
    );
    if (res.ok && data?.success) {
      serverDeleted = true;
    } else if (res.status >= 400 && res.status < 500 && data?.error) {
      throw new Error(data.error);
    }
  } catch (err) {
    if (err?.message && !err.message.includes("Failed to fetch")) {
      // If server threw a real auth error (not missing local dev API), check if fallback should run
      console.warn("Server account deletion notice:", err.message);
    }
  }

  if (!serverDeleted) {
    // Client Firestore + Auth deletion fallback
    try {
      const uidClaims = await getDocs(query(collection(db, "usernames"), where("uid", "==", uid)));
      const deletions = uidClaims.docs.map((d) => deleteDoc(d.ref));

      if (emailVerified && cleanEmail) {
        const emailClaims = await getDocs(
          query(collection(db, "usernames"), where("email", "==", cleanEmail))
        );
        emailClaims.docs.forEach((d) => deletions.push(deleteDoc(d.ref)));
        deletions.push(deleteDoc(doc(db, "email_usernames", cleanEmail)));
      }

      deletions.push(deleteDoc(doc(db, "users", uid)));
      await Promise.allSettled(deletions);
    } catch (fsErr) {
      console.warn("Client Firestore cleanup notice during account deletion:", fsErr);
    }

    await deleteUser(firebaseUser);
  }
}
