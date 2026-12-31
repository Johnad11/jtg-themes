/**
 * Automated Email Delivery Service for JTG Themes
 * Dispatches digital assets, receipt, and setup instructions directly to buyer's email.
 */

const OFFICIAL_SITE_URL = "https://themes.johnadtradersgroup.name.ng";

export const sendThemeDeliveryEmail = ({ orderData, product, email, reference }) => {
  const recipientEmail = email || "customer@johnadtradersgroup.name.ng";
  const downloadUrl = `${OFFICIAL_SITE_URL}/?library=open`;
  const transactionRef = reference || orderData?.reference || `TRX-JTG-${Math.floor(100000 + Math.random() * 900000)}`;

  const emailPayload = {
    id: `MAIL-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    to: recipientEmail,
    from: "JTG Themes Delivery <orders@johnadtradersgroup.name.ng>",
    replyTo: "nwabuezejohnad11@gmail.com",
    subject: `Your Digital Theme Download is Ready! [${transactionRef}]`,
    sentAt: new Date().toISOString(),
    transactionReference: transactionRef,
    product: {
      id: product.id,
      title: product.title,
      priceNGN: product.priceNGN,
      priceUSD: product.priceUSD,
      itemCount: product.itemCount,
      downloadSize: product.downloadSize,
      fileFormat: product.fileFormat,
      downloadUrl: downloadUrl,
      previewUrl: product.previews?.[0]?.url
    },
    messageBodyHtml: `
      <div style="font-family: 'DM Sans', system-ui, -apple-system, sans-serif; background-color: #0a0e29; color: #f8fafc; padding: 32px 20px; max-width: 600px; margin: 0 auto; border-radius: 16px; border: 1px solid rgba(22, 44, 153, 0.4);">
        <div style="text-align: center; margin-bottom: 24px;">
          <img src="${OFFICIAL_SITE_URL}/logo.png" alt="JTG Themes" style="width: 56px; height: 56px; margin: 0 auto 12px; display: block;" />
          <h1 style="color: #ffffff; font-size: 24px; font-weight: 800; margin: 0;">Order Confirmed</h1>
          <p style="color: #94a3b8; font-size: 14px; margin: 6px 0 0;">Thank you for your purchase. Your download is ready in your JTG Library.</p>
        </div>

        <div style="background-color: #111633; border: 1px solid rgba(27, 166, 87, 0.4); border-radius: 12px; padding: 20px; margin-bottom: 24px;">
          <h2 style="color: #1BA657; font-size: 18px; font-weight: 700; margin: 0 0 8px;">${product.title}</h2>
          <p style="color: #cbd5e1; font-size: 13px; margin: 0 0 12px;">${product.tagline}</p>
          <div style="color: #94a3b8; font-size: 12px; line-height: 1.6;">
            <div><strong>Items Included:</strong> ${product.itemCount}</div>
            <div><strong>Package Size:</strong> ${product.downloadSize} (${product.fileFormat})</div>
            <div><strong>Order Ref:</strong> <code style="color: #FFB800;">${transactionRef}</code></div>
          </div>
        </div>

        <div style="text-align: center; margin-bottom: 28px;">
          <a href="${downloadUrl}" style="background: linear-gradient(135deg, #1BA657 0%, #108542 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 10px; font-weight: 700; font-size: 15px; display: inline-block; box-shadow: 0 4px 20px rgba(27,166,87,0.4);">
            Open My Library & Download
          </a>
          <p style="color: #64748b; font-size: 11px; margin-top: 10px;">
            Personal Use License • Up to 5 downloads per purchase via your JTG account Library.
          </p>
        </div>

        <div style="border-top: 1px solid rgba(22, 44, 153, 0.3); padding-top: 20px; font-size: 12px; color: #94a3b8;">
          <h3 style="color: #ffffff; font-size: 13px; margin-top: 0;">Quick Setup:</h3>
          <ul style="padding-left: 18px; margin: 8px 0;">
            <li><strong>iPhone/iPad:</strong> Unzip in the Files app, save wallpapers to Photos, or set icons via Shortcuts.</li>
            <li><strong>Android:</strong> Extract in your File Manager and set as wallpaper (or apply icons via Nova / Lawnchair).</li>
            <li><strong>Mac/PC:</strong> Extract the folder and right-click any image to set your desktop wallpaper.</li>
          </ul>
        </div>

        <div style="text-align: center; margin-top: 28px; border-top: 1px solid #1e293b; padding-top: 16px; font-size: 11px; color: #64748b;">
          © ${new Date().getFullYear()} Johnad Traders Group. All rights reserved. JTG Themes is a brand of Johnad Traders Group.<br />
          Need help? Reply to this email or join our Discord community.
        </div>
      </div>
    `
  };

  // Save to localStorage history
  try {
    const existingMails = JSON.parse(localStorage.getItem("jtg_sent_emails") || "[]");
    existingMails.unshift(emailPayload);
    // Keep last 30 emails
    localStorage.setItem("jtg_sent_emails", JSON.stringify(existingMails.slice(0, 30)));
  } catch (err) {
    console.error("Failed to store email in history:", err);
  }

  // Dispatch browser event
  window.dispatchEvent(
    new CustomEvent("jtg_email_delivered", {
      detail: { ...emailPayload, deliveryState: "sending" }
    })
  );

  // Trigger live outbound email dispatch via Resend API endpoint
  try {
    fetch("/api/send-email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        to: recipientEmail,
        subject: emailPayload.subject,
        html: emailPayload.messageBodyHtml
      })
    })
      .then((res) => res.json().catch(() => ({ ok: res.ok })).then((data) => ({ ok: res.ok, data })))
      .then(({ ok }) => {
        window.dispatchEvent(
          new CustomEvent("jtg_email_status", {
            detail: { reference: transactionRef, status: ok ? "sent" : "failed" }
          })
        );
      })
      .catch(() => {
        window.dispatchEvent(
          new CustomEvent("jtg_email_status", {
            detail: { reference: transactionRef, status: "failed" }
          })
        );
      });
  } catch {
    window.dispatchEvent(
      new CustomEvent("jtg_email_status", {
        detail: { reference: transactionRef, status: "failed" }
      })
    );
  }

  return emailPayload;
};

export const getSentEmails = () => {
  try {
    return JSON.parse(localStorage.getItem("jtg_sent_emails") || "[]");
  } catch {
    return [];
  }
};
