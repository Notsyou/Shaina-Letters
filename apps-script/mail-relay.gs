/**
 * Shai's Letters: email relay.
 *
 * Render's free plan blocks normal email sending (SMTP), so the site asks this script
 * to send its emails instead. It runs in the writer's own Google account, so emails
 * come from their real Gmail address.
 *
 * Setup (once):
 *   1. script.google.com → New project → paste this file → Save.
 *   2. Project Settings (gear) → Script properties → add RELAY_SECRET = <the secret from Render>.
 *   3. Run `testSend` once (pick it in the toolbar, press Run) and allow access when Google asks.
 *   4. Deploy → New deployment → type "Web app" → Execute as: Me, Who has access: Anyone → Deploy.
 *      Copy the Web app URL into Render as MAIL_RELAY_URL.
 * After editing this script later: Deploy → Manage deployments → ✏ edit → Version: New version → Deploy
 * (the URL stays the same).
 * The secret lives only in Script properties and Render, never in this (public) file.
 */

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty("RELAY_SECRET");
    if (!secret || req.secret !== secret) return reply_({ ok: false, error: "bad secret" });
    if (!req.to || !req.subject) return reply_({ ok: false, error: "missing to/subject" });
    // MailApp, not GmailApp: GmailApp turns emojis (🫶🤍) into "????".
    MailApp.sendEmail({
      to: req.to,
      subject: req.subject,
      body: req.text || "",
      htmlBody: req.html || undefined,
      name: req.name || "Shai's Letters",
    });
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false, error: String(err) });
  }
}

/** Run once by hand: grants the script permission to send, and emails you a test. */
function testSend() {
  var me = Session.getActiveUser().getEmail();
  MailApp.sendEmail({ to: me, subject: "Shai's Letters relay works 🫶🤍", body: "The email relay is set up. You can delete this email. 🫶🤍", name: "Shai's Letters" });
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
