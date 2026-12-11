import { db, normalizeLeadSegment } from './db';
import { auth } from '../firebase/config';
import {
  AnalyticsEventType,
  DeviceCategory,
  EmailNotificationStatus,
  LeadEnquiryType,
  LeadRecord,
  LeadSegment,
  PageViewRecord,
  VisitorSession
} from '../types';

const VISITOR_ID_KEY = 'fstp_anon_visitor_id';
const SESSION_ID_KEY = 'fstp_anon_session_id';
const VISITED_BEFORE_KEY = 'fstp_anon_visited_before';
const CONSENT_KEY = 'fstp_analytics_consent';

const PAGE_TITLES: Record<string, string> = {
  home: 'Home — Flash Solar Industrial EPC',
  about: 'About Flash Solar Technology Projects',
  services: 'Industrial Solar EPC Services',
  projects: 'Flagship Solar Projects Portfolio',
  clients: 'Valued Industrial Clients',
  gallery: 'Project Gallery & Site Photos',
  careers: 'Careers & Engineering Divisions',
  contact: 'Contact Flash Solar Desk'
};

interface ActiveTrackerState {
  visitorId: string;
  sessionId: string;
  startedAtMs: number;
  pagesVisited: string[];
  pageCount: number;
  currentPageViewId: string | null;
  currentPageEnteredAtMs: number;
  approxLocation: string;
  city: string;
  country: string;
  timezone: string;
  screenResolution: string;
  language: string;
  deviceCategory: DeviceCategory;
  browser: string;
  os: string;
  referrer: string;
  isReturning: boolean;
  initialized: boolean;
  geoFetched: boolean;
}

const state: ActiveTrackerState = {
  visitorId: '',
  sessionId: '',
  startedAtMs: Date.now(),
  pagesVisited: [],
  pageCount: 0,
  currentPageViewId: null,
  currentPageEnteredAtMs: Date.now(),
  approxLocation: '',
  city: '',
  country: '',
  timezone: '',
  screenResolution: '',
  language: '',
  deviceCategory: 'desktop',
  browser: 'Unknown',
  os: 'Unknown',
  referrer: 'Direct Visit',
  isReturning: false,
  initialized: false,
  geoFetched: false
};

function generateId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now()}_${rand}`;
}

function generateCompactVisitorId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(10);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length; i++) {
      code += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < 10; i++) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return `VIS_${code}`;
}

function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
}

function detectScreenResolution(): string {
  if (typeof window === 'undefined') return '';
  const w = Math.round(window.innerWidth || window.screen?.width || 0);
  const h = Math.round(window.innerHeight || window.screen?.height || 0);
  return w > 0 && h > 0 ? `${w}×${h}` : '';
}

function detectLanguage(): string {
  if (typeof navigator === 'undefined') return '';
  return (navigator.language || (Array.isArray(navigator.languages) ? navigator.languages[0] : '') || '').slice(0, 32);
}

export function deriveLocationFromTimezone(tz: string): { city: string; country: string; label: string } {
  const clean = (tz || '').trim();
  if (!clean) return { city: '', country: '', label: '' };
  const exactMap: Record<string, { city: string; country: string; label: string }> = {
    'Asia/Calcutta': { city: '', country: 'India', label: 'India (IST)' },
    'Asia/Kolkata': { city: '', country: 'India', label: 'India (IST)' },
    'Asia/Dubai': { city: 'Dubai', country: 'UAE', label: 'Dubai, UAE' },
    'Asia/Riyadh': { city: 'Riyadh', country: 'Saudi Arabia', label: 'Riyadh, Saudi Arabia' },
    'Asia/Singapore': { city: 'Singapore', country: 'Singapore', label: 'Singapore' },
    'Asia/Dhaka': { city: 'Dhaka', country: 'Bangladesh', label: 'Dhaka, Bangladesh' },
    'Asia/Kathmandu': { city: 'Kathmandu', country: 'Nepal', label: 'Kathmandu, Nepal' },
    'Asia/Colombo': { city: 'Colombo', country: 'Sri Lanka', label: 'Colombo, Sri Lanka' },
    'Europe/London': { city: 'London', country: 'UK', label: 'London, UK' },
    'Europe/Berlin': { city: 'Berlin', country: 'Germany', label: 'Berlin, Germany' },
    'America/New_York': { city: 'New York', country: 'USA', label: 'New York, USA' },
    'America/Los_Angeles': { city: 'Los Angeles', country: 'USA', label: 'Los Angeles, USA' },
    'America/Chicago': { city: 'Chicago', country: 'USA', label: 'Chicago, USA' },
    'Australia/Sydney': { city: 'Sydney', country: 'Australia', label: 'Sydney, Australia' }
  };
  if (exactMap[clean]) return exactMap[clean];

  const parts = clean.split('/');
  if (parts.length >= 2) {
    const cityPart = parts[parts.length - 1].replace(/_/g, ' ');
    const continent = parts[0].replace(/_/g, ' ');
    return { city: cityPart, country: continent, label: `${cityPart} (${continent})` };
  }
  return { city: '', country: '', label: clean };
}

function detectDeviceCategory(): DeviceCategory {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  const width = typeof window !== 'undefined' ? window.innerWidth : 1280;
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (width >= 640 && width < 1024 && /Mobile|Android/i.test(ua))) {
    return 'tablet';
  }
  if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) || width < 640) {
    return 'mobile';
  }
  return 'desktop';
}

function detectBrowser(): string {
  if (typeof navigator === 'undefined') return 'Unknown';
  const ua = navigator.userAgent || '';
  if (/Edg\//i.test(ua)) return 'Microsoft Edge';
  if (/OPR\/|Opera/i.test(ua)) return 'Opera';
  if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return 'Google Chrome';
  if (/Firefox\//i.test(ua)) return 'Mozilla Firefox';
  if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return 'Apple Safari';
  return 'Web Browser';
}

function detectOS(): string {
  if (typeof navigator === 'undefined') return 'Unknown';
  const ua = navigator.userAgent || '';
  if (/Windows NT/i.test(ua)) return 'Windows';
  if (/Android/i.test(ua)) return 'Android';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Other OS';
}

function getSafeReferrer(): string {
  if (typeof document === 'undefined' || !document.referrer) return 'Direct Visit';
  try {
    const refUrl = new URL(document.referrer);
    if (typeof window !== 'undefined' && refUrl.hostname === window.location.hostname) {
      return 'Direct Visit';
    }
    return refUrl.hostname.replace(/^www\./i, '').slice(0, 200) || 'Direct Visit';
  } catch {
    return 'Direct Visit';
  }
}

function isDoNotTrackEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  return navigator.doNotTrack === '1' || (window as unknown as { doNotTrack?: string }).doNotTrack === '1';
}

function getOrCreateAnonymousIds(): { visitorId: string; sessionId: string; isReturning: boolean } {
  if (typeof window === 'undefined') {
    return { visitorId: 'VIS_SSR0000000', sessionId: 'sess_ssr', isReturning: false };
  }

  let visitorId = localStorage.getItem(VISITOR_ID_KEY);
  const visitedBefore = localStorage.getItem(VISITED_BEFORE_KEY) === '1';
  let isReturning = visitedBefore;

  if (!visitorId) {
    visitorId = generateCompactVisitorId();
    localStorage.setItem(VISITOR_ID_KEY, visitorId);
    isReturning = false;
  }

  let sessionId = sessionStorage.getItem(SESSION_ID_KEY);
  if (!sessionId) {
    sessionId = generateId('sess');
    sessionStorage.setItem(SESSION_ID_KEY, sessionId);
    if (visitedBefore) {
      isReturning = true;
    }
    localStorage.setItem(VISITED_BEFORE_KEY, '1');
  }

  return { visitorId, sessionId, isReturning };
}

function buildCurrentSessionPayload(): VisitorSession {
  const nowIso = new Date().toISOString();
  const durationSeconds = Math.max(0, Math.min(86400, Math.round((Date.now() - state.startedAtMs) / 1000)));
  const currentScreen = detectScreenResolution() || state.screenResolution;
  if (currentScreen) state.screenResolution = currentScreen;

  const tzFallback = deriveLocationFromTimezone(state.timezone);
  const resolvedApprox = state.approxLocation || tzFallback.label || state.timezone || 'Local Session';

  return {
    id: state.sessionId,
    visitor_id: state.visitorId,
    first_visit_at: new Date(state.startedAtMs).toISOString(),
    last_visit_at: nowIso,
    approx_location: resolvedApprox,
    city: state.city || tzFallback.city,
    country: state.country || tzFallback.country,
    timezone: state.timezone || undefined,
    screen_resolution: state.screenResolution || undefined,
    language: state.language || undefined,
    device_category: state.deviceCategory,
    browser: state.browser,
    os: state.os,
    referrer: state.referrer,
    pages_visited: [...state.pagesVisited],
    page_count: state.pageCount,
    duration_seconds: durationSeconds,
    is_returning: state.isReturning,
    consent_granted: localStorage.getItem(CONSENT_KEY) !== 'denied'
  };
}

async function fetchApproximateGeoOnce(): Promise<void> {
  if (state.geoFetched || typeof fetch === 'undefined') return;
  state.geoFetched = true;
  try {
    // Privacy-safe server approximate geo (proxy headers / cached IP geo) — never requests GPS
    const res = await fetch('/api/analytics/geo', { method: 'GET' });
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.ok) {
      const serverCity = typeof data.city === 'string' ? data.city.trim().slice(0, 80) : '';
      const serverCountry = typeof data.country === 'string' ? data.country.trim().slice(0, 80) : '';
      const serverTz = typeof data.timezone === 'string' ? data.timezone.trim().slice(0, 80) : '';
      const serverApprox = typeof data.approx_location === 'string' ? data.approx_location.trim().slice(0, 160) : '';

      if (serverCity) state.city = serverCity;
      if (serverCountry) state.country = serverCountry;
      if (serverTz && !state.timezone) state.timezone = serverTz;
      if (
        serverApprox &&
        serverApprox.toLowerCase() !== 'unavailable' &&
        serverApprox.toLowerCase() !== 'approximate location unavailable'
      ) {
        state.approxLocation = serverApprox;
      }
      if (state.initialized) {
        db.upsertVisitorSession(buildCurrentSessionPayload());
      }
    }
  } catch {
    // Graceful fallback: timezone-derived location is already populated
  }
}

export const visitorAnalytics = {
  getVisitorId(): string {
    if (!state.initialized) {
      this.initSession();
    }
    return state.visitorId;
  },

  getSessionId(): string {
    if (!state.initialized) {
      this.initSession();
    }
    return state.sessionId;
  },

  initSession(): void {
    if (typeof window === 'undefined' || state.initialized) return;
    if (isDoNotTrackEnabled()) return;

    const ids = getOrCreateAnonymousIds();
    state.visitorId = ids.visitorId;
    state.sessionId = ids.sessionId;
    state.isReturning = ids.isReturning;
    state.startedAtMs = Date.now();
    state.deviceCategory = detectDeviceCategory();
    state.browser = detectBrowser();
    state.os = detectOS();
    state.referrer = getSafeReferrer();
    state.timezone = detectTimezone();
    state.screenResolution = detectScreenResolution();
    state.language = detectLanguage();
    const tzFallback = deriveLocationFromTimezone(state.timezone);
    state.city = tzFallback.city;
    state.country = tzFallback.country;
    state.approxLocation = tzFallback.label;
    state.initialized = true;

    db.upsertVisitorSession(buildCurrentSessionPayload());
    void fetchApproximateGeoOnce();
  },

  flushCurrentPageEngagement(): void {
    if (!state.initialized || !state.currentPageViewId) return;
    const elapsed = Math.max(0, Math.min(86400, Math.round((Date.now() - state.currentPageEnteredAtMs) / 1000)));
    if (elapsed > 0) {
      db.updatePageViewEngagement(state.currentPageViewId, elapsed);
      db.upsertVisitorSession(buildCurrentSessionPayload());
    }
  },

  trackPageView(pageKey: string): void {
    if (typeof window === 'undefined' || isDoNotTrackEnabled()) return;
    if (!state.initialized) {
      this.initSession();
    }
    if (!state.initialized) return;

    // Persist engagement seconds of the page being left
    this.flushCurrentPageEngagement();

    const normalizedPath = pageKey === 'home' ? '/' : `/${pageKey}`;
    const pageTitle = PAGE_TITLES[pageKey] || `Flash Solar · ${pageKey}`;
    const viewId = generateId('pv');
    const nowIso = new Date().toISOString();

    state.currentPageViewId = viewId;
    state.currentPageEnteredAtMs = Date.now();
    state.pageCount = Math.min(500, state.pageCount + 1);
    if (!state.pagesVisited.includes(normalizedPath)) {
      state.pagesVisited = [...state.pagesVisited, normalizedPath].slice(0, 50);
    }

    const record: PageViewRecord = {
      id: viewId,
      session_id: state.sessionId,
      visitor_id: state.visitorId,
      page_url: normalizedPath,
      page_title: pageTitle,
      entered_at: nowIso,
      engagement_seconds: 0,
      referrer: state.referrer
    };

    db.recordPageView(record);
    db.upsertVisitorSession(buildCurrentSessionPayload());
  },

  trackEvent(eventType: AnalyticsEventType, pageUrl: string, metadataSummary: string): void {
    if (typeof window === 'undefined' || isDoNotTrackEnabled()) return;
    if (!state.initialized) {
      this.initSession();
    }
    if (!state.initialized) return;

    db.recordAnalyticsEvent({
      id: generateId('evt'),
      session_id: state.sessionId,
      visitor_id: state.visitorId,
      event_type: eventType,
      page_url: pageUrl || '/',
      metadata_summary: metadataSummary.slice(0, 240),
      timestamp: new Date().toISOString()
    });
  }
};

export interface EnquirySubmissionPayload {
  enquiryType: LeadEnquiryType;
  customerSegment?: LeadSegment;
  customerName: string;
  email: string;
  phone: string;
  city?: string;
  companyName?: string;
  projectLocation?: string;
  projectType?: string;
  requiredCapacity?: string;
  sourcePage?: string;
  message?: string;
  website_url?: string;
  formLoadedAt?: number;
}

export interface EnquirySubmissionResult {
  ok: boolean;
  error?: string;
  duplicate?: boolean;
  lead?: LeadRecord;
  cloudSaved?: boolean;
  emailNotificationStatus?: EmailNotificationStatus;
  emailNotificationDetail?: string;
  notificationRecipient?: string;
}

function computeClientDedupHash(type: LeadEnquiryType, email: string, phone: string, message: string): string {
  const input = `${type}|${email.trim().toLowerCase()}|${phone.replace(/\D/g, '')}|${message.trim().toLowerCase().slice(0, 120)}`;
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `h${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

function countMessageUrls(text: string): number {
  const matches = text.match(/https?:\/\/|www\./gi);
  return matches ? matches.length : 0;
}

export async function submitPublicEnquiry(payload: EnquirySubmissionPayload): Promise<EnquirySubmissionResult> {
  // 1. Bot honeypot & rapid-submit guard
  if (payload.website_url && payload.website_url.trim().length > 0) {
    return { ok: false, error: 'Invalid form submission detected.' };
  }
  if (typeof payload.formLoadedAt === 'number' && Number.isFinite(payload.formLoadedAt)) {
    const elapsedMs = Date.now() - payload.formLoadedAt;
    if (elapsedMs >= 0 && elapsedMs < 700) {
      return { ok: false, error: 'Please take a moment to review your enquiry before submitting.' };
    }
  }

  const cleanName = payload.customerName.trim().slice(0, 120);
  const cleanEmail = payload.email.trim().toLowerCase().slice(0, 254);
  const cleanPhone = payload.phone.trim().slice(0, 32);
  const cleanCompany = (payload.companyName || '').trim().slice(0, 160);
  const cleanLocation = (payload.projectLocation || '').trim().slice(0, 160);
  const cleanCity = (payload.city || (cleanLocation ? cleanLocation.split(',')[0].trim() : '')).trim().slice(0, 120);
  const cleanProjectType = (payload.projectType || '').trim().slice(0, 120);
  const cleanCapacity = (payload.requiredCapacity || '').trim().slice(0, 80);
  const cleanMessage = (payload.message || '').trim().slice(0, 2000);
  const cleanSourcePage = (
    payload.sourcePage ||
    (payload.enquiryType === 'contact' ? '/contact' : '/')
  )
    .trim()
    .slice(0, 160);
  const customerSegment = normalizeLeadSegment(payload.customerSegment, cleanProjectType, cleanCompany);

  if (cleanName.length < 2) {
    return { ok: false, error: 'Please enter your full name (minimum 2 characters).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (cleanPhone.replace(/\D/g, '').length < 7) {
    return { ok: false, error: 'Please enter a valid contact phone or WhatsApp number.' };
  }
  if (countMessageUrls(cleanMessage) > 3) {
    return { ok: false, error: 'Please remove excessive links from your message before submitting.' };
  }

  const leadId = generateId('FS_LEAD');
  const dedupHash = computeClientDedupHash(payload.enquiryType, cleanEmail, cleanPhone, cleanMessage);
  const submittedAt = new Date().toISOString();
  const visitorId = visitorAnalytics.getVisitorId();

  // 2. SAVE LEAD FIRST (Firestore + local cache). Never send email if duplicate or rejected.
  const leadRecord: LeadRecord = {
    id: leadId,
    enquiry_type: payload.enquiryType,
    customer_segment: customerSegment,
    customer_name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    city: cleanCity,
    company_name: cleanCompany,
    project_location: cleanLocation || cleanCity,
    project_type: cleanProjectType,
    required_capacity: cleanCapacity,
    source_page: cleanSourcePage,
    message: cleanMessage,
    status: 'New',
    notes: [],
    status_history: [],
    submitted_at: submittedAt,
    updated_at: submittedAt,
    email_notification_status: 'queued',
    email_notification_detail: 'Lead saved. Dispatching notification via Resend...',
    dedup_hash: dedupHash,
    visitor_id: visitorId || undefined
  };

  const saved = await db.createLeadRecordAsync(leadRecord);
  if (saved.duplicate) {
    return {
      ok: false,
      duplicate: true,
      error: 'This enquiry was already submitted moments ago. Our engineering team has your details.'
    };
  }

  // 3. TRIGGER SINGLE RESEND NOTIFICATION ONLY AFTER LEAD IS SAVED
  let emailNotificationStatus: EmailNotificationStatus = 'pending_resend_config';
  let emailNotificationDetail =
    'Lead saved securely. Email notification pending Resend API configuration (RESEND_API_KEY).';
  let notificationRecipient = 'projects@flashsolar.in';

  try {
    const response = await fetch('/api/leads/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        leadId: saved.record.id,
        enquiryType: saved.record.enquiry_type,
        customerSegment: saved.record.customer_segment,
        customerName: saved.record.customer_name,
        email: saved.record.email,
        phone: saved.record.phone,
        city: saved.record.city,
        companyName: saved.record.company_name,
        projectLocation: saved.record.project_location,
        projectType: saved.record.project_type,
        requiredCapacity: saved.record.required_capacity,
        sourcePage: saved.record.source_page,
        message: saved.record.message,
        submittedAt: saved.record.submitted_at,
        website_url: payload.website_url || '',
        formLoadedAt: payload.formLoadedAt
      })
    });

    const data = await response.json().catch(() => null);
    if (response.ok && data) {
      if (
        data.emailNotificationStatus === 'sent' ||
        data.emailNotificationStatus === 'pending_resend_config' ||
        data.emailNotificationStatus === 'failed'
      ) {
        emailNotificationStatus = data.emailNotificationStatus;
      }
      if (typeof data.emailNotificationDetail === 'string' && data.emailNotificationDetail.trim()) {
        emailNotificationDetail = data.emailNotificationDetail;
      }
      if (typeof data.notificationRecipient === 'string' && data.notificationRecipient.trim()) {
        notificationRecipient = data.notificationRecipient;
      }
    } else if (data && typeof data.error === 'string') {
      emailNotificationStatus = response.status === 409 ? 'sent' : 'failed';
      emailNotificationDetail = data.error;
    }
  } catch {
    emailNotificationStatus = 'pending_resend_config';
    emailNotificationDetail =
      'Lead saved securely. Notification endpoint unavailable in current runtime; Resend email pending.';
  }

  const updatedLead =
    db.updateLeadEmailDelivery(saved.record.id, emailNotificationStatus, emailNotificationDetail) ||
    saved.record;

  visitorAnalytics.trackEvent(
    payload.enquiryType === 'quote' ? 'quote_submitted' : 'contact_submitted',
    cleanSourcePage,
    `${payload.enquiryType === 'quote' ? 'Quote' : 'Contact'} lead ${saved.record.id} (${customerSegment})`
  );

  return {
    ok: true,
    lead: updatedLead,
    cloudSaved: saved.cloudSaved,
    emailNotificationStatus,
    emailNotificationDetail,
    notificationRecipient
  };
}

/**
 * Resolve a server-verifiable Authorization header for admin API endpoints.
 * Prefers Firebase Auth ID token when signed in, falling back to in-memory signed admin session token.
 */
export async function getAdminRequestHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };

  try {
    if (auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      if (idToken) {
        headers.Authorization = `Bearer ${idToken}`;
        return headers;
      }
    }
  } catch {
    // Fallback to in-memory server-signed token
  }

  const memToken = db.getAdminAuthToken();
  if (memToken) {
    headers.Authorization = `Bearer ${memToken}`;
  }
  return headers;
}

/**
 * Exchange verified Firebase ID token or manager credentials for a server-signed admin Bearer token.
 * Token is kept strictly in JS memory (never written to localStorage).
 */
export async function requestServerAdminSession(params: {
  firebaseIdToken?: string;
  email?: string;
  passcode?: string;
}): Promise<{ ok: boolean; email?: string; method?: string; error?: string; serverUnavailable?: boolean }> {
  try {
    const res = await fetch('/api/admin/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    const contentType = res.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await res.json().catch(() => null) : null;

    if (!data) {
      return {
        ok: false,
        serverUnavailable: true,
        error: 'Admin verification server is unavailable in this hosting environment.'
      };
    }

    if (!res.ok || !data?.ok || !data?.token) {
      return {
        ok: false,
        serverUnavailable: res.status >= 500 || res.status === 404 || res.status === 405,
        error: data?.error || 'Server admin verification failed.'
      };
    }
    db.setAdminAuthToken(data.token);
    return {
      ok: true,
      email: data.email,
      method: data.verifiedMethod || data.method
    };
  } catch {
    return {
      ok: false,
      serverUnavailable: true,
      error: 'Admin verification server is currently unreachable.'
    };
  }
}

/**
 * Neutralize spreadsheet formula injection (CWE-1236) and escape CSV fields cleanly.
 * Prepends UTF-8 BOM so Microsoft Excel opens Unicode/INR characters cleanly.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const trimmedStart = raw.replace(/^[\t\r\n ]+/, '');
  const formulaProtected = /^[=+\-@\t\r]/.test(trimmedStart) ? `'${raw}` : raw;
  const escaped = formulaProtected.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function downloadSafeCsv(
  filenamePrefix: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map(row => row.map(escapeCsvCell).join(','))
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStamp = new Date().toISOString().split('T')[0];
  link.href = url;
  link.download = `${filenamePrefix}_${dateStamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
