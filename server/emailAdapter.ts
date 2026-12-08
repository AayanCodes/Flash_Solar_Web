export interface BusinessLeadEmailPayload {
  leadId: string;
  enquiryType: 'quote' | 'contact';
  customerSegment?: 'Residential' | 'Commercial';
  customerName: string;
  email: string;
  phone: string;
  city?: string;
  companyName?: string;
  projectLocation?: string;
  projectType?: string;
  requiredCapacity?: string;
  sourcePage?: string;
  message: string;
  submittedAt: string;
}

export interface ResendQuotaSnapshot {
  dailySent: number;
  dailyLimit: number;
  monthlySent: number;
  monthlyLimit: number;
  dailyPercent: number;
  monthlyPercent: number;
  warningThresholdPercent: number;
  approachingQuota: boolean;
  quotaExceeded: boolean;
  dateKey: string;
  monthKey: string;
}

export interface EmailProviderConfigStatus {
  provider: 'resend';
  configured: boolean;
  missingVars: string[];
  toEmail: string;
  fromEmail: string;
  fromEmailConfigured: boolean;
  apiKeyConfigured: boolean;
  quota: ResendQuotaSnapshot;
}

export interface EmailDeliveryResult {
  delivered: boolean;
  status: 'sent' | 'pending_resend_config' | 'failed';
  detail: string;
  messageId?: string;
  toEmail: string;
  duplicateSuppressed?: boolean;
  quota: ResendQuotaSnapshot;
}

const DEFAULT_BUSINESS_EMAIL = 'projects@flashsolar.in';
const DEFAULT_PORTAL_BASE_URL = 'https://flashsolar.in';
const RESEND_API_URL = 'https://api.resend.com/emails';

// Resend Free Tier limits (100 emails/day, 3,000 emails/month) — never silently trigger paid overages
const RESEND_FREE_DAILY_LIMIT = Number(process.env.RESEND_DAILY_LIMIT || 100);
const RESEND_FREE_MONTHLY_LIMIT = Number(process.env.RESEND_MONTHLY_LIMIT || 3000);
const WARNING_THRESHOLD_PERCENT = 75;

// In-memory usage & duplicate-notification protection (resets cleanly by day/month)
interface UsageState {
  dateKey: string;
  monthKey: string;
  dailySent: number;
  monthlySent: number;
}

const usageState: UsageState = {
  dateKey: '',
  monthKey: '',
  dailySent: 0,
  monthlySent: 0,
};

// Track already-notified lead IDs (24-hour TTL) to guarantee strictly 1 email per genuine enquiry
const NOTIFIED_LEAD_TTL_MS = 24 * 60 * 60 * 1000;
const notifiedLeadIds = new Map<string, number>();

function syncUsageWindow(): void {
  const now = new Date();
  const dateKey = now.toISOString().slice(0, 10);
  const monthKey = now.toISOString().slice(0, 7);
  if (usageState.dateKey !== dateKey) {
    usageState.dateKey = dateKey;
    usageState.dailySent = 0;
  }
  if (usageState.monthKey !== monthKey) {
    usageState.monthKey = monthKey;
    usageState.monthlySent = 0;
  }
}

export function getResendQuotaSnapshot(): ResendQuotaSnapshot {
  syncUsageWindow();
  const dailyLimit = Math.max(1, Number.isFinite(RESEND_FREE_DAILY_LIMIT) ? RESEND_FREE_DAILY_LIMIT : 100);
  const monthlyLimit = Math.max(1, Number.isFinite(RESEND_FREE_MONTHLY_LIMIT) ? RESEND_FREE_MONTHLY_LIMIT : 3000);
  const dailyPercent = Math.min(100, Math.round((usageState.dailySent / dailyLimit) * 100));
  const monthlyPercent = Math.min(100, Math.round((usageState.monthlySent / monthlyLimit) * 100));
  const quotaExceeded = usageState.dailySent >= dailyLimit || usageState.monthlySent >= monthlyLimit;
  const approachingQuota =
    quotaExceeded || dailyPercent >= WARNING_THRESHOLD_PERCENT || monthlyPercent >= WARNING_THRESHOLD_PERCENT;

  return {
    dailySent: usageState.dailySent,
    dailyLimit,
    monthlySent: usageState.monthlySent,
    monthlyLimit,
    dailyPercent,
    monthlyPercent,
    warningThresholdPercent: WARNING_THRESHOLD_PERCENT,
    approachingQuota,
    quotaExceeded,
    dateKey: usageState.dateKey,
    monthKey: usageState.monthKey,
  };
}

function recordSuccessfulEmailSend(leadId?: string): void {
  syncUsageWindow();
  usageState.dailySent += 1;
  usageState.monthlySent += 1;
  if (leadId) {
    const now = Date.now();
    for (const [key, ts] of notifiedLeadIds.entries()) {
      if (now - ts > NOTIFIED_LEAD_TTL_MS) {
        notifiedLeadIds.delete(key);
      }
    }
    notifiedLeadIds.set(leadId, now);
  }
}

function hasLeadAlreadyBeenNotified(leadId: string): boolean {
  const ts = notifiedLeadIds.get(leadId);
  if (!ts) return false;
  if (Date.now() - ts > NOTIFIED_LEAD_TTL_MS) {
    notifiedLeadIds.delete(leadId);
    return false;
  }
  return true;
}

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

export function getResendConfigStatus(): EmailProviderConfigStatus {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const fromEmail = (process.env.RESEND_FROM_EMAIL || '').trim();
  const toEmail = (process.env.RESEND_TO_EMAIL || DEFAULT_BUSINESS_EMAIL).trim() || DEFAULT_BUSINESS_EMAIL;

  const missingVars: string[] = [];
  if (!apiKey) missingVars.push('RESEND_API_KEY');
  if (!fromEmail) missingVars.push('RESEND_FROM_EMAIL');

  return {
    provider: 'resend',
    configured: missingVars.length === 0,
    missingVars,
    toEmail,
    fromEmail: fromEmail || 'Not configured (set RESEND_FROM_EMAIL)',
    fromEmailConfigured: Boolean(fromEmail),
    apiKeyConfigured: Boolean(apiKey),
    quota: getResendQuotaSnapshot(),
  };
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
    return `${ist} IST`;
  } catch {
    return iso;
  }
}

async function dispatchViaResend(params: {
  from: string;
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
  idempotencyKey?: string;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    return { ok: false, error: 'RESEND_API_KEY is not configured.' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    };
    if (params.idempotencyKey) {
      headers['Idempotency-Key'] = params.idempotencyKey.slice(0, 128);
    }

    const response = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        from: params.from,
        to: [params.to],
        reply_to: params.replyTo || undefined,
        subject: params.subject,
        text: params.text,
        html: params.html,
      }),
    });

    const body = (await response.json().catch(() => null)) as { id?: string; message?: string; name?: string } | null;

    if (!response.ok) {
      const reason = body?.message || `Resend API responded with HTTP ${response.status}`;
      return { ok: false, error: reason };
    }

    return { ok: true, id: body?.id };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Resend API request failed';
    return { ok: false, error: msg };
  } finally {
    clearTimeout(timeout);
  }
}

export async function sendBusinessLeadNotification(
  payload: BusinessLeadEmailPayload
): Promise<EmailDeliveryResult> {
  const config = getResendConfigStatus();
  const toEmail = config.toEmail;

  // Prevent duplicate emails for the same saved lead ID
  if (hasLeadAlreadyBeenNotified(payload.leadId)) {
    return {
      delivered: false,
      status: 'sent',
      toEmail,
      duplicateSuppressed: true,
      detail: `Notification already sent for lead ${payload.leadId}; duplicate email suppressed.`,
      quota: getResendQuotaSnapshot(),
    };
  }

  if (!config.configured) {
    return {
      delivered: false,
      status: 'pending_resend_config',
      toEmail,
      detail: `Lead saved cleanly. Configure ${config.missingVars.join(', ')} on the server to activate Resend email delivery to ${toEmail}.`,
      quota: config.quota,
    };
  }

  // Free-tier safety cap: never silently exceed Resend free tier
  if (config.quota.quotaExceeded) {
    return {
      delivered: false,
      status: 'failed',
      toEmail,
      detail: `Resend free-tier cap reached (${config.quota.dailySent}/${config.quota.dailyLimit} today, ${config.quota.monthlySent}/${config.quota.monthlyLimit} this month). Lead is safely stored in Firestore; email paused to protect free tier.`,
      quota: config.quota,
    };
  }

  const fromEmail = (process.env.RESEND_FROM_EMAIL || '').trim();
  const typeLabel = payload.enquiryType === 'quote' ? 'Solar Quote Request' : 'Contact Enquiry';
  const segmentLabel = payload.customerSegment || 'Commercial';
  const locationLabel = payload.city || payload.projectLocation || 'Not specified';
  const portalUrl = buildManagerPortalLink(payload.leadId);
  const formattedTime = formatSubmissionTimestamp(payload.submittedAt);

  const subject = sanitizeHeaderValue(
    `[Flash Solar Lead] ${typeLabel} (${segmentLabel}) — ${payload.customerName}${payload.city ? ` · ${payload.city}` : ''}`
  );

  const textLines = [
    `FLASH SOLAR TECHNOLOGY PROJECTS PRIVATE LIMITED`,
    `New Website ${typeLabel}`,
    `================================================`,
    `Lead ID:           ${payload.leadId}`,
    `Enquiry Type:      ${typeLabel}`,
    `Segment:           ${segmentLabel}`,
    `Source Page:       ${payload.sourcePage || '/'}`,
    `Submitted At:      ${formattedTime}`,
    ``,
    `CUSTOMER DETAILS`,
    `Name:              ${payload.customerName}`,
    `Phone / WhatsApp:  ${payload.phone}`,
    `Email:             ${payload.email}`,
    `City / Location:   ${locationLabel}`,
    `Company:           ${payload.companyName || 'Not specified'}`,
    ``,
    `PROJECT DETAILS`,
    `Project Type:      ${payload.projectType || 'Not specified'}`,
    `Required Capacity: ${payload.requiredCapacity || 'Not specified'}`,
    ``,
    `MESSAGE`,
    payload.message || 'No additional message provided.',
    ``,
    `OPEN IN ADMIN LEAD DASHBOARD`,
    portalUrl,
  ];

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background:#F7F7F5;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:8px;overflow:hidden;">
    <tr>
      <td style="background:#20252B;padding:20px 24px;border-bottom:3px solid #E9A923;">
        <div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#E9A923;font-weight:700;">
          Flash Solar Technology Projects Private Limited
        </div>
        <div style="font-size:20px;font-weight:700;color:#FFFFFF;margin-top:6px;">
          New ${escapeHtml(typeLabel)} (${escapeHtml(segmentLabel)})
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;">
        <p style="margin:0 0 16px 0;font-size:13px;color:#475569;">
          A genuine customer enquiry has been saved to Firestore under Lead ID <strong>${escapeHtml(payload.leadId)}</strong>.
        </p>
        <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;font-size:13px;border:1px solid #E2E8F0;">
          <tr style="background:#F8FAFC;border-bottom:1px solid #E2E8F0;">
            <td style="width:36%;font-weight:700;color:#334155;">Lead ID</td>
            <td style="color:#0F172A;font-family:monospace;">${escapeHtml(payload.leadId)}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Enquiry Type / Segment</td>
            <td style="color:#0F172A;">${escapeHtml(typeLabel)} · ${escapeHtml(segmentLabel)}</td>
          </tr>
          <tr style="background:#F8FAFC;border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Submitted At</td>
            <td style="color:#0F172A;">${escapeHtml(formattedTime)}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Customer Name</td>
            <td style="color:#0F172A;font-weight:700;">${escapeHtml(payload.customerName)}</td>
          </tr>
          <tr style="background:#F8FAFC;border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Phone / WhatsApp</td>
            <td style="color:#0F172A;font-family:monospace;">${escapeHtml(payload.phone)}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Email Address</td>
            <td style="color:#0F172A;">${escapeHtml(payload.email)}</td>
          </tr>
          <tr style="background:#F8FAFC;border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">City / Location</td>
            <td style="color:#0F172A;">${escapeHtml(locationLabel)}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Company</td>
            <td style="color:#0F172A;">${escapeHtml(payload.companyName || 'Not specified')}</td>
          </tr>
          <tr style="background:#F8FAFC;border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Project Type &amp; Capacity</td>
            <td style="color:#0F172A;">${escapeHtml(payload.projectType || 'Not specified')}${payload.requiredCapacity ? ` (${escapeHtml(payload.requiredCapacity)})` : ''}</td>
          </tr>
          <tr style="border-bottom:1px solid #E2E8F0;">
            <td style="font-weight:700;color:#334155;">Source Page</td>
            <td style="color:#0F172A;font-family:monospace;">${escapeHtml(payload.sourcePage || '/')}</td>
          </tr>
          <tr>
            <td style="font-weight:700;color:#334155;vertical-align:top;">Message</td>
            <td style="color:#0F172A;white-space:pre-wrap;">${escapeHtml(payload.message || 'No additional message provided.')}</td>
          </tr>
        </table>

        <div style="margin-top:24px;">
          <a href="${escapeHtml(portalUrl)}" style="display:inline-block;background:#20252B;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:700;padding:12px 20px;border-bottom:2px solid #E9A923;border-radius:4px;">
            Open Lead in Admin Dashboard &rarr;
          </a>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const result = await dispatchViaResend({
    from: fromEmail,
    to: toEmail,
    replyTo: sanitizeHeaderValue(payload.email),
    subject,
    text: textLines.join('\n'),
    html,
    idempotencyKey: `lead-notify-${payload.leadId}`,
  });

  if (result.ok) {
    recordSuccessfulEmailSend(payload.leadId);
    return {
      delivered: true,
      status: 'sent',
      toEmail,
      messageId: result.id,
      detail: `Resend notification delivered to ${toEmail} (ID: ${result.id || 'ok'}).`,
      quota: getResendQuotaSnapshot(),
    };
  }

  console.error('[Flash Solar Resend Adapter] Delivery failed:', result.error);
  return {
    delivered: false,
    status: 'failed',
    toEmail,
    detail: `Resend delivery failed: ${result.error || 'Unknown API error'}`,
    quota: getResendQuotaSnapshot(),
  };
}

export async function sendTestBusinessEmail(requestedBy: string): Promise<EmailDeliveryResult> {
  const config = getResendConfigStatus();
  const toEmail = config.toEmail;

  if (!config.configured) {
    return {
      delivered: false,
      status: 'pending_resend_config',
      toEmail,
      detail: `Cannot send test email: missing server environment variables (${config.missingVars.join(', ')}).`,
      quota: config.quota,
    };
  }

  if (config.quota.quotaExceeded) {
    return {
      delivered: false,
      status: 'failed',
      toEmail,
      detail: `Resend free-tier quota limit reached (${config.quota.dailySent}/${config.quota.dailyLimit} today). Test email blocked to protect free tier.`,
      quota: config.quota,
    };
  }

  const fromEmail = (process.env.RESEND_FROM_EMAIL || '').trim();
  const timestamp = formatSubmissionTimestamp(new Date().toISOString());

  const result = await dispatchViaResend({
    from: fromEmail,
    to: toEmail,
    subject: sanitizeHeaderValue('[Flash Solar] Resend Email Configuration Test'),
    text: [
      'Flash Solar Technology Projects Private Limited',
      'This is an administrator-triggered Resend verification email from the Lead Management Dashboard.',
      `Verified Admin: ${requestedBy}`,
      `Timestamp: ${timestamp}`,
      `Recipient: ${toEmail}`,
    ].join('\n'),
    html: `<div style="font-family:Arial,sans-serif;padding:20px;color:#0F172A;">
      <h2 style="margin:0 0 8px 0;color:#20252B;">Flash Solar Resend Verification</h2>
      <p style="font-size:13px;color:#475569;">Server-side Resend email notifications are active and delivering to <strong>${escapeHtml(toEmail)}</strong>.</p>
      <p style="font-size:12px;color:#64748B;">Triggered by verified admin: ${escapeHtml(requestedBy)} at ${escapeHtml(timestamp)}</p>
    </div>`,
  });

  if (result.ok) {
    recordSuccessfulEmailSend();
    return {
      delivered: true,
      status: 'sent',
      toEmail,
      messageId: result.id,
      detail: `Test email successfully delivered via Resend to ${toEmail} (ID: ${result.id || 'ok'}).`,
      quota: getResendQuotaSnapshot(),
    };
  }

  return {
    delivered: false,
    status: 'failed',
    toEmail,
    detail: `Resend test failed: ${result.error || 'Unknown error'}`,
    quota: getResendQuotaSnapshot(),
  };
}
