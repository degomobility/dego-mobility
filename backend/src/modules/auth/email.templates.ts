const LOGO_URL =
  "https://res.cloudinary.com/le0ehnzr/image/upload/v1794987054/icon.png";
const APP_URL = "https://play.google.com/store/apps/details?id=com.dego.degomobility";
const SUPPORT_URL = "mailto:degomobility@gmail.com";

export interface EmailContent {
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderEmail(
  preheader: string,
  title: string,
  body: string,
  actionLabel: string,
  actionUrl: string,
  footer: string,
): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f1f5f7;font-family:Arial,Helvetica,sans-serif;color:#142027;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f1f5f7;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;">
            <tr>
              <td align="center" style="padding:28px 24px;background-color:#0e1519;border-radius:18px 18px 0 0;">
                <img src="${LOGO_URL}" width="64" height="64" alt="DEGO Mobility" style="display:block;width:64px;height:64px;border:0;border-radius:16px;">
                <p style="margin:14px 0 0;color:#ffffff;font-size:17px;font-weight:700;letter-spacing:2px;">DEGO MOBILITY</p>
                <p style="margin:6px 0 0;color:#9eafb5;font-size:11px;letter-spacing:1.5px;">YOUR JOURNEY, MADE SIMPLE</p>
              </td>
            </tr>
            <tr>
              <td style="padding:36px 36px 32px;background-color:#ffffff;">
                <div style="width:42px;height:4px;margin:0 0 22px;background-color:#00bcd4;border-radius:2px;"></div>
                <h1 style="margin:0 0 14px;color:#142027;font-size:26px;line-height:1.25;">${escapeHtml(title)}</h1>
                ${body}
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:26px 0 0;">
                  <tr>
                    <td align="center" bgcolor="#00bcd4" style="border-radius:8px;">
                      <a href="${escapeHtml(actionUrl)}" style="display:inline-block;padding:14px 22px;color:#071519;font-size:14px;font-weight:700;text-decoration:none;border-radius:8px;">${escapeHtml(actionLabel)}</a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:26px 24px;background-color:#e8eef0;border-radius:0 0 18px 18px;">
                <p style="margin:0 0 10px;color:#142027;font-size:13px;font-weight:700;letter-spacing:1.5px;">DEGO MOBILITY</p>
                <p style="margin:0 0 12px;color:#52636b;font-size:12px;line-height:1.6;">${escapeHtml(footer)}</p>
                <p style="margin:0 0 10px;color:#52636b;font-size:12px;line-height:1.6;">
                  Need help? <a href="${SUPPORT_URL}" style="color:#087d91;text-decoration:underline;">degomobility@gmail.com</a>
                </p>
                <p style="margin:0 0 10px;color:#74838a;font-size:11px;line-height:1.6;">
                  You received this transactional email because of activity on your DEGO account. DEGO will never ask for your password or one-time code by email.
                </p>
                <p style="margin:0;color:#89969b;font-size:11px;">&copy; ${new Date().getFullYear()} DEGO Mobility</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function createCodeEmail(
  purpose: string,
  code: string,
  verificationUrl?: string,
): EmailContent {
  const actionUrl = verificationUrl || APP_URL;
  const actionLabel = verificationUrl
    ? "Verify your email online"
    : "Get DEGO on Google Play";
  const webVerificationText = verificationUrl
    ? ` Or verify on the web: ${verificationUrl}.`
    : "";
  const text = `Your DEGO ${purpose} code is ${code}. It expires in 10 minutes. Enter it in the DEGO app to continue.${webVerificationText} If you did not request this code, you can safely ignore this email. DEGO will never ask you to share this code. Need help? Contact degomobility@gmail.com.`;
  const body = `<p style="margin:0;color:#52636b;font-size:15px;line-height:1.7;">Use this one-time code to complete your ${escapeHtml(purpose)}. It expires in 10 minutes.</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:24px 0;">
                  <tr>
                    <td align="center" style="padding:20px 12px;background-color:#f2fbfc;border:1px solid #cceff3;border-radius:12px;">
                      <span style="color:#10252b;font-family:Arial,Helvetica,sans-serif;font-size:34px;font-weight:700;letter-spacing:10px;">${escapeHtml(code)}</span>
                    </td>
                  </tr>
                </table>
                <p style="margin:0;color:#52636b;font-size:14px;line-height:1.7;">Open the DEGO app and enter this code to continue.</p>`;

  return {
    text,
    html: renderEmail(
      `Your DEGO ${purpose} code is ready.`,
      `Your DEGO ${purpose} code`,
      body,
      actionLabel,
      actionUrl,
      "If you did not request this code, no action is needed. For your security, never share this code with anyone.",
    ),
  };
}

export function createNoticeEmail(
  subject: string,
  message: string,
): EmailContent {
  return {
    text: `${message}\n\nIf you did not make this change, contact DEGO support at degomobility@gmail.com. DEGO will never ask for your password or one-time code by email.`,
    html: renderEmail(
      subject,
      subject,
      `<p style="margin:0;color:#52636b;font-size:15px;line-height:1.75;">${escapeHtml(message).replace(/\r?\n/g, "<br>")}</p>`,
      "Contact DEGO support",
      SUPPORT_URL,
      "If you did not make this change, contact DEGO support as soon as possible.",
    ),
  };
}
