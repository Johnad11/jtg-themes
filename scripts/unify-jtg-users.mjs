#!/usr/bin/env node
/**
 * JTG Ecosystem — One-Time Firebase Admin SDK User Unification & Backfill Script
 *
 * Usage:
 *   node scripts/unify-jtg-users.mjs --dry-run   (default: prints conflict report without writing)
 *   node scripts/unify-jtg-users.mjs --apply     (executes deterministic merges & writes to Firestore)
 *
 * Requires FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY
 * (loaded from process.env or local .env file).
 */

import fs from "node:fs";
import path from "node:path";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import {
  normalizeEmail,
  normalizeUsername,
  isValidUsername,
  reconcileEmailUserRecords,
  toMillis,
} from "../shared/jtgProfileEngine.js";
import { copySubcollections } from "../api/_userSyncHelper.js";

function loadDotEnvIfPresent() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function initAdmin() {
  loadDotEnvIfPresent();
  if (!getApps().length) {
    const projectId = process.env.FIREBASE_PROJECT_ID || "jtg-journal";
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

    if (!projectId || !clientEmail || !privateKey) {
      throw new Error(
        "Missing Firebase Admin credentials. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in .env or environment."
      );
    }

    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    });
  }
  return {
    db: getFirestore(),
    auth: getAuth(),
  };
}

async function listAllAuthUsers(auth) {
  const users = [];
  let nextPageToken;
  do {
    const page = await auth.listUsers(1000, nextPageToken);
    users.push(...page.users);
    nextPageToken = page.pageToken;
  } while (nextPageToken);
  return users;
}

function parseFlags(argv) {
  const hasApply = argv.includes("--apply");
  const hasDryRun = argv.includes("--dry-run");
  if (hasApply && hasDryRun) {
    throw new Error("Pass either --dry-run or --apply, not both.");
  }
  return { apply: hasApply };
}

async function main() {
  const { apply } = parseFlags(process.argv.slice(2));
  const modeLabel = apply ? "APPLY (LIVE WRITE)" : "DRY-RUN (READ-ONLY)";
  console.log(`\n=== JTG Unified Account Backfill [${modeLabel}] ===\n`);

  const { db, auth } = initAdmin();

  const [authUsers, usersSnap, usernamesSnap, emailMapSnap] = await Promise.all([
    listAllAuthUsers(auth),
    db.collection("users").get(),
    db.collection("usernames").get(),
    db.collection("email_usernames").get(),
  ]);

  console.log(
    `Loaded: ${authUsers.length} Auth users, ${usersSnap.size} users docs, ${usernamesSnap.size} usernames locks, ${emailMapSnap.size} email_usernames docs.\n`
  );

  const authByEmail = new Map();
  const authByUid = new Map();
  for (const u of authUsers) {
    authByUid.set(u.uid, u);
    const clean = normalizeEmail(u.email);
    if (clean) {
      const existing = authByEmail.get(clean);
      // Prefer verified Auth user if somehow duplicated
      if (!existing || (!existing.emailVerified && u.emailVerified)) {
        authByEmail.set(clean, u);
      }
    }
  }

  const locksByHandle = {};
  const usernameDocsByEmail = new Map();
  const usernameDocsByUid = new Map();
  for (const docSnap of usernamesSnap.docs) {
    const data = docSnap.data() || {};
    locksByHandle[docSnap.id] = data;

    const cleanEmail = normalizeEmail(data.email);
    if (cleanEmail) {
      if (!usernameDocsByEmail.has(cleanEmail)) usernameDocsByEmail.set(cleanEmail, []);
      usernameDocsByEmail.get(cleanEmail).push({ id: docSnap.id, data });
    }
    if (data.uid) {
      if (!usernameDocsByUid.has(data.uid)) usernameDocsByUid.set(data.uid, []);
      usernameDocsByUid.get(data.uid).push({ id: docSnap.id, data });
    }
  }

  const emailMapByEmail = new Map();
  for (const docSnap of emailMapSnap.docs) {
    const clean = normalizeEmail(docSnap.id || docSnap.data()?.email);
    if (clean) {
      emailMapByEmail.set(clean, docSnap.data() || {});
    }
  }

  const usersDocsByEmail = new Map();
  const orphanUsersWithoutEmail = [];
  for (const docSnap of usersSnap.docs) {
    const data = docSnap.data() || {};
    const authMatch = authByUid.get(docSnap.id);
    const clean = normalizeEmail(data.email || authMatch?.email);
    if (clean) {
      if (!usersDocsByEmail.has(clean)) usersDocsByEmail.set(clean, []);
      usersDocsByEmail.get(clean).push({ id: docSnap.id, data });
    } else {
      orphanUsersWithoutEmail.push({ id: docSnap.id, data });
    }
  }

  // Collect all distinct normalized emails across Auth, users, email_usernames, and usernames
  const allEmails = new Set([
    ...authByEmail.keys(),
    ...usersDocsByEmail.keys(),
    ...emailMapByEmail.keys(),
    ...usernameDocsByEmail.keys(),
  ]);

  const initialPlans = [];
  const multiDocEmailsReport = [];

  for (const cleanEmail of Array.from(allEmails).sort()) {
    const authRecord = authByEmail.get(cleanEmail) || null;
    const emailMapDoc = emailMapByEmail.get(cleanEmail) || null;
    const matchedUserDocs = usersDocsByEmail.get(cleanEmail) || [];

    // Canonical UID: Firebase Auth UID -> email_usernames.uid -> earliest users doc id
    const canonicalUid =
      authRecord?.uid ||
      emailMapDoc?.uid ||
      matchedUserDocs[0]?.id ||
      "";

    if (!canonicalUid) continue;

    const canonicalUserEntry = matchedUserDocs.find((d) => d.id === canonicalUid) || null;
    const emailVerified = authRecord
      ? Boolean(authRecord.emailVerified)
      : Boolean(emailMapDoc?.verified);

    // Combine username locks owned by this email or any of its matched uids
    const lockMap = new Map();
    for (const entry of usernameDocsByEmail.get(cleanEmail) || []) {
      lockMap.set(entry.id, entry);
    }
    for (const uEntry of matchedUserDocs) {
      for (const lockEntry of usernameDocsByUid.get(uEntry.id) || []) {
        lockMap.set(lockEntry.id, lockEntry);
      }
    }
    for (const lockEntry of usernameDocsByUid.get(canonicalUid) || []) {
      lockMap.set(lockEntry.id, lockEntry);
    }

    const plan = reconcileEmailUserRecords({
      uid: canonicalUid,
      cleanEmail,
      emailVerified,
      authDisplayName: authRecord?.displayName || "",
      authPhotoURL: authRecord?.photoURL || "",
      canonicalUserDoc: canonicalUserEntry?.data || null,
      matchedUserDocs,
      emailUsernameDoc: emailMapDoc,
      usernameDocs: Array.from(lockMap.values()),
      existingUsernameLocksByHandle: locksByHandle,
      defaultSource: "jtg-themes",
    });

    const authCreatedMs = authRecord?.metadata?.creationTime
      ? toMillis(authRecord.metadata.creationTime)
      : 0;
    const effectiveCreatedMs =
      plan.earliestCreatedAtMs > 0 && authCreatedMs > 0
        ? Math.min(plan.earliestCreatedAtMs, authCreatedMs)
        : plan.earliestCreatedAtMs || authCreatedMs;

    const distinctHandles = new Set(
      [
        ...matchedUserDocs.map((d) => normalizeUsername(d.data?.username || d.data?.ecosystem?.username)),
        emailMapDoc ? normalizeUsername(emailMapDoc.username) : "",
        ...Array.from(lockMap.keys()).map((h) => normalizeUsername(h)),
      ].filter((h) => isValidUsername(h))
    );

    if (matchedUserDocs.length > 1 || distinctHandles.size > 1) {
      multiDocEmailsReport.push({
        email: cleanEmail,
        canonicalUid,
        userDocIds: matchedUserDocs.map((d) => d.id),
        conflictingHandles: Array.from(distinctHandles),
        chosenWinnerHandle: plan.winningHandle || "(none)",
        emailVerified,
      });
    }

    initialPlans.push({
      ...plan,
      emailVerified,
      effectiveCreatedMs,
      matchedUidSet: new Set([canonicalUid, ...matchedUserDocs.map((d) => d.id)]),
      hasCanonicalDoc: Boolean(canonicalUserEntry),
      matchedUserDocs,
    });
  }

  // ── Rule 4: Resolve Cross-Email Duplicate Usernames Globally ─────────────
  // Group non-empty winningHandles across different emails
  const plansByWinningHandle = new Map();
  for (const p of initialPlans) {
    if (!p.winningHandle) continue;
    if (!plansByWinningHandle.has(p.winningHandle)) {
      plansByWinningHandle.set(p.winningHandle, []);
    }
    plansByWinningHandle.get(p.winningHandle).push(p);
  }

  const crossEmailCollisionsReport = [];

  for (const [handle, contenders] of plansByWinningHandle.entries()) {
    if (contenders.length <= 1) continue;

    const existingLock = locksByHandle[handle] || null;
    // Winner priority:
    // 1) Account that already holds `usernames/{handle}` lock
    // 2) Earliest `createdAt`
    const sorted = [...contenders].sort((a, b) => {
      const aHoldsLock =
        existingLock &&
        (a.matchedUidSet.has(existingLock.uid) ||
          normalizeEmail(existingLock.email) === a.email);
      const bHoldsLock =
        existingLock &&
        (b.matchedUidSet.has(existingLock.uid) ||
          normalizeEmail(existingLock.email) === b.email);
      if (aHoldsLock !== bHoldsLock) return aHoldsLock ? -1 : 1;

      const aTime = a.effectiveCreatedMs || Number.MAX_SAFE_INTEGER;
      const bTime = b.effectiveCreatedMs || Number.MAX_SAFE_INTEGER;
      if (aTime !== bTime) return aTime - bTime;
      return a.email.localeCompare(b.email);
    });

    const keeper = sorted[0];
    const losers = sorted.slice(1);

    for (const loser of losers) {
      loser.winningHandle = "";
      loser.needsUsernameReset = true;
      loser.collisionWithOtherEmail = true;
      // If loser had `handle` in their staleUsernameIds check, don't delete keeper's lock!
      loser.staleUsernameIds = loser.staleUsernameIds.filter((id) => id !== handle);
    }

    crossEmailCollisionsReport.push({
      handle,
      keptByEmail: keeper.email,
      keptByUid: keeper.uid,
      resetAccounts: losers.map((l) => ({ email: l.email, uid: l.uid })),
    });
  }

  // Also capture Rule 4 single-email collisions where existing lock belonged to a non-plan orphan uid
  for (const p of initialPlans) {
    if (p.collisionWithOtherEmail && !crossEmailCollisionsReport.some((c) => c.resetAccounts.some((r) => r.email === p.email))) {
      crossEmailCollisionsReport.push({
        handle: "(existing-lock)",
        keptByEmail: "existing lock holder",
        keptByUid: "",
        resetAccounts: [{ email: p.email, uid: p.uid }],
      });
    }
  }

  // ── Print Conflict Report ─────────────────────────────────────────────────
  console.log(`--- 1. Multi-Doc / Multi-Handle Emails (${multiDocEmailsReport.length}) ---`);
  for (const item of multiDocEmailsReport) {
    console.log(
      `  • ${item.email} [uid=${item.canonicalUid}, verified=${item.emailVerified}] docs=[${item.userDocIds.join(", ")}] handles=[${item.conflictingHandles.join(", ")}] -> winner: @${item.chosenWinnerHandle}`
    );
  }

  console.log(`\n--- 2. Cross-Email Duplicate Usernames (${crossEmailCollisionsReport.length}) ---`);
  for (const item of crossEmailCollisionsReport) {
    const resetList = item.resetAccounts.map((r) => `${r.email} (${r.uid})`).join(", ");
    console.log(
      `  • @${item.handle}: kept by ${item.keptByEmail} (${item.keptByUid}); reset -> [${resetList}]`
    );
  }

  console.log(`\n--- 3. Orphan users/* docs without email (${orphanUsersWithoutEmail.length}) ---`);
  for (const orphan of orphanUsersWithoutEmail) {
    console.log(`  • users/${orphan.id} (skipped — no email associated)`);
  }

  const totalStaleLocks = initialPlans.reduce((sum, p) => sum + p.staleUsernameIds.length, 0);
  const totalLegacyDocs = initialPlans.reduce((sum, p) => sum + p.legacyUserIds.length, 0);
  console.log(
    `\nSummary: ${initialPlans.length} total accounts analyzed, ${multiDocEmailsReport.length} multi-doc/handle emails, ${crossEmailCollisionsReport.length} cross-email username collisions, ${totalLegacyDocs} legacy duplicate user docs to merge & retire, ${totalStaleLocks} stale username locks to delete.\n`
  );

  if (!apply) {
    console.log("Dry-run complete. Re-run with --apply to write changes to Firestore.");
    return;
  }

  // ── Apply Changes ─────────────────────────────────────────────────────────
  console.log("Applying unified changes to Firestore...");
  let appliedCount = 0;

  for (const plan of initialPlans) {
    const userRef = db.collection("users").doc(plan.uid);

    // 1) Delete stale username locks owned by this user/email (never deleting another email's lock)
    for (const staleHandle of plan.staleUsernameIds) {
      const lock = locksByHandle[staleHandle];
      const sameOwner =
        !lock ||
        plan.matchedUidSet.has(lock.uid) ||
        normalizeEmail(lock.email) === plan.email;
      if (sameOwner) {
        await db.collection("usernames").doc(staleHandle).delete();
      }
    }

    // 2) Claim winning handle atomically in transaction
    if (plan.winningHandle) {
      const lockRef = db.collection("usernames").doc(plan.winningHandle);
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(lockRef);
        if (snap.exists) {
          const d = snap.data() || {};
          const sameOwner =
            plan.matchedUidSet.has(d.uid) ||
            (plan.emailVerified && normalizeEmail(d.email) === plan.email);
          if (!sameOwner) {
            throw new Error(`@${plan.winningHandle} is already taken by another account.`);
          }
        }
        tx.set(lockRef, {
          username: plan.winningHandle,
          uid: plan.uid,
          email: plan.email,
          source: plan.source || "jtg-themes",
          updatedAt: FieldValue.serverTimestamp(),
        });
      });
    }

    // 3) Write unified canonical users/{uid} doc (preserving all merged data)
    const userPayload = {
      uid: plan.uid,
      email: plan.email,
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
    if (!plan.hasCanonicalDoc) {
      userPayload.createdAt =
        plan.effectiveCreatedMs > 0
          ? Timestamp.fromMillis(plan.effectiveCreatedMs)
          : FieldValue.serverTimestamp();
    }
    await userRef.set(userPayload, { merge: true });

    // 4) Write email_usernames/{cleanEmail} ONLY when verified
    if (plan.emailVerified && plan.email) {
      await db
        .collection("email_usernames")
        .doc(plan.email)
        .set(
          {
            email: plan.email,
            username: plan.winningHandle,
            displayName: plan.profile.displayName,
            photoURL: plan.profile.photoURL,
            tradingStyle: plan.profile.tradingStyle,
            preferredPair: plan.profile.preferredPair,
            bio: plan.profile.bio,
            uid: plan.uid,
            verified: true,
            source: plan.source || "jtg-themes",
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
    }

    // 5) Copy subcollections & reassign orders from legacy duplicate users/{legacyUid} docs, then retire them
    for (const legacyUid of plan.legacyUserIds) {
      const legacyRef = db.collection("users").doc(legacyUid);
      await copySubcollections(legacyRef, userRef);

      const ordersSnap = await db.collection("orders").where("userUid", "==", legacyUid).get();
      if (!ordersSnap.empty) {
        const batch = db.batch();
        ordersSnap.docs.forEach((o) => batch.update(o.ref, { userUid: plan.uid }));
        await batch.commit();
      }

      await db.recursiveDelete(legacyRef);
    }

    appliedCount += 1;
  }

  console.log(`Done! Successfully unified ${appliedCount} account(s).`);
}

main().catch((err) => {
  console.error("\n[Migration Error]", err);
  process.exit(1);
});
