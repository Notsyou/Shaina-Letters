import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

let transport: Transporter | null = null;

function getTransport() {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return null;
  transport ??= nodemailer.createTransport({ service: "gmail", auth: { user, pass } });
  return transport;
}

export function siteUrl(path = "") {
  return (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "") + path;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** A small vintage-looking email. `body` is plain text; blank lines become paragraphs. */
/** Non-ASCII characters (emojis, ñ, …) as HTML entities, e.g. 🫶 → &#x1faf6;: plain ASCII survives any mail relay. */
function asciiHtml(html: string) {
  return Array.from(html, (ch) => (ch.codePointAt(0)! > 126 ? `&#x${ch.codePointAt(0)!.toString(16)};` : ch)).join("");
}

/** Returns true if the email was handed off successfully. */
export async function sendMail(opts: { to: string; subject: string; body: string; linkText?: string; link?: string }): Promise<boolean> {
  const paragraphs = opts.body
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
  const button = opts.link
    ? `<p style="margin:22px 0 0"><a href="${opts.link}" style="background:#d0578a;color:#fff4f8;padding:10px 20px;border-radius:999px;text-decoration:none;font-family:Georgia,serif">${escapeHtml(opts.linkText || "Open")}</a></p>`
    : "";
  const html = `
  <div style="background:#f7e6ee;padding:32px 12px">
    <div style="max-width:520px;margin:0 auto;background:#fdf5f9;border:1px solid #c9d9ef;border-radius:6px;padding:28px 30px;font-family:Georgia,'Times New Roman',serif;color:#2f3a5c;font-size:16px;line-height:1.6">
      <div style="font-size:22px;margin-bottom:16px;color:#d0578a">Shai's Letters 🫶🤍</div>
      ${paragraphs}${button}
    </div>
  </div>`;

  const text = opts.body + (opts.link ? `\n\n${opts.link}` : "");

  // Render's free plan blocks SMTP, so in production emails go through the Google Apps Script
  // relay (apps-script/mail-relay.gs), which sends them from the writer's own Gmail over HTTPS.
  const relay = process.env.MAIL_RELAY_URL;
  if (relay) {
    try {
      const res = await fetch(relay, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        // Escape every non-ASCII character (emojis, ñ, …) as \uXXXX: Apps Script can misread raw
        // UTF-8 in a POST body, which turned the 🫶🤍 in the email header into "????".
        body: JSON.stringify({ secret: process.env.MAIL_RELAY_SECRET, to: opts.to, subject: opts.subject, text, html: asciiHtml(html), name: "Shai's Letters" }).replace(
          /[\u007f-\uffff]/g,
          (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"),
        ),
        redirect: "follow",
        signal: AbortSignal.timeout(20_000),
      });
      const raw = await res.text();
      let data: { ok?: boolean; error?: string } = {};
      try { data = JSON.parse(raw); } catch {}
      if (!data.ok) throw new Error(data.error || `relay HTTP ${res.status}: ${raw.slice(0, 200)}`);
      return true;
    } catch (err) {
      console.error(`[mail] FAILED via relay: to=${opts.to} subject="${opts.subject}":`, err);
      return false;
    }
  }

  const t = getTransport();
  if (!t) {
    console.log(`[mail:not-configured] to=${opts.to} subject="${opts.subject}"\n${opts.body}`);
    return false;
  }
  try {
    await t.sendMail({
      from: `"Shai's Letters" <${process.env.GMAIL_USER}>`,
      to: opts.to,
      subject: opts.subject,
      text,
      html,
    });
    return true;
  } catch (err) {
    console.error(`[mail] FAILED via SMTP: to=${opts.to} subject="${opts.subject}":`, err);
    return false;
  }
}
