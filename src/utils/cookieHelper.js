import { normalizeUsername, isValidUsername } from "../../shared/jtgProfileEngine";

const PARENT_COOKIE_DOMAIN = ".johnadtradersgroup.name.ng";
const USERNAME_COOKIE_NAME = "jtg_username";
const LEGACY_EMAIL_COOKIE_NAME = "jtg_email";
const COOKIE_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // 30 days

function isJtgDomain() {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  return host === "johnadtradersgroup.name.ng" || host.endsWith(".johnadtradersgroup.name.ng");
}

function expireCookie(name) {
  if (typeof document === "undefined") return;
  const base = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
  document.cookie = base;
  if (isJtgDomain()) {
    const secureFlag = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${base}; domain=${PARENT_COOKIE_DOMAIN}${secureFlag}`;
  }
}

export function getCookie(name) {
  if (typeof document === "undefined") return "";
  const target = `${name}=`;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(target)) {
      try {
        return decodeURIComponent(trimmed.slice(target.length));
      } catch {
        return trimmed.slice(target.length);
      }
    }
  }
  return "";
}

/**
 * Always purge any legacy `jtg_email` cookie — never store raw emails in cookies.
 */
export function clearLegacyEmailCookie() {
  expireCookie(LEGACY_EMAIL_COOKIE_NAME);
}

/**
 * Store sanitized `@username` in the cross-subdomain `jtg_username` cookie.
 * Refuses raw emails and clears the cookie if the handle is empty/invalid.
 */
export function setJtgUsernameCookie(rawUsername) {
  clearLegacyEmailCookie();
  if (typeof document === "undefined") return;

  const raw = String(rawUsername || "").trim();
  // Never allow an email address (contains '@' after optional leading '@') into the cookie
  if (!raw || raw.slice(1).includes("@")) {
    clearJtgUsernameCookie();
    return;
  }

  const clean = normalizeUsername(raw);
  if (!isValidUsername(clean)) {
    clearJtgUsernameCookie();
    return;
  }

  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
  const domainFlag = isJtgDomain() ? `; domain=${PARENT_COOKIE_DOMAIN}` : "";
  document.cookie = `${USERNAME_COOKIE_NAME}=${encodeURIComponent(
    clean
  )}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${domainFlag}${secureFlag}`;
}

export function clearJtgUsernameCookie() {
  expireCookie(USERNAME_COOKIE_NAME);
  clearLegacyEmailCookie();
}

/**
 * On launch from johnadtradersgroup.name.ng, read `?jtg_username=` from URL
 * or the `jtg_username` parent-domain cookie for immediate display while Firebase hydrates.
 */
export function getLaunchUsernameHint() {
  clearLegacyEmailCookie();
  if (typeof window === "undefined") return "";

  try {
    const params = new URLSearchParams(window.location.search);
    const urlRaw = params.get("jtg_username") || params.get("username") || params.get("user") || "";
    if (urlRaw && !urlRaw.slice(1).includes("@")) {
      const cleanUrl = normalizeUsername(urlRaw);
      if (isValidUsername(cleanUrl)) return cleanUrl;
    }
  } catch {}

  const cookieRaw = getCookie(USERNAME_COOKIE_NAME);
  if (cookieRaw && !cookieRaw.slice(1).includes("@")) {
    const cleanCookie = normalizeUsername(cookieRaw);
    if (isValidUsername(cleanCookie)) return cleanCookie;
  }

  return "";
}
