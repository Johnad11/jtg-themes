/**
 * JTG Themes — Secure Download Service
 * Requests time-limited signed download URLs from the backend API.
 * Each purchase reference is capped at MAX_DOWNLOADS attempts.
 */

export const MAX_DOWNLOADS = 5;

/**
 * Request a secure, signed download URL for a purchased product.
 *
 * @param {object} params
 * @param {string} params.reference  - The Paystack/order reference (e.g. "TRX-JTG-123456-7890")
 * @param {string} params.productId  - The product ID (e.g. "jtg-fx-bull-suite")
 * @param {string} params.userEmail  - The buyer's email address
 * @returns {Promise<{url: string, downloadsUsed: number, downloadsRemaining: number, expiresIn: string}>}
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
