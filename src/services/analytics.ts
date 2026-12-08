import { db } from './db';
import {
  AnalyticsEventType,
  DeviceCategory,
  EmailNotificationStatus,
  LeadEnquiryType,
  LeadRecord,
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
  approxLocation: 'Approximate location unavailable',
  city: '',
  country: '',
  deviceCategory: 'desktop',
  browser: 'Unknown',
  os: 'Unknown',
  referrer: 'Direct',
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
  if (typeof document === 'undefined' || !document.referrer) return 'Direct';
  try {
    const refUrl = new URL(document.referrer);
    if (typeof window !== 'undefined' && refUrl.hostname === window.location.hostname) {
      return 'Internal Navigation';
    }
    return refUrl.hostname.slice(0, 200);
  } catch {
    return 'Direct';
  }
}

function isDoNotTrackEnabled(): boolean {
  if (typeof navigator === 'undefined') return false;
  return navigator.doNotTrack === '1' || (window as unknown as { doNotTrack?: string }).doNotTrack === '1';
}

function getOrCreateAnonymousIds(): { visitorId: string; sessionId: string; isReturning: boolean } {
  if (typeof window === 'undefined') {
    return { visitorId: 'vis_ssr', sessionId: 'sess_ssr', isReturning: false };
  }

  let visitorId = localStorage.getItem(VISITOR_ID_KEY);
  const visitedBefore = localStorage.getItem(VISITED_BEFORE_KEY) === '1';
  let isReturning = visitedBefore;

  if (!visitorId) {
    visitorId = generateId('vis');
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
  return {
    id: state.sessionId,
    visitor_id: state.visitorId,
    first_visit_at: new Date(state.startedAtMs).toISOString(),
    last_visit_at: nowIso,
    approx_location: state.approxLocation,
    city: state.city,
    country: state.country,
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
    // Strictly proxy-header approximate location only — never requests precise GPS for website visitors
    const res = await fetch('/api/analytics/geo', { method: 'GET' });
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.ok) {
      state.city = typeof data.city === 'string' ? data.city.slice(0, 80) : '';
      state.country = typeof data.country === 'string' ? data.country.slice(0, 80) : '';
      state.approxLocation =
        typeof data.approx_location === 'string' && data.approx_location.trim()
          ? data.approx_location.slice(0, 160)
          : 'Approximate location unavailable';
      if (state.initialized) {
        db.upsertVisitorSession(buildCurrentSessionPayload());
      }
    }
  } catch {
    // Graceful fallback when running without backend proxy headers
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
  customerName: string;
  email: string;
  phone: string;
  companyName?: string;
  projectLocation?: string;
  projectType?: string;
  requiredCapacity?: string;
  message?: string;
  website_url?: string;
  formLoadedAt?: number;
}

export interface EnquirySubmissionResult {
  ok: boolean;
  error?: string;
  duplicate?: boolean;
  lead?: LeadRecord;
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

export async function submitPublicEnquiry(payload: EnquirySubmissionPayload): Promise<EnquirySubmissionResult> {
  const cleanName = payload.customerName.trim();
  const cleanEmail = payload.email.trim().toLowerCase();
  const cleanPhone = payload.phone.trim();
  const cleanCompany = (payload.companyName || '').trim();
  const cleanLocation = (payload.projectLocation || '').trim();
  const cleanProjectType = (payload.projectType || '').trim();
  const cleanCapacity = (payload.requiredCapacity || '').trim();
  const cleanMessage = (payload.message || '').trim();

  if (cleanName.length < 2) {
    return { ok: false, error: 'Please enter your full name (minimum 2 characters).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (cleanPhone.replace(/\D/g, '').length < 7) {
    return { ok: false, error: 'Please enter a valid contact phone or WhatsApp number.' };
  }

  let leadId = generateId('lead');
  let dedupHash = computeClientDedupHash(payload.enquiryType, cleanEmail, cleanPhone, cleanMessage);
  let submittedAt = new Date().toISOString();
  let emailNotificationStatus: EmailNotificationStatus = 'pending_smtp_config';
  let emailNotificationDetail =
    'Server email delivery pending valid SMTP configuration for projects@flashsolar.in.';
  let notificationRecipient = 'projects@flashsolar.in';

  try {
    const response = await fetch('/api/enquiries/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        enquiryType: payload.enquiryType,
        customerName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        companyName: cleanCompany,
        projectLocation: cleanLocation,
        projectType: cleanProjectType,
        requiredCapacity: cleanCapacity,
        message: cleanMessage,
        website_url: payload.website_url || '',
        formLoadedAt: payload.formLoadedAt
      })
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      if (response.status === 409) {
        return {
          ok: false,
          duplicate: true,
          error:
            (data && data.error) ||
            'An identical enquiry was already received recently. Our engineering team has your details.'
        };
      }
      if (response.status === 400 || response.status === 429) {
        return {
          ok: false,
          error: (data && data.error) || 'Please check your enquiry details and try again shortly.'
        };
      }
    } else if (data && data.ok) {
      if (typeof data.leadId === 'string' && data.leadId.trim()) {
        leadId = data.leadId.trim();
      }
      if (typeof data.dedupHash === 'string' && data.dedupHash.trim()) {
        dedupHash = data.dedupHash.trim();
      }
      if (typeof data.submittedAt === 'string' && data.submittedAt.trim()) {
        submittedAt = data.submittedAt.trim();
      }
      if (
        data.emailNotificationStatus === 'sent' ||
        data.emailNotificationStatus === 'pending_smtp_config' ||
        data.emailNotificationStatus === 'failed'
      ) {
        emailNotificationStatus = data.emailNotificationStatus;
      }
      if (typeof data.emailNotificationDetail === 'string') {
        emailNotificationDetail = data.emailNotificationDetail;
      }
      if (typeof data.notificationRecipient === 'string') {
        notificationRecipient = data.notificationRecipient;
      }
    }
  } catch {
    emailNotificationStatus = 'pending_smtp_config';
    emailNotificationDetail =
      'Enquiry saved to database. Server SMTP endpoint unavailable in current runtime; email delivery remains pending.';
  }

  const visitorId = visitorAnalytics.getVisitorId();
  const leadRecord: LeadRecord = {
    id: leadId,
    enquiry_type: payload.enquiryType,
    customer_name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    company_name: cleanCompany,
    project_location: cleanLocation,
    project_type: cleanProjectType,
    required_capacity: cleanCapacity,
    message: cleanMessage,
    status: 'New',
    notes: [],
    status_history: [],
    submitted_at: submittedAt,
    updated_at: submittedAt,
    email_notification_status: emailNotificationStatus,
    email_notification_detail: emailNotificationDetail,
    dedup_hash: dedupHash,
    visitor_id: visitorId || undefined
  };

  const saved = db.createLeadRecord(leadRecord);
  if (saved.duplicate) {
    return {
      ok: false,
      duplicate: true,
      error: 'This enquiry was already submitted moments ago. Our engineering team has your details.'
    };
  }

  visitorAnalytics.trackEvent(
    payload.enquiryType === 'quote' ? 'quote_submitted' : 'contact_submitted',
    payload.enquiryType === 'quote' ? '/quote-modal' : '/contact',
    `${payload.enquiryType === 'quote' ? 'Quote' : 'Contact'} lead ${saved.record.id} (${cleanProjectType || 'General'})`
  );

  return {
    ok: true,
    lead: saved.record,
    emailNotificationStatus,
    emailNotificationDetail,
    notificationRecipient
  };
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
