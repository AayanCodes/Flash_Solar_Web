import nodemailer from 'nodemailer';

export interface BusinessLeadEmailPayload {
  leadId: string;
  enquiryType: 'quote' | 'contact';
  customerName: string;
  email: string;
  phone: string;
  companyName?: string;
  projectLocation?: string;
  projectType?: string;
  requiredCapacity?: string;
  message: string;
  submittedAt: string;
}

export interface SmtpConfigStatus {
  configured: boolean;
  missingVars: string[];
  toEmail: string;
  fromEmailConfigured: boolean;
  hostConfigured: boolean;
  portConfigured: boolean;
}

export interface EmailDeliveryResult {
  delivered: boolean;
  status: 'sent' | 'pending_smtp_config' | 'failed';
  detail: string;
  messageId?: string;
  toEmail: string;
}

const DEFAULT_BUSINESS_EMAIL = 'projects@flashsolar.in';
const DEFAULT_PORTAL_BASE_URL = 'https://flashsolar.in';

function escapeHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeaderValue(input: string): string {
  return String(input || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 180);
}

export function getSmtpConfigStatus(): SmtpConfigStatus {
  const host = (process.env.SMTP_HOST || '').trim();
  const port = (process.env.SMTP_PORT || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const password = (process.env.SMTP_PASSWORD || '').trim();
  const fromEmail = (process.env.SMTP_FROM_EMAIL || '').trim();
  const toEmail = (process.env.SMTP_TO_EMAIL || DEFAULT_BUSINESS_EMAIL).trim();

  const missingVars: string[] = [];
  if (!host) missingVars.push('SMTP_HOST');
  if (!port) missingVars.push('SMTP_PORT');
  if (!user) missingVars.push('SMTP_USER');
  if (!password) missingVars.push('SMTP_PASSWORD');
  if (!fromEmail) missingVars.push('SMTP_FROM_EMAIL');

  return {
    configured: missingVars.length === 0,
    missingVars,
    toEmail,
    fromEmailConfigured: Boolean(fromEmail),
    hostConfigured: Boolean(host),
    portConfigured: Boolean(port),
  };
}

function createTransporter() {
  const host = (process.env.SMTP_HOST || '').trim();
  const port = Number((process.env.SMTP_PORT || '').trim());
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASSWORD || '').trim();

  if (!host || !Number.isFinite(port) || port <= 0 || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

function buildManagerPortalLink(leadId: string): string {
  const rawBase = (process.env.APP_URL || DEFAULT_PORTAL_BASE_URL).trim().replace(/\/+$/, '');
  const safeBase = /^https?:\/\//i.test(rawBase) ? rawBase : DEFAULT_PORTAL_BASE_URL;
  return `${safeBase}/?portal=manager&module=visitor_analytics&lead=${encodeURIComponent(leadId)}`;
}

function formatSubmissionTimestamp(iso: string): string {
  try {
    const dt = new Date(iso);
    const ist = dt.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
    return `${ist} IST (${dt.toISOString()})`;
  } catch {
    return iso;
  }
}

export async function sendBusinessLeadNotification(
  payload: BusinessLeadEmailPayload
): Promise<EmailDeliveryResult> {
  const status = getSmtpConfigStatus();
  const toEmail = status.toEmail || DEFAULT_BUSINESS_EMAIL;

  if (!status.configured) {
    return {
      delivered: false,
      status: 'pending_smtp_config',
      toEmail,
      detail: `Email notification queued for ${toEmail}. Configure ${status.missingVars.join(', ')} on the server to activate live SMTP delivery.`,
    };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return {
      delivered: false,
      status: 'failed',
      toEmail,
      detail: 'Invalid SMTP_PORT or incomplete SMTP configuration.',
    };
  }

  const fromEmail = (process.env.SMTP_FROM_EMAIL || '').trim();
  const typeLabel = payload.enquiryType === 'quote' ? 'Quotation Request' : 'Contact Enquiry';
  const portalUrl = buildManagerPortalLink(payload.leadId);
  const formattedTime = formatSubmissionTimestamp(payload.submittedAt);

  const subject = sanitizeHeaderValue(
    `[Flash Solar] New ${typeLabel} — ${payload.customerName}${payload.companyName ? ` (${payload.companyName})` : ''}`
  );

  const textLines = [
    `FLASH SOLAR TECHNOLOGY PROJECTS PRIVATE LIMITED`,
    `New Website ${typeLabel}`,
    `================================================`,
    `Reference ID:      ${payload.leadId}`,
    `Enquiry Type:      ${typeLabel}`,
    `Submitted At:      ${formattedTime}`,
    ``,
    `CUSTOMER DETAILS`,
    `Customer Name:     ${payload.customerName}`,
    `Email Address:     ${payload.email}`,
    `Phone Number:      ${payload.phone}`,
    `Company Name:      ${payload.companyName || 'Not specified'}`,
    ``,
    `PROJECT REQUIREMENTS`,
    `Project Location:  ${payload.projectLocation || 'Not specified'}`,
    `Project Type:      ${payload.projectType || 'Not specified'}`,
    `Required Capacity: ${payload.requiredCapacity || 'Not specified'}`,
    ``,
    `MESSAGE / NOTES`,
    payload.message || 'No additional message provided.',
    ``,
    `VIEW IN MANAGER PORTAL`,
    portalUrl,
  ];

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background:#F7F7F5;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;">
    <tr>
      <td style="background:#0F172A;padding:20px 24px;border-bottom:3px solid #E9A923;">
        <div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#E9A923;font-weight:700;">
          Flash Solar Technology Projects Private Limited
        </div>
        <div style="font-size:20px;font-weight:700;color:#FFFFFF;margin-top:6px;">
          New ${escapeHtml(typeLabel)}
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        <p style="margin:0 0 16px 0;font-size:13px;color:#475569;">
          A new website enquiry has been recorded and assigned reference <strong>${escapeHtml(payload.leadId)}</strong>.
        </p>
        <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:13px;border:1px solid #E2E8F0;">
          <tr style="background:#F8FAFC;border-bottom:1px solid #E2E8F0;">
            <td style="width:36%;font-weight:700;color:#334155;">Enquiry Type</td>
            <td style="color:#0F172A;">${escapeHtml(typeLabel)}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Submission Date &amp; Time</td>
            <td style="color:#0F172A;">${escapeHtml(formattedTime)}</td>
          </tr>
          <tr style="background:#F8FAFC;border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Customer Name</td>
            <td style="color:#0F172A;">${escapeHtml(payload.customerName)}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Email Address</td>
            <td style="color:#0F172A;">${escapeHtml(payload.email)}</td>
          </tr>
          <tr style="background:#F8FAFC;border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Phone Number</td>
            <td style="color:#0F172A;">${escapeHtml(payload.phone)}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Company Name</td>
            <td style="color:#0F172A;">${escapeHtml(payload.companyName || 'Not specified')}</td>
          </tr>
          <tr style="background:#F8FAFC;border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Project Location</td>
            <td style="color:#0F172A;">${escapeHtml(payload.projectLocation || 'Not specified')}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Project Type</td>
            <td style="color:#0F172A;">${escapeHtml(payload.projectType || 'Not specified')}</td>
          </tr>
          <tr style="background:#F8FAFC;border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Required Capacity</td>
            <td style="color:#0F172A;">${escapeHtml(payload.requiredCapacity || 'Not specified')}</td>
          </tr>
          <tr>
            <td style="font-weight:700;color:#334155;vertical-align:top;">Message / Requirements</td>
            <td style="color:#0F172A;white-space:pre-wrap;">${escapeHtml(payload.message || 'No additional message provided.')}</td>
          </tr>
        </table>

        <div style="margin-top:24px;">
          <a href="${escapeHtml(portalUrl)}" style="display:inline-block;background:#0F172A;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:700;padding:12px 20px;border-bottom:2px solid #E9A923;">
            View Enquiry in Manager Portal &rarr;
          </a>
        </div>
        <p style="margin:16px 0 0 0;font-size:11px;color:#64748B;">
          Manager Portal Link: ${escapeHtml(portalUrl)}
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  try {
    const info = await transporter.sendMail({
      from: fromEmail,
      to: toEmail,
      replyTo: sanitizeHeaderValue(payload.email),
      subject,
      text: textLines.join('\n'),
      html,
    });

    return {
      delivered: true,
      status: 'sent',
      toEmail,
      messageId: info.messageId,
      detail: `Notification delivered to ${toEmail} (Message ID: ${info.messageId || 'ok'}).`,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'SMTP transport failure';
    console.error('[Flash Solar Email Adapter] Delivery failed:', errMsg);
    return {
      delivered: false,
      status: 'failed',
      toEmail,
      detail: `SMTP delivery failed: ${errMsg}`,
    };
  }
}

export async function sendTestBusinessEmail(requestedBy: string): Promise<EmailDeliveryResult> {
  const status = getSmtpConfigStatus();
  const toEmail = status.toEmail || DEFAULT_BUSINESS_EMAIL;

  if (!status.configured) {
    return {
      delivered: false,
      status: 'pending_smtp_config',
      toEmail,
      detail: `Cannot send test email: missing server environment variables (${status.missingVars.join(', ')}).`,
    };
  }

  const transporter = createTransporter();
  if (!transporter) {
    return {
      delivered: false,
      status: 'failed',
      toEmail,
      detail: 'Invalid SMTP_PORT or incomplete SMTP configuration.',
    };
  }

  try {
    await transporter.verify();
    const info = await transporter.sendMail({
      from: (process.env.SMTP_FROM_EMAIL || '').trim(),
      to: toEmail,
      subject: sanitizeHeaderValue('[Flash Solar] SMTP Configuration Verification Test'),
      text: [
        'Flash Solar Technology Projects Private Limited',
        'This is an automated SMTP configuration verification email triggered from the Manager Portal.',
        `Requested By: ${requestedBy}`,
        `Timestamp: ${formatSubmissionTimestamp(new Date().toISOString())}`,
        `Recipient: ${toEmail}`,
      ].join('\n'),
    });

    return {
      delivered: true,
      status: 'sent',
      toEmail,
      messageId: info.messageId,
      detail: `Test email successfully delivered to ${toEmail} (Message ID: ${info.messageId || 'ok'}).`,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'SMTP verification failed';
    return {
      delivered: false,
      status: 'failed',
      toEmail,
      detail: `SMTP test failed: ${errMsg}`,
    };
  }
}
