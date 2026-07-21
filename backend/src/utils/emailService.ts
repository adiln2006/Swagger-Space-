import nodemailer from 'nodemailer';
import path from 'path';

// Path to logo asset for CID embedding
const LOGO_PATH = path.join(__dirname, '..', 'assets', 'logo.png');

// Create transport configuration
const createTransporter = async () => {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const rawPass = process.env.SMTP_PASS;

  if (
    host &&
    user &&
    !user.includes('your-email') &&
    rawPass &&
    !rawPass.includes('your-app-password')
  ) {
    const pass = rawPass.replace(/\s+/g, '');
    console.log(`[SMTP INFO] Using configured SMTP server: ${host} (${user})`);
    return nodemailer.createTransport({
      host: host.trim(),
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: user.trim(),
        pass: pass,
      },
    });
  }

  // Fallback to Nodemailer Ethereal test transport
  console.log('[SMTP INFO] SMTP credentials not provided or using placeholders. Using Ethereal test inbox.');
  const testAccount = await nodemailer.createTestAccount();
  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
};

// ─── Shared Template Primitives ────────────────────────────────────────────────

const fontStack = `'Segoe UI', Roboto, 'Helvetica Neue', Helvetica, Arial, sans-serif`;

const baseWrapper = (headerBg: string, bodyContent: string) => `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>SwaggerSpace</title>
  <!--[if mso]>
  <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
  <![endif]-->
</head>
<body style="margin:0; padding:0; background-color:#f0f4f8; font-family:${fontStack}; -webkit-font-smoothing:antialiased; -moz-osx-font-smoothing:grayscale;">
  <!-- Outer Wrapper -->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0f4f8;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <!-- Email Card -->
        <table role="presentation" width="580" cellpadding="0" cellspacing="0" style="max-width:580px; width:100%; background-color:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(15,23,42,0.06);">
          
          <!-- HEADER -->
          <tr>
            <td style="background:${headerBg}; padding:28px 32px; text-align:center;">
              <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td style="vertical-align:middle; padding-right:12px;">
                    <img src="cid:swaggerspace-logo" alt="SwaggerSpace" width="44" height="44" style="display:block; border:0; border-radius:10px;" />
                  </td>
                  <td style="vertical-align:middle;">
                    <span style="font-family:${fontStack}; font-size:22px; font-weight:800; color:#ffffff; letter-spacing:-0.5px;">SwaggerSpace</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- BODY -->
          ${bodyContent}
          
          <!-- FOOTER -->
          <tr>
            <td style="padding:0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #f1f5f9;">
                <tr>
                  <td style="padding:24px 32px; text-align:center;">
                    <p style="margin:0 0 8px; font-family:${fontStack}; font-size:12px; color:#94a3b8; line-height:1.5;">
                      Need help? Contact us at <a href="mailto:support@swaggerspace.com" style="color:#2563eb; text-decoration:none; font-weight:600;">support@swaggerspace.com</a>
                    </p>
                    <p style="margin:0 0 12px; font-family:${fontStack}; font-size:11px; color:#cbd5e1;">
                      © ${new Date().getFullYear()} SwaggerSpace &middot; API Documentation Platform
                    </p>
                    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
                      <tr>
                        <td style="padding:0 6px;">
                          <a href="#" style="display:inline-block; width:28px; height:28px; border-radius:50%; background-color:#f1f5f9; text-align:center; line-height:28px; font-size:13px; text-decoration:none;">🌐</a>
                        </td>
                        <td style="padding:0 6px;">
                          <a href="#" style="display:inline-block; width:28px; height:28px; border-radius:50%; background-color:#f1f5f9; text-align:center; line-height:28px; font-size:13px; text-decoration:none;">💼</a>
                        </td>
                        <td style="padding:0 6px;">
                          <a href="#" style="display:inline-block; width:28px; height:28px; border-radius:50%; background-color:#f1f5f9; text-align:center; line-height:28px; font-size:13px; text-decoration:none;">🐦</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

        </table>
        
        <!-- Unsubscribe footer -->
        <table role="presentation" width="580" cellpadding="0" cellspacing="0" style="max-width:580px; width:100%;">
          <tr>
            <td style="padding:16px 0; text-align:center;">
              <p style="margin:0; font-family:${fontStack}; font-size:11px; color:#94a3b8;">
                This is an automated message from SwaggerSpace. Please do not reply directly to this email.
              </p>
            </td>
          </tr>
        </table>

      </td>
    </tr>
  </table>
</body>
</html>
`;

// ─── Password Reset Email ──────────────────────────────────────────────────────

export const sendPasswordResetEmail = async (to: string, name: string, resetUrl: string) => {
  try {
    const transporter = await createTransporter();

    const bodyContent = `
      <tr>
        <td style="padding:44px 40px 12px; text-align:center;">
          <!-- Lock Icon -->
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 20px;">
            <tr>
              <td style="width:72px; height:72px; border-radius:50%; background: linear-gradient(135deg, #dbeafe 0%, #e0e7ff 100%); text-align:center; vertical-align:middle;">
                <span style="font-size:32px; line-height:72px;">🔒</span>
              </td>
            </tr>
          </table>
          <h1 style="margin:0 0 8px; font-family:${fontStack}; font-size:26px; font-weight:800; color:#0f172a; letter-spacing:-0.5px;">Reset Your Password</h1>
          <p style="margin:0 0 32px; font-family:${fontStack}; font-size:15px; color:#64748b; line-height:1.6;">
            We received a request to reset the password for<br>
            your SwaggerSpace account associated with <strong style="color:#1e293b;">${name}</strong>.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:0 40px 36px;">
          <!-- Action Card -->
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc; border:1px solid #e2e8f0; border-radius:14px;">
            <tr>
              <td style="padding:28px 24px; text-align:center;">
                <p style="margin:0 0 20px; font-family:${fontStack}; font-size:14px; color:#475569; font-weight:500;">
                  Click the button below to create a new password.
                </p>
                <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
                  <tr>
                    <td style="border-radius:10px; background:linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); box-shadow:0 4px 14px rgba(37,99,235,0.3);">
                      <a href="${resetUrl}" target="_blank" style="display:inline-block; padding:14px 40px; font-family:${fontStack}; font-size:15px; font-weight:700; color:#ffffff; text-decoration:none; border-radius:10px; letter-spacing:0.3px;">
                        Reset Password
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:18px 0 0; font-family:${fontStack}; font-size:12px; color:#94a3b8; font-style:italic;">
                  ⏱ This link will expire in 15 minutes.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:0 40px 16px;">
          <!-- Security Note -->
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="width:40px; vertical-align:top; padding-top:2px;">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="width:36px; height:36px; border-radius:50%; background-color:#f0fdf4; text-align:center; vertical-align:middle;">
                      <span style="font-size:16px; line-height:36px;">🛡️</span>
                    </td>
                  </tr>
                </table>
              </td>
              <td style="padding-left:12px; vertical-align:top;">
                <p style="margin:0; font-family:${fontStack}; font-size:13px; font-weight:700; color:#1e293b;">If you didn't request a password reset</p>
                <p style="margin:4px 0 0; font-family:${fontStack}; font-size:12px; color:#64748b; line-height:1.5;">
                  You can safely ignore this email. Your password will remain unchanged and your account is secure.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:0 40px 36px;">
          <!-- Help Note -->
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="width:40px; vertical-align:top; padding-top:2px;">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="width:36px; height:36px; border-radius:50%; background-color:#fef3c7; text-align:center; vertical-align:middle;">
                      <span style="font-size:16px; line-height:36px;">❓</span>
                    </td>
                  </tr>
                </table>
              </td>
              <td style="padding-left:12px; vertical-align:top;">
                <p style="margin:0; font-family:${fontStack}; font-size:13px; font-weight:700; color:#1e293b;">Need help?</p>
                <p style="margin:4px 0 0; font-family:${fontStack}; font-size:12px; color:#64748b; line-height:1.5;">
                  If you're having trouble, contact our support team at 
                  <a href="mailto:support@swaggerspace.com" style="color:#2563eb; text-decoration:none; font-weight:600;">support@swaggerspace.com</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    `;

    const htmlContent = baseWrapper(
      'linear-gradient(135deg, #1e40af 0%, #2563eb 50%, #3b82f6 100%)',
      bodyContent
    );

    const senderEmail = process.env.SMTP_USER || 'noreply@swaggerspace.com';
    const info = await transporter.sendMail({
      from: `"SwaggerSpace" <${senderEmail}>`,
      to,
      subject: '🔒 Reset Your Password — SwaggerSpace',
      html: htmlContent,
      attachments: [
        {
          filename: 'logo.png',
          path: LOGO_PATH,
          cid: 'swaggerspace-logo',
        },
      ],
    });

    console.log(`Password reset email dispatched to ${to}. MessageId: ${info.messageId}`);
    if (nodemailer.getTestMessageUrl(info)) {
      console.log(`Ethereal Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    }
  } catch (err) {
    console.error('Error sending password reset email:', err);
  }
};

// ─── Workspace Invitation Email ────────────────────────────────────────────────

export const sendInviteEmail = async (
  to: string,
  inviteeName: string,
  role: string,
  workspaceName: string = 'Mathcoms Default Workspace',
  inviterName: string = 'Admin',
  inviterEmail: string = 'admin@swaggerspace.com',
  acceptUrl: string = 'http://localhost:5173/login'
) => {
  try {
    const transporter = await createTransporter();

    const todayDate = new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const metaRow = (icon: string, label: string, value: string) => `
      <tr>
        <td style="padding:12px 16px; border-bottom:1px solid #f1f5f9; vertical-align:middle; width:44px;">
          <table role="presentation" cellpadding="0" cellspacing="0">
            <tr>
              <td style="width:32px; height:32px; border-radius:8px; background-color:#f1f5f9; text-align:center; vertical-align:middle;">
                <span style="font-size:15px; line-height:32px;">${icon}</span>
              </td>
            </tr>
          </table>
        </td>
        <td style="padding:12px 8px; border-bottom:1px solid #f1f5f9; vertical-align:middle;">
          <p style="margin:0; font-family:${fontStack}; font-size:12px; color:#94a3b8; font-weight:600; text-transform:uppercase; letter-spacing:0.5px;">${label}</p>
        </td>
        <td style="padding:12px 16px; border-bottom:1px solid #f1f5f9; vertical-align:middle; text-align:right;">
          <p style="margin:0; font-family:${fontStack}; font-size:14px; color:#0f172a; font-weight:700;">${value}</p>
        </td>
      </tr>
    `;

    const bodyContent = `
      <tr>
        <td style="padding:44px 40px 12px; text-align:center;">
          <!-- Envelope Icon -->
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto 20px;">
            <tr>
              <td style="width:72px; height:72px; border-radius:50%; background:linear-gradient(135deg, #ede9fe 0%, #f3e8ff 100%); text-align:center; vertical-align:middle;">
                <span style="font-size:32px; line-height:72px;">✉️</span>
              </td>
            </tr>
          </table>
          <h1 style="margin:0 0 8px; font-family:${fontStack}; font-size:26px; font-weight:800; color:#0f172a; letter-spacing:-0.5px;">You're Invited to SwaggerSpace!</h1>
          <p style="margin:0 0 32px; font-family:${fontStack}; font-size:15px; color:#64748b; line-height:1.6;">
            Hello <strong style="color:#7c3aed;">${inviteeName}</strong>,<br>
            You have been invited to join the workspace <strong style="color:#7c3aed;">"${workspaceName}"</strong><br>
            on SwaggerSpace by <strong style="color:#1e293b;">${inviterName}</strong>.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:0 40px 28px;">
          <!-- Metadata Card -->
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fafbfc; border:1px solid #e2e8f0; border-radius:14px; overflow:hidden;">
            ${metaRow('🏢', 'Workspace', workspaceName)}
            ${metaRow('👤', 'Role', role)}
            ${metaRow('📅', 'Invited On', todayDate)}
            <tr>
              <td style="padding:12px 16px; vertical-align:middle; width:44px;">
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="width:32px; height:32px; border-radius:8px; background-color:#f1f5f9; text-align:center; vertical-align:middle;">
                      <span style="font-size:15px; line-height:32px;">✉️</span>
                    </td>
                  </tr>
                </table>
              </td>
              <td style="padding:12px 8px; vertical-align:middle;">
                <p style="margin:0; font-family:${fontStack}; font-size:12px; color:#94a3b8; font-weight:600; text-transform:uppercase; letter-spacing:0.5px;">Invited By</p>
              </td>
              <td style="padding:12px 16px; vertical-align:middle; text-align:right;">
                <p style="margin:0; font-family:${fontStack}; font-size:14px; color:#0f172a; font-weight:700;">${inviterName} <span style="font-weight:400; color:#64748b;">(<a href="mailto:${inviterEmail}" style="color:#7c3aed; text-decoration:none;">${inviterEmail}</a>)</span></p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:0 40px 12px; text-align:center;">
          <!-- CTA Button -->
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;">
            <tr>
              <td style="border-radius:10px; background:linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%); box-shadow:0 4px 14px rgba(109,40,217,0.3);">
                <a href="${acceptUrl}" target="_blank" style="display:inline-block; padding:14px 44px; font-family:${fontStack}; font-size:15px; font-weight:700; color:#ffffff; text-decoration:none; border-radius:10px; letter-spacing:0.3px;">
                  Accept Invitation
                </a>
              </td>
            </tr>
          </table>
          <p style="margin:18px 0 0; font-family:${fontStack}; font-size:12px; color:#94a3b8; font-style:italic;">
            ⏳ This invitation will expire in 7 days.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:20px 40px 36px;">
          <!-- Security Note -->
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fefce8; border:1px solid #fef08a; border-radius:10px;">
            <tr>
              <td style="padding:14px 16px;">
                <p style="margin:0; font-family:${fontStack}; font-size:12px; color:#854d0e; line-height:1.6;">
                  <strong>⚠️ Didn't expect this invitation?</strong><br>
                  If you believe you received this email by mistake, you can safely ignore it. No account will be created without your action.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    `;

    const htmlContent = baseWrapper(
      'linear-gradient(135deg, #581c87 0%, #7c3aed 50%, #8b5cf6 100%)',
      bodyContent
    );

    const senderEmail = process.env.SMTP_USER || 'noreply@swaggerspace.com';
    const info = await transporter.sendMail({
      from: `"SwaggerSpace" <${senderEmail}>`,
      to,
      subject: `✉️ You're Invited to SwaggerSpace — ${workspaceName}`,
      html: htmlContent,
      attachments: [
        {
          filename: 'logo.png',
          path: LOGO_PATH,
          cid: 'swaggerspace-logo',
        },
      ],
    });

    console.log(`Invitation email dispatched to ${to}. MessageId: ${info.messageId}`);
    if (nodemailer.getTestMessageUrl(info)) {
      console.log(`Ethereal Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    }
  } catch (err) {
    console.error('Error sending invitation email:', err);
  }
};
