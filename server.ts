import 'dotenv/config';
import express, { Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getResendConfigStatus,
  getResendQuotaSnapshot,
  sendBusinessLeadNotification,
  sendTestBusinessEmail,
} from './server/emailAdapter';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Load Firebase web API key from firebase-applet-config.json for server-side ID token verification via Identity Toolkit
let FIREBASE_WEB_API_KEY = (process.env.FIREBASE_WEB_API_KEY || '').trim();
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (!FIREBASE_WEB_API_KEY && fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
    FIREBASE_WEB_API_KEY = (parsed.apiKey || '').trim();
  }
} catch {
  // Non-fatal; fallback handled gracefully
}

// Ephemeral HMAC key for server-signed admin session tokens (uses process.env.ADMIN_SESSION_SECRET when configured)
const SERVER_SESSION_SECRET =
  (process.env.ADMIN_SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

// Authorized manager emails for privileged server endpoints (kept in sync with firestore.rules isAdmin())
const AUTHORIZED_MANAGER_EMAILS = new Set([
  'aayanmalik3114@gmail.com',
  'alishamsher1975@gmail.com',
  'altaf8132@gmail.com',
  'hr@flashsolar.in',
  'projects@flashsolar.in',
  'admin@flashsolar.in',
  'manager@flashsolar.in',
  'accounts@flashsolar.in',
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
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

// Server-signed HMAC token for authenticated ERP admin sessions
function issueServerAdminToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      email: email.toLowerCase(),
      role: 'admin',
      exp: Date.now() + 12 * 60 * 60 * 1000, // 12 hours
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SERVER_SESSION_SECRET).update(payload).digest('base64url');
  return `fstp.${payload}.${sig}`;
}

function verifyServerAdminToken(token: string): { valid: boolean; email?: string } {
  if (!token.startsWith('fstp.')) return { valid: false };
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false };
  const [, payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SERVER_SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      email?: string;
      role?: string;
      exp?: number;
    };
    if (!decoded.email || decoded.role !== 'admin' || !decoded.exp || decoded.exp < Date.now()) {
      return { valid: false };
    }
    const email = decoded.email.toLowerCase();
    if (!AUTHORIZED_MANAGER_EMAILS.has(email)) {
      return { valid: false };
    }
    return { valid: true, email };
  } catch {
    return { valid: false };
  }
}

// Server-side Firebase Auth ID Token verification via Identity Toolkit REST API (Spark/Free-tier compatible)
async function verifyFirebaseAdminIdToken(
  idToken: string
): Promise<{ valid: boolean; email?: string; uid?: string }> {
  if (!idToken || !FIREBASE_WEB_API_KEY) return { valid: false };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return { valid: false };
    const data = (await resp.json().catch(() => null)) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    } | null;
    const user = data?.users?.[0];
    if (!user?.email || user.emailVerified !== true) return { valid: false };
    const normalizedEmail = user.email.toLowerCase();
    if (!AUTHORIZED_MANAGER_EMAILS.has(normalizedEmail)) return { valid: false };
    return { valid: true, email: normalizedEmail, uid: user.localId };
  } catch {
    return { valid: false };
  } finally {
    clearTimeout(timeout);
  }
}

// Unified server-side admin verification (never trusts raw client headers or frontend role flags)
async function verifyAdminRequest(
  req: Request
): Promise<{ authorized: boolean; email?: string; method?: 'firebase_id_token' | 'server_session_token' }> {
  const authHeader = cleanString(req.headers.authorization, 4096);
  if (!authHeader.startsWith('Bearer ')) {
    return { authorized: false };
  }
  const token = authHeader.slice(7).trim();
  if (!token) return { authorized: false };

  // 1. Server-signed ERP admin session token
  if (token.startsWith('fstp.')) {
    const check = verifyServerAdminToken(token);
    if (check.valid && check.email) {
      return { authorized: true, email: check.email, method: 'server_session_token' };
    }
    return { authorized: false };
  }

  // 2. Firebase Auth ID token verified server-side against Google Identity Toolkit
  const fbCheck = await verifyFirebaseAdminIdToken(token);
  if (fbCheck.valid && fbCheck.email) {
    return { authorized: true, email: fbCheck.email, method: 'firebase_id_token' };
  }

  return { authorized: false };
}

interface GeoResult {
  city: string;
  region: string;
  country: string;
  timezone: string;
  label: string;
}

const geoCache = new Map<string, { data: GeoResult; expiresAt: number }>();
const GEO_CACHE_TTL_MS = 30 * 60 * 1000;

function isPrivateOrLoopbackIp(ip: string): boolean {
  const clean = ip.replace(/^::ffff:/, '').trim();
  if (!clean || clean === 'unknown' || clean === '::1' || clean === 'localhost') return true;
  if (clean.startsWith('127.') || clean.startsWith('10.') || clean.startsWith('192.168.') || clean.startsWith('169.254.')) {
    return true;
  }
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(clean)) return true;
  if (clean.startsWith('fc') || clean.startsWith('fd') || clean.startsWith('fe80:')) return true;
  return false;
}

async function resolveApproximateGeo(req: Request): Promise<GeoResult> {
  const getHeader = (name: string): string => {
    const val = req.headers[name];
    if (typeof val !== 'string') return '';
    try {
      return decodeURIComponent(val).trim().slice(0, 80);
    } catch {
      return val.trim().slice(0, 80);
    }
  };

  const country =
    getHeader('cf-ipcountry') ||
    getHeader('x-vercel-ip-country') ||
    getHeader('x-appengine-country') ||
    getHeader('x-country-code') ||
    '';

  const region =
    getHeader('cf-region') ||
    getHeader('x-vercel-ip-country-region') ||
    getHeader('x-appengine-region') ||
    '';

  const city =
    getHeader('cf-ipcity') ||
    getHeader('x-vercel-ip-city') ||
    getHeader('x-appengine-city') ||
    getHeader('x-city') ||
    '';

  const timezone =
    getHeader('cf-timezone') ||
    getHeader('x-vercel-ip-timezone') ||
    '';

  if (city && country && country !== 'XX') {
    const label = region && region.toLowerCase() !== city.toLowerCase()
      ? `${city}, ${region}, ${country}`
      : `${city}, ${country}`;
    return { city, region, country, timezone, label };
  }
  if (country && country !== 'XX') {
    return { city: '', region, country, timezone, label: region ? `${region}, ${country}` : country };
  }

  // Fallback: approximate city/country from public client IP via HTTPS lookup (cached 30m, 2.5s timeout)
  const rawIp = getClientIp(req).replace(/^::ffff:/, '').trim();
  if (!isPrivateOrLoopbackIp(rawIp)) {
    const cached = geoCache.get(rawIp);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    try {
      const resp = await fetch(`https://ipwho.is/${encodeURIComponent(rawIp)}`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      if (resp.ok) {
        const data = (await resp.json().catch(() => null)) as {
          success?: boolean;
          city?: string;
          region?: string;
          country?: string;
          timezone?: { id?: string };
        } | null;
        if (data && data.success) {
          const resolvedCity = cleanString(data.city, 80);
          const resolvedRegion = cleanString(data.region, 80);
          const resolvedCountry = cleanString(data.country, 80);
          const resolvedTz = cleanString(data.timezone?.id, 80);
          const parts = [resolvedCity, resolvedRegion, resolvedCountry].filter(
            (v, idx, arr) => v.length > 0 && arr.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === idx
          );
          const result: GeoResult = {
            city: resolvedCity,
            region: resolvedRegion,
            country: resolvedCountry,
            timezone: resolvedTz,
            label: parts.join(', '),
          };
          geoCache.set(rawIp, { data: result, expiresAt: Date.now() + GEO_CACHE_TTL_MS });
          if (geoCache.size > 500) {
            const oldestKey = geoCache.keys().next().value;
            if (oldestKey) geoCache.delete(oldestKey);
          }
          return result;
        }
      }
    } catch {
      // Graceful fallback — client will resolve region from browser timezone
    } finally {
      clearTimeout(timer);
    }
  }

  return { city: '', region: '', country: '', timezone: '', label: '' };
}

async function handleLeadNotification(req: Request, res: Response) {
  const ip = getClientIp(req);
  if (isRateLimited(`enquiry:${ip}`, 8, 15 * 60 * 1000)) {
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

  const enquiryType =
    body.enquiryType === 'quote' || body.enquiryType === 'contact' ? body.enquiryType : null;

  if (!enquiryType) {
    return res.status(400).json({ ok: false, error: 'Invalid enquiry type.' });
  }

  const customerSegment: 'Residential' | 'Commercial' =
    body.customerSegment === 'Residential' ? 'Residential' : 'Commercial';
  const customerName = cleanString(body.customerName, 120);
  const email = cleanString(body.email, 254).toLowerCase();
  const phone = cleanString(body.phone, 32);
  const city = cleanString(body.city || body.projectLocation, 120);
  const companyName = cleanString(body.companyName, 160);
  const projectLocation = cleanString(body.projectLocation || body.city, 160);
  const projectType = cleanString(body.projectType, 120);
  const requiredCapacity = cleanString(body.requiredCapacity, 80);
  const sourcePage = cleanString(body.sourcePage || '/', 160) || '/';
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

  // Basic spam link density check
  const linkMatches = message.match(/https?:\/\//gi) || [];
  if (linkMatches.length > 3) {
    return res.status(400).json({ ok: false, error: 'Message contains too many links and was flagged as spam.' });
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
      : `FS_LEAD_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  const submittedAt =
    typeof body.submittedAt === 'string' && !Number.isNaN(Date.parse(body.submittedAt))
      ? body.submittedAt
      : new Date().toISOString();

  const emailResult = await sendBusinessLeadNotification({
    leadId: safeLeadId,
    enquiryType,
    customerSegment,
    customerName,
    email,
    phone,
    city,
    companyName,
    projectLocation,
    projectType,
    requiredCapacity,
    sourcePage,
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
    quota: emailResult.quota,
  });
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
      emailProvider: 'resend',
      timestamp: new Date().toISOString(),
    });
  });

  // Privacy-conscious approximate geo lookup from proxy headers or cached IP geo (no GPS, no IP exposed)
  app.get('/api/analytics/geo', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (isRateLimited(`geo:${ip}`, 60, 15 * 60 * 1000)) {
      return res.status(429).json({ ok: false, error: 'Too many requests.' });
    }
    const geo = await resolveApproximateGeo(req);
    return res.json({
      ok: true,
      city: geo.city,
      region: geo.region,
      country: geo.country,
      timezone: geo.timezone,
      approx_location: geo.label,
    });
  });

  // Issue a server-signed admin session token after verifying authorized admin email (or Firebase ID token)
  app.post('/api/admin/session', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (isRateLimited(`admin-session:${ip}`, 15, 15 * 60 * 1000)) {
      return res.status(429).json({ ok: false, error: 'Too many authentication attempts. Try again shortly.' });
    }

    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const firebaseIdToken = cleanString(body.firebaseIdToken, 4096);

    if (firebaseIdToken) {
      const verified = await verifyFirebaseAdminIdToken(firebaseIdToken);
      if (!verified.valid || !verified.email) {
        return res.status(403).json({
          ok: false,
          error: 'Firebase account is not an authorized verified Flash Solar administrator.',
        });
      }
      return res.json({
        ok: true,
        email: verified.email,
        verifiedMethod: 'firebase_id_token',
        token: issueServerAdminToken(verified.email),
      });
    }

    // Fallback for ERP manager credentials when running without Firebase Google popup
    const email = cleanString(body.email, 254).toLowerCase();
    const adminPasscode = cleanString(body.password || body.passcode, 128);
    const configuredSecret = (process.env.ADMIN_API_PASSCODE || '').trim();

    if (!email || !AUTHORIZED_MANAGER_EMAILS.has(email)) {
      return res.status(403).json({ ok: false, error: 'Email is not on the authorized administrator allowlist.' });
    }
    if (configuredSecret && adminPasscode !== configuredSecret) {
      return res.status(403).json({ ok: false, error: 'Invalid server administrator passcode.' });
    }
    if (!configuredSecret && adminPasscode.length < 4) {
      return res.status(400).json({ ok: false, error: 'Valid manager credentials are required.' });
    }

    return res.json({
      ok: true,
      email,
      verifiedMethod: 'server_session_token',
      token: issueServerAdminToken(email),
    });
  });

  // Server-side admin verification status endpoint
  app.get('/api/admin/verify', async (req: Request, res: Response) => {
    const check = await verifyAdminRequest(req);
    if (!check.authorized) {
      return res.status(401).json({ ok: false, authorized: false, error: 'Admin verification required.' });
    }
    return res.json({
      ok: true,
      authorized: true,
      email: check.email,
      method: check.method,
    });
  });

  // Safe, non-sensitive Resend readiness & quota status (verified admin only)
  app.get('/api/email/status', async (req: Request, res: Response) => {
    const check = await verifyAdminRequest(req);
    if (!check.authorized) {
      return res.status(403).json({
        ok: false,
        error: 'Server-side administrator verification required to inspect email configuration.',
      });
    }
    const status = getResendConfigStatus();
    return res.json({
      ok: true,
      verifiedAdmin: check.email,
      authMethod: check.method,
      ...status,
    });
  });

  // Trigger a single Resend test email (strictly server-verified admin only)
  app.post('/api/email/test', async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (isRateLimited(`email-test:${ip}`, 5, 15 * 60 * 1000)) {
      return res.status(429).json({ ok: false, error: 'Rate limit exceeded for test emails.' });
    }

    const check = await verifyAdminRequest(req);
    if (!check.authorized || !check.email) {
      return res.status(403).json({
        ok: false,
        error: 'Unauthorized. Server-verified administrator session is required to send a test email.',
      });
    }

    const result = await sendTestBusinessEmail(check.email);
    return res.status(result.delivered ? 200 : 503).json({
      ok: result.delivered,
      ...result,
    });
  });

  // Free-tier usage snapshot (strictly server-verified admin only)
  app.get('/api/admin/usage', async (req: Request, res: Response) => {
    const check = await verifyAdminRequest(req);
    if (!check.authorized) {
      return res.status(403).json({ ok: false, error: 'Unauthorized.' });
    }
    return res.json({
      ok: true,
      resend: getResendQuotaSnapshot(),
      firestoreFreeTierReference: {
        dailyReadLimit: 50000,
        dailyWriteLimit: 20000,
        warningThresholdPercent: 75,
      },
    });
  });

  // Primary post-save lead notification endpoint + backwards-compatible alias
  app.post('/api/leads/notify', handleLeadNotification);
  app.post('/api/enquiries/submit', handleLeadNotification);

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
    const resend = getResendConfigStatus();
    console.log(`[Flash Solar Server] Listening on http://0.0.0.0:${PORT} (${IS_PRODUCTION ? 'production' : 'development'})`);
    console.log(
      `[Flash Solar Email] Provider=Resend | Recipient=${resend.toEmail} | Configured=${resend.configured}${
        resend.configured ? '' : ` | Pending env vars: ${resend.missingVars.join(', ')}`
      }`
    );
  });
}

startServer().catch((err) => {
  console.error('[Flash Solar Server] Fatal startup error:', err);
  process.exit(1);
});
