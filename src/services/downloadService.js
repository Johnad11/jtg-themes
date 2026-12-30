/**
 * JTG Themes — Secure Download & Product Stats Service
 */

export const MAX_DOWNLOADS = 5;

/**
 * Request a secure, signed download URL for a purchased product.
 */
export const getSecureDownloadUrl = async ({ reference, productId, userEmail }) => {
  const response = await fetch("/api/get-download-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reference, productId, userEmail }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Failed to generate download link. Please contact support.");
  }

  return data; // { url, downloadsUsed, downloadsRemaining, expiresIn }
};

/**
 * Fetch live product downloads and ratings from Firestore across all users & platforms.
 */
export const fetchProductStats = async () => {
  try {
    const response = await fetch(`/api/product-stats?t=${Date.now()}`, {
      cache: "no-store",
    });
    if (!response.ok) return { stats: {}, summary: null };
    const data = await response.json();
    return {
      stats: data.stats || {},
      summary: data.summary || null,
    };
  } catch {
    return { stats: {}, summary: null };
  }
};

/**
 * Submit a verified buyer rating (1-5 stars) for a purchased product.
 */
export const submitProductRating = async ({ productId, reference, userEmail, rating }) => {
  const response = await fetch("/api/product-stats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productId, reference, userEmail, rating }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Could not submit your rating.");
  }

  return data; // { success, rating, reviewsCount, userRating, downloads }
};
