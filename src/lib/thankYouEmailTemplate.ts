function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function getDefaultThankYouMessage(projectTitle: string): string {
  return `We wanted to take a moment to express our sincere gratitude for liking our project "${projectTitle}" on Appsica.\n\nYour appreciation means a lot to our engineering and design team. We work hard to craft scalable, high-performance digital products, and seeing our work resonate with you is truly rewarding.\n\nIf you ever need custom web, mobile, or cloud software solutions—or have any feedback—we would love to connect with you.`;
}

export function buildThankYouEmailHtml(params: {
  recipientName: string;
  projectTitle: string;
  customMessage: string;
}): string {
  const safeName = escapeHtml(params.recipientName || "Valued Visitor");
  const safeProject = escapeHtml(params.projectTitle || "our portfolio project");
  const paragraphs = (
    params.customMessage || getDefaultThankYouMessage(params.projectTitle)
  )
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin:0 0 16px 0;color:#1e293b;font-size:15px;line-height:1.78;font-family:'Segoe UI',Roboto,Arial,sans-serif;">${escapeHtml(
          p
        ).replace(/\n/g, "<br/>")}</p>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Thank You by Appsica</title>
</head>
<body style="margin:0;padding:0;background-color:#0f172a;font-family:'Segoe UI',Roboto,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0f172a;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background-color:#ffffff;border-radius:24px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.45);border:1px solid #fed7aa;">
          <!-- Top Orange & Black Brand Bar -->
          <tr>
            <td style="height:6px;background:linear-gradient(90deg,#ea580c 0%,#f97316 60%,#0f172a 100%);"></td>
          </tr>

          <!-- Logo + Thank You Header -->
          <tr>
            <td align="center" style="padding:34px 32px 26px 32px;background-color:#ffffff;border-bottom:1px solid #ffedd5;">
              <img src="https://appsica.com/images/logo/logo.png" alt="Appsica Technology" style="height:46px;width:auto;display:block;margin:0 auto 20px auto;" />
              <h1 style="margin:0;font-size:44px;line-height:1.1;font-weight:900;color:#0f172a;letter-spacing:-0.8px;font-family:Georgia,'Times New Roman',serif;">
                Thank You!
              </h1>
              <div style="width:56px;height:4px;background-color:#f97316;border-radius:999px;margin:12px auto 10px auto;"></div>
              <p style="margin:0;font-size:13px;font-weight:800;letter-spacing:2.8px;text-transform:uppercase;color:#ea580c;">
                THANK YOU BY APPSICA
              </p>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding:34px 36px 28px 36px;background-color:#ffffff;">
              <p style="margin:0 0 18px 0;font-size:20px;font-weight:800;color:#0f172a;">
                Dear <span style="color:#ea580c;">${safeName}</span>,
              </p>

              <!-- Project Appreciated Card (Warm Orange & Black) -->
              <div style="margin:0 0 24px 0;padding:15px 18px;border-radius:14px;background-color:#fff7ed;border:1px solid #fed7aa;border-left:5px solid #f97316;">
                <span style="font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:1.4px;color:#ea580c;display:block;margin-bottom:4px;">
                  Project Appreciated
                </span>
                <span style="font-size:16px;font-weight:800;color:#0f172a;">
                  ${safeProject}
                </span>
              </div>

              ${paragraphs}

              <!-- CTA Button -->
              <div style="margin:30px 0 8px 0;text-align:center;">
                <a href="https://appsica.com/portfolio" style="display:inline-block;padding:14px 32px;border-radius:12px;background:linear-gradient(90deg,#ea580c 0%,#f97316 100%);color:#ffffff;font-size:14px;font-weight:800;letter-spacing:0.4px;text-decoration:none;box-shadow:0 8px 22px rgba(234,88,12,0.35);">
                  Explore More Projects &rarr;
                </a>
              </div>
            </td>
          </tr>

          <!-- Signature & Footer -->
          <tr>
            <td style="padding:24px 36px 32px 36px;background-color:#fffaf5;border-top:1px solid #ffedd5;">
              <p style="margin:0 0 6px 0;font-size:13px;font-weight:600;color:#475569;">
                Best Regards,
              </p>
              <p style="margin:0 0 10px 0;font-size:21px;font-weight:900;letter-spacing:1px;color:#0f172a;">
                APPSICA <span style="color:#ea580c;">TECHNOLOGY</span>
              </p>
              <p style="margin:0;font-size:12px;color:#334155;line-height:1.7;">
                Enterprise Web, Mobile &amp; Cloud Engineering<br/>
                <a href="https://appsica.com" style="color:#ea580c;text-decoration:none;font-weight:700;">appsica.com</a> &bull;
                <a href="mailto:contact@appsica.com" style="color:#0f172a;text-decoration:none;font-weight:700;">contact@appsica.com</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
