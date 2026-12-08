import 'dotenv/config';
import express, { Request, Response } from 'express';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getSmtpConfigStatus,
  sendBusinessLeadNotification,
  sendTestBusinessEmail,
} from './server/emailAdapter';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Authorized manager emails for privileged server endpoints (e.g., SMTP test)
const AUTHORIZED_MANAGER_EMAILS = new Set([
  'aayanmalik3114@gmail.com',
  'alishamsher1975@gmail.com',
  'altaf8132@gmail.com',
  'hr@flashsolar.in',
  'projects@flashsolar.in',
  'admin@flashsolar.in',
]);

// Sliding-window in-memory rate limiter (no external dependency required)
interface RateBucket {
  timestamps: number[];
}
const rateBuckets = new Map<string, RateBucket>();

function isRateLimited(bucketKey: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const existing = rateBuckets.get(bucketKey) || { timestamps: [] };
  existing.timestamps = existing.timestamps.filter((ts) => now - ts < windowMs);
  if (existing.timestamps.length >= maxRequests) {
    rateBuckets.set(bucketKey, existing);
    return true;
  }
  existing.timestamps.push(now);
  rateBuckets.set(bucketKey, existing);
  return false;
}

// Duplicate enquiry suppression store (10-minute TTL)
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
const recentSubmissionHashes = new Map<string, number>();

function checkAndRecordDuplicate(hash: string): boolean {
  const now = Date.now();
  // Prune expired entries
  for (const [k, ts] of recentSubmissionHashes.entries()) {
    if (now - ts > DUPLICATE_WINDOW_MS) {
      recentSubmissionHashes.delete(k);
    }
  }
  if (recentSubmissionHashes.has(hash)) {
    return true;
  }
  recentSubmissionHashes.set(hash, now);
  return false;
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

function extractApproximateGeo(req: Request): { city: string; country: string; label: string } {
  const getHeader = (name: string): string => {
    const val = req.headers[name];
    return typeof val === 'string' ? decodeURIComponent(val).trim().slice(0, 80) : '';
  };

  const country =
    getHeader('cf-ipcountry') ||
    getHeader('x-vercel-ip-country') ||
    getHeader('x-appengine-country') ||
    getHeader('x-country-code') ||
    '';

  const city =
    getHeader('cf-ipcity') ||
    getHeader('x-vercel-ip-city') ||
    getHeader('x-appengine-city') ||
    getHeader('x-city') ||
    '';

  if (city && country && country !== 'XX') {
    return { city, country, label: `${city}, ${country}` };
  }
  if (country && country !== 'XX') {
    return { city: '', country, label: country };
  }
  return { city: '', country: '', label: 'Unavailable' };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'flash-solar-api',
      timestamp: new Date().toISOString(),
    });
  });

  // Privacy-conscious approximate geo lookup from proxy headers only (no GPS, no IP exposed)
  app.get('/api/analytics/geo', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (isRateLimited(`geo:${ip}`, 60, 15 * 60 * 1000)) {
      return res.status(429).json({ ok: false, error: 'Too many requests.' });
    }
    const geo = extractApproximateGeo(req);
    return res.json({
      ok: true,
      city: geo.city,
      country: geo.country,
      approx_location: geo.label,
    });
  });

  // Safe, non-sensitive SMTP readiness status for Manager Portal
  app.get('/api/email/status', (_req: Request, res: Response) => {
    const status = getSmtpConfigStatus();
    return res.json({
      ok: true,
      ...status,
    });
  });

  // Trigger a real SMTP test email (only when SMTP is configured & manager header is authorized)
  app.post('/api/email/test', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (isRateLimited(`email-test:${ip}`, 5, 15 * 60 * 1000)) {
      return res.status(429).json({ ok: false, error: 'Rate limit exceeded for test emails.' });
    }

    const managerEmail = cleanString(req.headers['x-manager-email'], 254).toLowerCase();
    if (!managerEmail || !AUTHORIZED_MANAGER_EMAILS.has(managerEmail)) {
      return res.status(403).json({
        ok: false,
        error: 'Unauthorized. Manager privileges are required to send a test email.',
      });
    }

    const result = await sendTestBusinessEmail(managerEmail);
    return res.status(result.delivered ? 200 : 503).json({
      ok: result.delivered,
      ...result,
    });
  });

  // Unified validated enquiry submission endpoint (Quote Request & Contact Enquiry)
  app.post('/api/enquiries/submit', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (isRateLimited(`enquiry:${ip}`, 10, 15 * 60 * 1000)) {
      return res.status(429).json({
        ok: false,
        error: 'Too many submissions from your network. Please wait a few minutes before trying again.',
      });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};

    // Honeypot anti-spam trap (must remain empty)
    const honeypot = cleanString(body.website_url || body.company_fax, 200);
    if (honeypot.length > 0) {
      return res.status(400).json({
        ok: false,
        error: 'Automated submission rejected.',
      });
    }

    // Minimum human interaction timing check (reject < 700ms bot posts)
    if (typeof body.formLoadedAt === 'number' && Number.isFinite(body.formLoadedAt)) {
      const elapsedMs = Date.now() - body.formLoadedAt;
      if (elapsedMs >= 0 && elapsedMs < 700) {
        return res.status(400).json({
          ok: false,
          error: 'Submission occurred too quickly. Please review your details and submit again.',
        });
      }
    }

    const enquiryType = body.enquiryType === 'quote' || body.enquiryType === 'contact'
      ? body.enquiryType
      : null;

    if (!enquiryType) {
      return res.status(400).json({ ok: false, error: 'Invalid enquiry type.' });
    }

    const customerName = cleanString(body.customerName, 120);
    const email = cleanString(body.email, 254).toLowerCase();
    const phone = cleanString(body.phone, 32);
    const companyName = cleanString(body.companyName, 160);
    const projectLocation = cleanString(body.projectLocation, 160);
    const projectType = cleanString(body.projectType, 120);
    const requiredCapacity = cleanString(body.requiredCapacity, 80);
    const message = cleanString(body.message, 2000);
    const providedLeadId = cleanString(body.leadId, 64);

    if (customerName.length < 2) {
      return res.status(400).json({ ok: false, error: 'Please provide your full name.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ ok: false, error: 'Please provide a valid email address.' });
    }
    if (!isValidPhone(phone)) {
      return res.status(400).json({ ok: false, error: 'Please provide a valid phone number.' });
    }
    if (enquiryType === 'contact' && message.length < 5) {
      return res.status(400).json({ ok: false, error: 'Please enter a brief message describing your enquiry.' });
    }

    // Duplicate submission protection (10-minute window)
    const dedupSource = `${enquiryType}|${email}|${phone.replace(/\D/g, '')}|${requiredCapacity.toLowerCase()}|${message.toLowerCase().slice(0, 200)}`;
    const dedupHash = crypto.createHash('sha256').update(dedupSource).digest('hex').slice(0, 32);

    if (checkAndRecordDuplicate(dedupHash)) {
      return res.status(409).json({
        ok: false,
        duplicate: true,
        error: 'This enquiry was already submitted moments ago. Our team has received your details.',
      });
    }

    const safeLeadId =
      providedLeadId && /^[a-zA-Z0-9_-]{6,64}$/.test(providedLeadId)
        ? providedLeadId
        : `lead_${enquiryType}_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

    const submittedAt = new Date().toISOString();

    const emailResult = await sendBusinessLeadNotification({
      leadId: safeLeadId,
      enquiryType,
      customerName,
      email,
      phone,
      companyName,
      projectLocation,
      projectType,
      requiredCapacity,
      message,
      submittedAt,
    });

    return res.status(201).json({
      ok: true,
      leadId: safeLeadId,
      dedupHash,
      submittedAt,
      emailNotificationStatus: emailResult.status,
      emailNotificationDetail: emailResult.detail,
      notificationRecipient: emailResult.toEmail,
    });
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    const smtp = getSmtpConfigStatus();
    console.log(`[Flash Solar Server] Listening on http://0.0.0.0:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`);
    console.log(
      `[Flash Solar Email] Recipient=${smtp.toEmail} | Configured=${smtp.configured}${
        smtp.configured ? '' : ` | Pending env vars: ${smtp.missingVars.join(', ')}`
      }`
    );
  });
}

startServer().catch((err) => {
  console.error('[Flash Solar Server] Fatal startup error:', err);
  process.exit(1);
});
