/**
 * Shared JTG Ecosystem Profile Normalization & Deterministic Conflict-Resolution Engine
 * Zero external SDK dependencies — shared by Browser Client, Vercel API, and Admin Migration Script.
 */

export const PROFILE_FIELDS = [
  "displayName",
  "photoURL",
  "tradingStyle",
  "preferredPair",
  "bio",
];

export const BUCKET_KEYS = ["journal", "themes", "education", "advisory"];

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function normalizeUsername(username) {
  return String(username || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "");
}

export function isValidUsername(clean) {
  return /^[a-z0-9_]{3,20}$/.test(String(clean || ""));
}

export function toMillis(val) {
  if (val == null) return 0;
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  if (typeof val === "string") {
    const parsed = Date.parse(val);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof val === "object") {
    if (typeof val.toMillis === "function") {
      try {
        const ms = val.toMillis();
        return Number.isFinite(ms) ? ms : 0;
      } catch {
        return 0;
      }
    }
    const secs = typeof val.seconds === "number" ? val.seconds : val._seconds;
    if (typeof secs === "number" && Number.isFinite(secs)) {
      const nanos =
        typeof val.nanoseconds === "number"
          ? val.nanoseconds
          : typeof val._nanoseconds === "number"
          ? val._nanoseconds
          : 0;
      return secs * 1000 + Math.floor(nanos / 1e6);
    }
  }
  return 0;
}

export function getDocTime(docData) {
  if (!docData || typeof docData !== "object") return 0;
  return toMillis(docData.updatedAt) || toMillis(docData.createdAt) || 0;
}

export function getDocCreatedTime(docData) {
  if (!docData || typeof docData !== "object") return 0;
  return toMillis(docData.createdAt) || toMillis(docData.updatedAt) || 0;
}

export function isEcosystemRecord(docData) {
  if (!docData || typeof docData !== "object") return false;
  return docData.ecosystemPrimary === true || docData.source === "jtg-ecosystem";
}

export function extractValidHandle(docData) {
  if (!docData || typeof docData !== "object") return "";
  const candidates = [docData.username, docData.ecosystem?.username];
  for (const raw of candidates) {
    const clean = normalizeUsername(raw);
    if (isValidUsername(clean)) return clean;
  }
  return "";
}

function isPlainObject(val) {
  if (!val || typeof val !== "object" || Array.isArray(val)) return false;
  const proto = Object.getPrototypeOf(val);
  return proto === Object.prototype || proto === null;
}

function getArrayItemKey(item, parentKey) {
  if (item == null) return null;
  if (typeof item !== "object") return `prim::${typeof item}::${String(item)}`;
  if (parentKey === "purchasedThemes") {
    const pid = item.product?.id || item.id || "";
    const ref = item.reference && item.reference !== "#" ? item.reference : "";
    if (pid) return ref ? `${pid}::${ref}` : pid;
  }
  if (item.id && item.reference) return `${item.id}::${item.reference}`;
  if (item.id) return `id::${item.id}`;
  if (item.uid) return `uid::${item.uid}`;
  if (item.reference) return `ref::${item.reference}`;
  try {
    return `json::${JSON.stringify(item)}`;
  } catch {
    return null;
  }
}

function mergeArrays(olderArr, newerArr, parentKey) {
  const result = [];
  const keyToIndex = new Map();

  const pushOrMerge = (item) => {
    if (item === undefined || item === null) return;
    const key = getArrayItemKey(item, parentKey);
    if (!key) {
      result.push(item);
      return;
    }
    if (keyToIndex.has(key)) {
      const idx = keyToIndex.get(key);
      if (isPlainObject(result[idx]) && isPlainObject(item)) {
        result[idx] = deepMergeValues(result[idx], item, parentKey);
      } else {
        result[idx] = item;
      }
    } else {
      keyToIndex.set(key, result.length);
      result.push(item);
    }
  };

  olderArr.forEach(pushOrMerge);
  newerArr.forEach(pushOrMerge);
  return result;
}

/**
 * Deep/bucket-merge two values from oldest -> newest without losing data or
 * overwriting non-empty values with empty strings/nulls/empty objects.
 */
export function deepMergeValues(olderVal, newerVal, keyName = "") {
  if (newerVal === undefined || newerVal === null) return olderVal;
  if (olderVal === undefined || olderVal === null) return newerVal;

  if (typeof newerVal === "string") {
    return newerVal.trim() !== "" ? newerVal : olderVal;
  }

  if (typeof newerVal === "number" && typeof olderVal === "number") {
    if (keyName === "totalDownloads" || keyName.endsWith("Count")) {
      return Math.max(olderVal, newerVal);
    }
    return newerVal;
  }

  if (Array.isArray(olderVal) && Array.isArray(newerVal)) {
    return mergeArrays(olderVal, newerVal, keyName);
  }

  if (isPlainObject(olderVal) && isPlainObject(newerVal)) {
    const merged = { ...olderVal };
    for (const [k, v] of Object.entries(newerVal)) {
      if (keyName === "themes" && k === "username") {
        continue;
      }
      if (v === undefined || v === null) continue;
      if (k in merged) {
        merged[k] = deepMergeValues(merged[k], v, k);
      } else {
        merged[k] = v;
      }
    }
    if (keyName === "themes" && "username" in merged) {
      delete merged.username;
    }
    return merged;
  }

  return newerVal;
}

export function mergeBucketsOldestToNewest(docsOldestFirst = []) {
  const result = {
    journal: {},
    themes: {},
    education: {},
    advisory: {},
  };

  for (const docData of docsOldestFirst) {
    if (!docData || typeof docData !== "object") continue;
    for (const key of BUCKET_KEYS) {
      const bucket = docData[key];
      if (isPlainObject(bucket)) {
        result[key] = deepMergeValues(result[key], bucket, key);
      }
    }
  }

  return result;
}

function isPlaceholderPhoto(url) {
  const trimmed = String(url || "").trim();
  if (!trimmed) return true;
  return trimmed.includes("api.dicebear.com/");
}

function isGenericDisplayName(name) {
  const trimmed = String(name || "").trim().toLowerCase();
  return !trimmed || trimmed === "trader" || trimmed === "user" || trimmed === "guest";
}

/**
 * Deterministic conflict resolution for a verified user/email across all JTG records.
 *
 * @param {object} params
 * @param {string} params.uid - Canonical Firebase Auth UID
 * @param {string} params.cleanEmail - Normalized lowercase email
 * @param {boolean} params.emailVerified
 * @param {string} [params.authDisplayName]
 * @param {string} [params.authPhotoURL]
 * @param {object|null} [params.canonicalUserDoc] - Data of `users/{uid}` (or null)
 * @param {Array<{id: string, data: object}>} [params.matchedUserDocs] - All `users` docs matching uid/email
 * @param {object|null} [params.emailUsernameDoc] - Data of `email_usernames/{cleanEmail}` (or null)
 * @param {Array<{id: string, data: object}>} [params.usernameDocs] - `usernames` docs matching uid/email
 * @param {Record<string, object|null>} [params.existingUsernameLocksByHandle] - Lock docs in `usernames/{handle}`
 * @param {string} [params.defaultSource] - e.g. 'jtg-themes'
 */
export function reconcileEmailUserRecords({
  uid,
  cleanEmail,
  emailVerified = false,
  authDisplayName = "",
  authPhotoURL = "",
  canonicalUserDoc = null,
  matchedUserDocs = [],
  emailUsernameDoc = null,
  usernameDocs = [],
  existingUsernameLocksByHandle = {},
  defaultSource = "jtg-themes",
}) {
  const normEmail = normalizeEmail(cleanEmail);

  // Deduplicate matchedUserDocs by id, ensuring canonicalUserDoc is included if provided
  const userDocsById = new Map();
  for (const item of matchedUserDocs) {
    if (item?.id && item?.data) {
      userDocsById.set(item.id, { id: item.id, data: item.data, kind: "users" });
    }
  }
  if (uid && canonicalUserDoc) {
    userDocsById.set(uid, { id: uid, data: canonicalUserDoc, kind: "users" });
  }

  const allUserEntries = Array.from(userDocsById.values());
  const matchedUidsSet = new Set(allUserEntries.map((d) => d.id));
  if (uid) matchedUidsSet.add(uid);

  const canonicalEntry = uid && userDocsById.has(uid) ? userDocsById.get(uid) : null;

  // All user + email_usernames records combined
  const allProfileEntries = [...allUserEntries];
  if (emailUsernameDoc) {
    allProfileEntries.push({
      id: normEmail,
      data: emailUsernameDoc,
      kind: "email_usernames",
    });
  }

  // Sort oldest -> newest for Rule 3 bucket merge
  const oldestFirstEntries = [...allProfileEntries].sort((a, b) => {
    const diff = getDocTime(a.data) - getDocTime(b.data);
    if (diff !== 0) return diff;
    return getDocCreatedTime(a.data) - getDocCreatedTime(b.data);
  });

  // Sort newest -> oldest for Rules 1 & 2
  const newestFirstEntries = [...allProfileEntries].sort((a, b) => {
    const diff = getDocTime(b.data) - getDocTime(a.data);
    if (diff !== 0) return diff;
    // Tie-break: canonical users/{uid} -> email_usernames -> others
    const rank = (e) => (e.kind === "users" && e.id === uid ? 0 : e.kind === "email_usernames" ? 1 : 2);
    return rank(a) - rank(b);
  });

  // Collect all candidate handles across all matched docs (for Rule 2 stale-handle filtering & Rule 1/4)
  const seenHandles = new Set();
  for (const entry of allProfileEntries) {
    const h = extractValidHandle(entry.data);
    if (h) seenHandles.add(h);
  }
  for (const uDoc of usernameDocs) {
    const h = normalizeUsername(uDoc?.id || uDoc?.data?.username);
    if (isValidUsername(h)) seenHandles.add(h);
  }

  // ── Rule 1: Pick Winning Handle ───────────────────────────────────────────
  // 1) Verified users/{uid}.username (if already marked ecosystemPrimary: true / source: 'jtg-ecosystem')
  // 2) Existing email_usernames/{cleanEmail}.username (if source === 'jtg-ecosystem')
  // 3) Most recently updated doc (updatedAt / createdAt descending) across matched users docs and email_usernames
  let winningHandle = "";

  if (emailVerified && canonicalEntry && isEcosystemRecord(canonicalEntry.data)) {
    winningHandle = extractValidHandle(canonicalEntry.data);
  }

  if (!winningHandle && emailVerified) {
    const ecoUserMatch = newestFirstEntries.find(
      (e) => e.kind === "users" && isEcosystemRecord(e.data) && extractValidHandle(e.data)
    );
    if (ecoUserMatch) winningHandle = extractValidHandle(ecoUserMatch.data);
  }

  if (!winningHandle && emailUsernameDoc && emailUsernameDoc.source === "jtg-ecosystem") {
    winningHandle = extractValidHandle(emailUsernameDoc);
  }

  if (!winningHandle) {
    for (const entry of newestFirstEntries) {
      const h = extractValidHandle(entry.data);
      if (h) {
        winningHandle = h;
        break;
      }
    }
  }

  // Legacy fallback: if neither users nor email_usernames had a handle, check usernames collection docs owned by this user
  if (!winningHandle && usernameDocs.length > 0) {
    const sortedLocks = [...usernameDocs].sort(
      (a, b) => getDocTime(b.data) - getDocTime(a.data)
    );
    for (const lockEntry of sortedLocks) {
      const h = normalizeUsername(lockEntry.id || lockEntry.data?.username);
      if (isValidUsername(h)) {
        winningHandle = h;
        break;
      }
    }
  }

  // ── Rule 4: Cross-Email Collision Check on winningHandle ──────────────────
  let collisionWithOtherEmail = false;
  let needsUsernameReset = false;

  if (winningHandle) {
    const lockData = existingUsernameLocksByHandle?.[winningHandle] || null;
    if (lockData) {
      const lockEmail = normalizeEmail(lockData.email);
      const lockBelongsToSameUser =
        (lockData.uid && matchedUidsSet.has(lockData.uid)) ||
        (emailVerified && normEmail && lockEmail === normEmail);

      if (!lockBelongsToSameUser) {
        collisionWithOtherEmail = true;
        needsUsernameReset = true;
        winningHandle = "";
      }
    }
  } else if (
    canonicalUserDoc?.needsUsernameReset === true ||
    !extractValidHandle(canonicalUserDoc)
  ) {
    needsUsernameReset = Boolean(canonicalUserDoc?.needsUsernameReset);
  }

  // Stale handles that did NOT win (used to ignore stale displayName mirrors in Rule 2)
  const staleHandles = new Set(
    Array.from(seenHandles).filter((h) => h && h !== winningHandle)
  );

  // ── Rule 2: Merge Profile Fields ──────────────────────────────────────────
  // Order: Ecosystem primary records -> active users/{uid} / newest matched records (updatedAt desc) -> Firebase Auth
  const ecoOrderedEntries = [
    ...(canonicalEntry && isEcosystemRecord(canonicalEntry.data) ? [canonicalEntry] : []),
    ...newestFirstEntries.filter(
      (e) =>
        isEcosystemRecord(e.data) &&
        !(e.kind === "users" && e.id === uid)
    ),
    ...newestFirstEntries.filter((e) => !isEcosystemRecord(e.data)),
  ];

  const pickProfileField = (field) => {
    const fallbackValues = [];
    for (const entry of ecoOrderedEntries) {
      const raw = entry.data?.[field];
      if (typeof raw !== "string") continue;
      const trimmed = raw.trim();
      if (!trimmed) continue;

      if (field === "displayName") {
        const asHandle = normalizeUsername(trimmed);
        if (asHandle && staleHandles.has(asHandle)) {
          // Ignore stale displayName values that only mirrored an old conflicting handle
          continue;
        }
        if (isGenericDisplayName(trimmed)) {
          fallbackValues.push(trimmed);
          continue;
        }
      }

      if (field === "photoURL" && isPlaceholderPhoto(trimmed)) {
        fallbackValues.push(trimmed);
        continue;
      }

      return trimmed;
    }

    if (field === "displayName" && authDisplayName) {
      const trimmedAuth = String(authDisplayName).trim();
      const asHandle = normalizeUsername(trimmedAuth);
      if (trimmedAuth && !(asHandle && staleHandles.has(asHandle))) {
        return trimmedAuth;
      }
    }

    if (field === "photoURL" && authPhotoURL) {
      const trimmedPhoto = String(authPhotoURL).trim();
      if (trimmedPhoto) return trimmedPhoto;
    }

    return fallbackValues[0] || "";
  };

  const profile = {
    displayName: pickProfileField("displayName"),
    photoURL: pickProfileField("photoURL"),
    tradingStyle: pickProfileField("tradingStyle"),
    preferredPair: pickProfileField("preferredPair"),
    bio: pickProfileField("bio"),
  };

  // ── Rule 3: Deep/Bucket-Merge Product Data (oldest -> newest) ─────────────
  const buckets = mergeBucketsOldestToNewest(oldestFirstEntries.map((e) => e.data));

  // Determine source & ecosystemPrimary preservation
  const hasEcosystemPrimary = allProfileEntries.some((e) => e.data?.ecosystemPrimary === true);
  const existingSource =
    canonicalUserDoc?.source ||
    (allProfileEntries.some((e) => e.data?.source === "jtg-ecosystem")
      ? "jtg-ecosystem"
      : allProfileEntries.find((e) => e.data?.source)?.data?.source) ||
    defaultSource;

  // Stale `usernames/*` doc IDs owned by this user/email that should be deleted
  const staleUsernameIds = [];
  for (const uDoc of usernameDocs) {
    if (!uDoc?.id) continue;
    if (!winningHandle || uDoc.id !== winningHandle) {
      staleUsernameIds.push(uDoc.id);
    }
  }

  // Duplicate/legacy `users/*` doc IDs (different from canonical uid) to merge & retire
  const legacyUserIds = allUserEntries
    .map((e) => e.id)
    .filter((id) => id && uid && id !== uid);

  return {
    uid,
    email: normEmail,
    winningHandle,
    needsUsernameReset,
    collisionWithOtherEmail,
    profile,
    buckets,
    source: existingSource,
    ecosystemPrimary: hasEcosystemPrimary,
    staleUsernameIds: Array.from(new Set(staleUsernameIds)),
    legacyUserIds: Array.from(new Set(legacyUserIds)),
    earliestCreatedAtMs: oldestFirstEntries.reduce((min, e) => {
      const t = getDocCreatedTime(e.data);
      return t > 0 && (min === 0 || t < min) ? t : min;
    }, 0),
  };
}
