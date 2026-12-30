/**
 * JTG Themes — Paystack Webhook Handler
 * Vercel Serverless Function: /api/paystack-webhook
 *
 * Guarantees every successful Paystack payment is saved to Firestore (`orders/{ref}` & `users/{uid}`)
 * even if the user's mobile browser refreshed or closed while switching to their bank app.
 *
 * Set this URL in Paystack Dashboard -> Settings -> API Keys & Webhooks:
 *   https://themes.johnadtradersgroup.name.ng/api/paystack-webhook
 */

import crypto from "crypto";
import {
  getAdminDb,
  persistVerifiedOrder,
  resolveProductsFromMetadata,
} from "./_orderHelper.js";

export const config = {
  api: {
    bodyParser: false,
  },
};

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const paystackSecret = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!paystackSecret) {
    return res.status(500).json({ error: "PAYSTACK_SECRET_KEY not configured." });
  }

  try {
    const rawBody = await readRawBody(req);
    const signature = req.headers["x-paystack-signature"];
    const expectedHash = crypto
      .createHmac("sha512", paystackSecret)
      .update(rawBody)
      .digest("hex");

    if (!signature || signature !== expectedHash) {
      return res.status(401).json({ error: "Invalid Paystack signature." });
    }

    const event = JSON.parse(rawBody);
    if (event?.event !== "charge.success") {
      return res.status(200).json({ received: true, ignored: event?.event });
    }

    const data = event.data || {};
    const reference = data.reference;
    const email = data.customer?.email?.trim().toLowerCase() || "";
    const metadata = data.metadata || {};
    const items = resolveProductsFromMetadata(metadata, Number(data.amount || 0));

    if (!reference || items.length === 0) {
      console.warn("[Paystack Webhook] Missing reference or unmapped product:", reference);
      return res.status(200).json({ received: true, warning: "No matching product metadata." });
    }

    const db = getAdminDb();
    await persistVerifiedOrder({
      db,
      reference,
      email,
      userUid: metadata.user_uid || "",
      username: metadata.username || "",
      items,
      licenseAcceptedAt: metadata.license_accepted_at || data.paid_at || new Date().toISOString(),
      promoCode: metadata.promo_code || "",
      paystackVerified: true,
    });

    return res.status(200).json({ received: true, recorded: reference });
  } catch (err) {
    console.error("[Paystack Webhook Error]", err);
    return res.status(500).json({ error: "Webhook processing error." });
  }
}
