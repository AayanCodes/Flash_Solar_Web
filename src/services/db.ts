import {
  initialCompanyInfo,
  initialExecutives,
  initialDepartments,
  initialDesignations,
  initialManagers,
  initialEmployees,
  initialSalaryStructures,
  initialAttendance,
  initialCorrectionRequests,
  initialPayrollPeriods,
  initialPayslips,
  initialAdvances,
  initialRepayments,
  initialLoans,
  initialLeaveTypes,
  initialLeaveBalances,
  initialLeaveRequests,
  initialHolidays,
  initialShifts,
  initialOvertime,
  initialProjects,
  initialProjectAssignments,
  initialPolicies,
  initialAnnouncements,
  initialAuditLogs,
  initialServices,
  initialTerms,
  initialJobApplications,
  initialApplicationHistory,
  initialWebsiteContent,
  initialWebsiteMedia,
  initialTermsAcceptances
} from './seedData';
import { enrichProjectLocation, isValidCoordinate, normalizeIndianState } from './projectGeo';
import {
  CompanyInformation,
  ExecutiveLeader,
  Department,
  Designation,
  ManagerAccount,
  EmployeeDetails,
  AttendanceRecord,
  AttendanceCorrectionRequest,
  SalaryStructure,
  PayrollPeriod,
  PayslipRecord,
  SalaryAdvance,
  AdvanceRepayment,
  EmployeeLoan,
  LeaveType,
  LeaveBalance,
  LeaveRequest,
  CompanyHoliday,
  Shift,
  OvertimeRecord,
  CompanyProject,
  ProjectSiteAssignment,
  CompanyPolicy,
  Announcement,
  AuditLog,
  Profile,
  CompanyService,
  TermsVersion,
  JobApplication,
  ApplicationStatusHistory,
  WebsiteContent,
  WebsiteMediaItem,
  TermsAcceptanceRecord,
  ApplicationStatus,
  EmploymentStatus,
  GpsCaptureResult,
  VisitorSession,
  PageViewRecord,
  AnalyticsEventRecord,
  LeadRecord,
  LeadSegment,
  LeadStatus,
  LeadNote,
  LeadStatusHistoryEntry,
  EmailNotificationStatus,
  FirestoreQuotaUsage,
  AnalyticsRetentionConfig,
  IndiaMapEntry,
  IndiaMapEntryStatus,
  HomepageClientItem
} from '../types';
import { classifyLocationVerification } from './geolocation';

const STORAGE_KEYS = {
  SERVICES: 'fstp_v2_services',
  TERMS: 'fstp_v2_terms',
  TERMS_VERSIONS: 'fstp_v2_terms_versions',
  TERMS_ACCEPTANCES: 'fstp_v2_terms_acceptances',
  COMPANY_INFO: 'fstp_v3_company_info',
  EXECUTIVES: 'fstp_v3_executives',
  DEPARTMENTS: 'fstp_v2_departments',
  DESIGNATIONS: 'fstp_v2_designations',
  MANAGERS: 'fstp_v3_managers',
  EMPLOYEES: 'fstp_v2_employees',
  APPLICATIONS: 'fstp_v2_applications',
  APPLICATION_HISTORY: 'fstp_v2_app_history',
  WEBSITE_CONTENT: 'fstp_v2_website_content',
  WEBSITE_DRAFT: 'fstp_v2_website_draft',
  WEBSITE_MEDIA: 'fstp_v2_website_media',
  SALARY_STRUCTURES: 'fstp_v2_salary_structures',
  ATTENDANCE: 'fstp_v2_attendance',
  CORRECTION_REQUESTS: 'fstp_v2_corrections',
  PAYROLL_PERIODS: 'fstp_v2_payroll_periods',
  PAYSLIPS: 'fstp_v2_payslips',
  ADVANCES: 'fstp_v2_advances',
  REPAYMENTS: 'fstp_v2_repayments',
  LOANS: 'fstp_v2_loans',
  LEAVE_TYPES: 'fstp_v2_leave_types',
  LEAVE_BALANCES: 'fstp_v2_leave_balances',
  LEAVE_REQUESTS: 'fstp_v2_leave_requests',
  HOLIDAYS: 'fstp_v2_holidays',
  SHIFTS: 'fstp_v2_shifts',
  OVERTIME: 'fstp_v2_overtime',
  PROJECTS: 'fstp_v2_projects',
  PROJECT_ASSIGNMENTS: 'fstp_v2_project_assignments',
  POLICIES: 'fstp_v2_policies',
  ANNOUNCEMENTS: 'fstp_v2_announcements',
  AUDIT_LOGS: 'fstp_v2_audit_logs',
  SESSION: 'fstp_v2_session',
  VISITOR_SESSIONS: 'fstp_v3_visitor_sessions',
  PAGE_VIEWS: 'fstp_v3_page_views',
  ANALYTICS_EVENTS: 'fstp_v3_analytics_events',
  LEAD_RECORDS: 'fstp_v3_lead_records',
  ANALYTICS_RETENTION: 'fstp_v3_analytics_retention',
  FIRESTORE_QUOTA: 'fstp_v3_firestore_quota',
  DELETED_EMPLOYEES: 'fstp_v3_deleted_employees',
  DELETED_PROJECTS: 'fstp_v3_deleted_projects',
  INDIA_MAP_ENTRIES: 'fstp_v3_india_map_entries',
  DELETED_INDIA_MAP_ENTRIES: 'fstp_v3_deleted_india_map_entries',
  CLIENT_LOGOS: 'fstp_v3_client_logos',
  DELETED_CLIENT_LOGOS: 'fstp_v3_deleted_client_logos'
};

function loadStored<T>(key: string, fallback: T): T {
  try {
    const item = localStorage.getItem(key);
    if (!item) return fallback;
    const parsed = JSON.parse(item);
    // Automatically sanitize legacy /src/assets/ image paths to /assets/ for Cloudflare deployment compatibility
    const jsonStr = JSON.stringify(parsed);
    if (jsonStr.includes('/src/assets/')) {
      const sanitized = JSON.parse(jsonStr.replace(/\/src\/assets\//g, '/assets/'));
      saveStored(key, sanitized);
      return sanitized;
    }
    return parsed;
  } catch (e) {
    console.warn(`Error reading ${key} from storage:`, e);
    return fallback;
  }
}

let memoryWebsiteMediaCache: WebsiteMediaItem[] | null = null;
let memoryClientLogosCache: HomepageClientItem[] | null = null;

function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { name?: string; code?: number };
  return (
    e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014
  );
}

function reclaimLocalStorageSpace(): void {
  try {
    // Trim bulky non-critical local caches first (older analytics events/pageviews)
    const pvRaw = localStorage.getItem(STORAGE_KEYS.PAGE_VIEWS);
    if (pvRaw && pvRaw.length > 100_000) {
      const parsed = JSON.parse(pvRaw);
      if (Array.isArray(parsed)) {
        localStorage.setItem(STORAGE_KEYS.PAGE_VIEWS, JSON.stringify(parsed.slice(0, 100)));
      }
    }
    const evRaw = localStorage.getItem(STORAGE_KEYS.ANALYTICS_EVENTS);
    if (evRaw && evRaw.length > 100_000) {
      const parsed = JSON.parse(evRaw);
      if (Array.isArray(parsed)) {
        localStorage.setItem(STORAGE_KEYS.ANALYTICS_EVENTS, JSON.stringify(parsed.slice(0, 100)));
      }
    }
  } catch {
    // Ignore cleanup errors
  }
}

function saveStored<T>(key: string, data: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (e) {
    if (isQuotaExceededError(e)) {
      reclaimLocalStorageSpace();
      try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
      } catch {
        console.warn(`Storage quota reached while saving ${key}; using in-memory/cloud state.`);
        return false;
      }
    }
    console.warn(`Error saving ${key} to storage:`, e);
    return false;
  }
}

function saveWebsiteMediaSafe(items: WebsiteMediaItem[]): void {
  memoryWebsiteMediaCache = items;
  if (saveStored(STORAGE_KEYS.WEBSITE_MEDIA, items)) {
    return;
  }

  // If still tight on localStorage quota, prune oldest inline base64 items from localStorage copy
  const compactList = [...items];
  for (let i = compactList.length - 1; i >= 1; i--) {
    if (compactList[i].url.startsWith('data:') && compactList[i].url.length > 50_000) {
      compactList.splice(i, 1);
      if (saveStored(STORAGE_KEYS.WEBSITE_MEDIA, compactList)) {
        return;
      }
    }
  }

  // Final fallback: keep non-data URL items + newest item in localStorage
  const minimal = items.filter((m, idx) => idx === 0 || !m.url.startsWith('data:'));
  saveStored(STORAGE_KEYS.WEBSITE_MEDIA, minimal);
}

export interface UserSession {
  user: Profile;
  managerDetails?: ManagerAccount;
  employeeDetails?: EmployeeDetails;
  applicationDetails?: JobApplication;
  isPendingApplicant?: boolean;
}

import { onAuthStateChanged } from 'firebase/auth';
import { firebaseService } from '../firebase/firebaseService';
import { auth, testFirebaseConnection } from '../firebase/config';

const FIRESTORE_ADMIN_EMAILS = new Set([
  'aayanmalik3114@gmail.com',
  'alishamsher1975@gmail.com',
  'altaf8132@gmail.com',
  'hr@flashsolar.in',
  'projects@flashsolar.in',
  'admin@flashsolar.in',
  'manager@flashsolar.in',
  'accounts@flashsolar.in'
]);

function hasVerifiedFirebaseAdminAuth(): boolean {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !user.email) return false;
  return FIRESTORE_ADMIN_EMAILS.has(user.email.toLowerCase());
}

function hasAuthorizedManagerSession(): boolean {
  const session = loadStored<UserSession | null>(STORAGE_KEYS.SESSION, null);
  if (session && session.user && session.user.role && session.user.role !== 'employee') {
    return true;
  }
  return hasVerifiedFirebaseAdminAuth();
}

type Listener = () => void;
const listeners: Set<Listener> = new Set();

function notifyListeners() {
  listeners.forEach(cb => {
    try { cb(); } catch (err) { console.error(err); }
  });
}

export function getLocalDateString(dateObj: Date = new Date()): string {
  const yyyy = dateObj.getFullYear();
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const dd = String(dateObj.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function getRawAttendance(): AttendanceRecord[] {
  return loadStored<AttendanceRecord[]>(STORAGE_KEYS.ATTENDANCE, initialAttendance);
}

function mergeAttendanceRecords(localList: AttendanceRecord[], remoteList: AttendanceRecord[]): AttendanceRecord[] {
  const byId = new Map<string, AttendanceRecord>();
  localList.forEach(rec => byId.set(rec.id, rec));
  remoteList.forEach(remote => {
    const prev = byId.get(remote.id);
    byId.set(remote.id, {
      ...prev,
      ...remote,
      punch_in_time: remote.punch_in_time || prev?.punch_in_time || remote.punch_in_location_timestamp,
      punch_out_time: remote.punch_out_time || prev?.punch_out_time || remote.punch_out_location_timestamp
    });
  });
  return Array.from(byId.values()).sort((a, b) => {
    const da = a.attendance_date || a.date || '';
    const dbDate = b.attendance_date || b.date || '';
    if (da !== dbDate) return dbDate.localeCompare(da);
    return (b.punch_in_time || '').localeCompare(a.punch_in_time || '');
  });
}

function getRecordFreshness(item: { updated_at?: string; created_at?: string }): number {
  const ts = Date.parse(item.updated_at || item.created_at || '');
  return Number.isFinite(ts) ? ts : 0;
}

function mergeRecordsByFreshness<T extends { id: string; updated_at?: string; created_at?: string }>(
  localList: T[],
  remoteList: T[],
  deletedIds?: Set<string>
): T[] {
  const byId = new Map<string, T>();
  localList.forEach(item => {
    if (!deletedIds || !deletedIds.has(item.id)) {
      byId.set(item.id, item);
    }
  });
  remoteList.forEach(remote => {
    if (deletedIds && deletedIds.has(remote.id)) return;
    const local = byId.get(remote.id);
    if (!local) {
      byId.set(remote.id, remote);
      return;
    }
    const localTs = getRecordFreshness(local);
    const remoteTs = getRecordFreshness(remote);
    byId.set(remote.id, remoteTs >= localTs ? { ...local, ...remote } : { ...remote, ...local });
  });
  return Array.from(byId.values());
}

const INITIAL_PROJECT_ORDER = new Map<string, number>(
  initialProjects.map((project, index) => [project.id, index])
);

function mergeProjectRecords(
  localList: CompanyProject[],
  remoteList: CompanyProject[],
  deletedIds?: Set<string>
): CompanyProject[] {
  const byId = new Map<string, CompanyProject>();

  // 1. Seed baseline flagship projects (unless explicitly deleted by an admin)
  initialProjects.forEach(seed => {
    if (!deletedIds || !deletedIds.has(seed.id)) {
      byId.set(seed.id, seed);
    }
  });

  // 2. Overlay local projects (preserves custom projects & unsynced edits)
  localList.forEach(local => {
    if (!local?.id || (deletedIds && deletedIds.has(local.id))) return;
    const prev = byId.get(local.id);
    if (!prev) {
      byId.set(local.id, local);
      return;
    }
    const prevTs = getRecordFreshness(prev);
    const localTs = getRecordFreshness(local);
    byId.set(local.id, localTs >= prevTs ? { ...prev, ...local } : { ...local, ...prev });
  });

  // 3. Overlay remote Firestore projects (preserves edits made in cloud / other devices)
  remoteList.forEach(remote => {
    if (!remote?.id || (deletedIds && deletedIds.has(remote.id))) return;
    const prev = byId.get(remote.id);
    if (!prev) {
      byId.set(remote.id, remote);
      return;
    }
    const prevTs = getRecordFreshness(prev);
    const remoteTs = getRecordFreshness(remote);
    byId.set(remote.id, remoteTs >= prevTs ? { ...prev, ...remote } : { ...remote, ...prev });
  });

  return Array.from(byId.values())
    .map(enrichProjectLocation)
    .sort((a, b) => {
      const aSeedIdx = INITIAL_PROJECT_ORDER.get(a.id);
      const bSeedIdx = INITIAL_PROJECT_ORDER.get(b.id);
      const aIsSeed = aSeedIdx !== undefined;
      const bIsSeed = bSeedIdx !== undefined;

      // Keep custom admin-added projects prominently at the top (newest first)
      if (!aIsSeed && !bIsSeed) {
        return getRecordFreshness(b) - getRecordFreshness(a);
      }
      if (!aIsSeed && bIsSeed) return -1;
      if (aIsSeed && !bIsSeed) return 1;
      return (aSeedIdx ?? 0) - (bSeedIdx ?? 0);
    });
}

function syncDocInBackground<T extends { id: string }>(collectionName: string, docData: T): void {
  firebaseService.setDocument(collectionName, docData).catch((err) => {
    console.warn(`Firestore ${collectionName}/${docData.id} sync warning:`, err instanceof Error ? err.message : err);
  });
}

let attendanceUnsubscribe: (() => void) | null = null;
let subscribedScopeKey = '';
let clientLogosUnsubscribe: (() => void) | null = null;
let clientLogosScopeKey = '';
// Keep server-verified admin Bearer token strictly in memory (never in localStorage)
let inMemoryAdminToken: string | null = null;

const FIRESTORE_DAILY_READ_LIMIT = 50000;
const FIRESTORE_DAILY_WRITE_LIMIT = 20000;

function getQuotaDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function readStoredQuota(): { date_key: string; reads: number; writes: number } {
  const today = getQuotaDateKey();
  const stored = loadStored<{ date_key: string; reads: number; writes: number }>(
    STORAGE_KEYS.FIRESTORE_QUOTA,
    { date_key: today, reads: 0, writes: 0 }
  );
  if (stored.date_key !== today) {
    return { date_key: today, reads: 0, writes: 0 };
  }
  return stored;
}

function trackFirestoreQuotaDelta(readsDelta: number, writesDelta: number): void {
  const current = readStoredQuota();
  saveStored(STORAGE_KEYS.FIRESTORE_QUOTA, {
    date_key: current.date_key,
    reads: current.reads + Math.max(0, Math.round(readsDelta)),
    writes: current.writes + Math.max(0, Math.round(writesDelta))
  });
}

export function normalizeLeadStatus(raw: unknown): LeadStatus {
  if (raw === 'New' || raw === 'Follow-Up' || raw === 'Converted' || raw === 'Lost') {
    return raw;
  }
  if (raw === 'Contacted' || raw === 'In Discussion') {
    return 'Follow-Up';
  }
  if (raw === 'Closed') {
    return 'Lost';
  }
  return 'New';
}

export function normalizeLeadSegment(raw: unknown, projectType?: string, companyName?: string): LeadSegment {
  if (raw === 'Residential' || raw === 'Commercial') return raw;
  const hint = `${String(raw || '')} ${String(projectType || '')} ${String(companyName || '')}`.toLowerCase();
  if (hint.includes('residential') || hint.includes('home') || hint.includes('villa') || hint.includes('domestic')) {
    return 'Residential';
  }
  return 'Commercial';
}

function mergeByIdDesc<T extends { id: string }>(
  localList: T[],
  remoteList: T[],
  getSortKey: (item: T) => string
): T[] {
  const byId = new Map<string, T>();
  localList.forEach(item => byId.set(item.id, item));
  remoteList.forEach(item => {
    const prev = byId.get(item.id);
    byId.set(item.id, prev ? { ...prev, ...item } : item);
  });
  return Array.from(byId.values()).sort((a, b) => getSortKey(b).localeCompare(getSortKey(a)));
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeSafeId(val: unknown, fallbackPrefix: string): string {
  const raw = typeof val === 'string' ? val.replace(/[^a-zA-Z0-9_-]/g, '') : '';
  if (raw.length >= 1 && raw.length <= 128) return raw;
  return `${fallbackPrefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`.slice(0, 128);
}

function sanitizeVisitorSessionPayload(session: VisitorSession): VisitorSession {
  const pages = Array.isArray(session.pages_visited)
    ? session.pages_visited
        .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
        .map(p => p.trim().slice(0, 256))
        .slice(0, 50)
    : [];
  const validDevice =
    session.device_category === 'mobile' ||
    session.device_category === 'tablet' ||
    session.device_category === 'desktop'
      ? session.device_category
      : 'desktop';
  const rawApprox = clampString(session.approx_location || '', 160);
  const cleanApprox =
    rawApprox &&
    rawApprox.toLowerCase() !== 'unavailable' &&
    rawApprox.toLowerCase() !== 'approximate location unavailable'
      ? rawApprox
      : '';
  return {
    id: sanitizeSafeId(session.id, 'sess'),
    visitor_id: sanitizeSafeId(session.visitor_id, 'VIS'),
    first_visit_at: clampString(session.first_visit_at || new Date().toISOString(), 64),
    last_visit_at: clampString(session.last_visit_at || new Date().toISOString(), 64),
    approx_location: cleanApprox,
    city: clampString(session.city || '', 80),
    country: clampString(session.country || '', 80),
    timezone: clampString(session.timezone || '', 80) || undefined,
    screen_resolution: clampString(session.screen_resolution || '', 32) || undefined,
    language: clampString(session.language || '', 32) || undefined,
    device_category: validDevice,
    browser: clampString(session.browser || 'Unknown', 80) || 'Unknown',
    os: clampString(session.os || 'Unknown', 80) || 'Unknown',
    referrer: clampString(session.referrer || 'Direct Visit', 256) || 'Direct Visit',
    pages_visited: pages,
    page_count: Math.max(0, Math.min(500, Math.round(Number(session.page_count) || 0))),
    duration_seconds: Math.max(0, Math.min(86400, Math.round(Number(session.duration_seconds) || 0))),
    is_returning: Boolean(session.is_returning),
    consent_granted: Boolean(session.consent_granted)
  };
}

function sanitizePageViewPayload(view: PageViewRecord): PageViewRecord {
  return {
    id: sanitizeSafeId(view.id, 'pv'),
    session_id: sanitizeSafeId(view.session_id, 'sess'),
    visitor_id: sanitizeSafeId(view.visitor_id, 'vis'),
    page_url: clampString(view.page_url || '/', 256) || '/',
    page_title: clampString(view.page_title || 'Flash Solar', 160) || 'Flash Solar',
    entered_at: clampString(view.entered_at || new Date().toISOString(), 64),
    engagement_seconds: Math.max(0, Math.min(86400, Math.round(Number(view.engagement_seconds) || 0))),
    referrer: clampString(view.referrer || 'Direct', 256)
  };
}

function sanitizeAnalyticsEventPayload(evt: AnalyticsEventRecord): AnalyticsEventRecord {
  const allowedTypes: AnalyticsEventRecord['event_type'][] = [
    'quote_modal_open',
    'quote_form_start',
    'quote_submitted',
    'contact_submitted',
    'page_view'
  ];
  return {
    id: sanitizeSafeId(evt.id, 'evt'),
    session_id: sanitizeSafeId(evt.session_id, 'sess'),
    visitor_id: sanitizeSafeId(evt.visitor_id, 'vis'),
    event_type: allowedTypes.includes(evt.event_type) ? evt.event_type : 'page_view',
    page_url: clampString(evt.page_url || '/', 256) || '/',
    metadata_summary: clampString(evt.metadata_summary || '', 240),
    timestamp: clampString(evt.timestamp || new Date().toISOString(), 64)
  };
}

function sanitizeLeadRecordPayload(lead: Partial<LeadRecord> & Pick<LeadRecord, 'id' | 'customer_name' | 'email' | 'phone'>): LeadRecord {
  const allowedEmailStatuses: EmailNotificationStatus[] = [
    'sent',
    'pending_resend_config',
    'pending_smtp_config',
    'failed',
    'queued'
  ];
  const rawCity = clampString(lead.city || '', 120);
  const rawLocation = clampString(lead.project_location || '', 160);
  const resolvedCity = rawCity || (rawLocation ? rawLocation.split(',')[0].trim().slice(0, 120) : '');
  const resolvedSegment = normalizeLeadSegment(
    lead.customer_segment,
    lead.project_type,
    lead.company_name
  );
  const resolvedSourcePage = clampString(lead.source_page || '', 160) ||
    (lead.enquiry_type === 'contact' ? '/contact' : '/');

  const payload: LeadRecord = {
    id: sanitizeSafeId(lead.id, 'FS_LEAD'),
    enquiry_type: lead.enquiry_type === 'contact' ? 'contact' : 'quote',
    customer_segment: resolvedSegment,
    customer_name: clampString(lead.customer_name, 120),
    email: clampString(lead.email, 254).toLowerCase(),
    phone: clampString(lead.phone, 32),
    city: resolvedCity,
    company_name: clampString(lead.company_name || '', 160),
    project_location: rawLocation || resolvedCity,
    project_type: clampString(lead.project_type || '', 120),
    required_capacity: clampString(lead.required_capacity || '', 80),
    source_page: resolvedSourcePage,
    message: clampString(lead.message || '', 2000),
    status: normalizeLeadStatus(lead.status),
    notes: Array.isArray(lead.notes) ? lead.notes.slice(0, 100) : [],
    status_history: Array.isArray(lead.status_history)
      ? lead.status_history.slice(0, 100).map((entry) => ({
          ...entry,
          old_status: normalizeLeadStatus(entry.old_status),
          new_status: normalizeLeadStatus(entry.new_status)
        }))
      : [],
    submitted_at: clampString(lead.submitted_at || new Date().toISOString(), 64),
    updated_at: clampString(lead.updated_at || new Date().toISOString(), 64),
    email_notification_status:
      lead.email_notification_status && allowedEmailStatuses.includes(lead.email_notification_status)
        ? lead.email_notification_status
        : 'queued',
    email_notification_detail: clampString(lead.email_notification_detail || '', 400),
    dedup_hash: clampString(lead.dedup_hash || 'dedup00', 64)
  };
  if (lead.visitor_id && lead.visitor_id.trim().length > 0) {
    payload.visitor_id = sanitizeSafeId(lead.visitor_id, 'vis');
  }
  return payload;
}

function syncAttendanceSubscription(session: UserSession | null) {
  if (typeof window === 'undefined') return;

  const nextScope = !session
    ? 'none'
    : session.user.role === 'employee'
      ? (session.employeeDetails?.employee_id ? `emp:${session.employeeDetails.employee_id}` : 'none')
      : (session.managerDetails?.can_manage_attendance !== false || session.user.role === 'super_admin')
        ? `mgr:${session.user.id}`
        : 'none';

  if (nextScope === subscribedScopeKey) return;

  if (attendanceUnsubscribe) {
    attendanceUnsubscribe();
    attendanceUnsubscribe = null;
  }
  subscribedScopeKey = nextScope;

  if (nextScope === 'none') return;

  if (nextScope.startsWith('emp:')) {
    const empId = nextScope.slice(4);
    attendanceUnsubscribe = firebaseService.subscribeEmployeeAttendance(empId, (items) => {
      if (items && items.length > 0) {
        const merged = mergeAttendanceRecords(getRawAttendance(), items);
        saveStored(STORAGE_KEYS.ATTENDANCE, merged);
        notifyListeners();
      }
    });
  } else if (nextScope.startsWith('mgr:')) {
    attendanceUnsubscribe = firebaseService.subscribeCollection<AttendanceRecord>('attendance', (items) => {
      if (items && items.length > 0) {
        const merged = mergeAttendanceRecords(getRawAttendance(), items);
        saveStored(STORAGE_KEYS.ATTENDANCE, merged);
        notifyListeners();
      }
    });
  }
}

// Initialize Firebase & sync listeners
testFirebaseConnection();

if (typeof window !== 'undefined') {
  firebaseService.subscribeCollection<EmployeeDetails>('employees', (items) => {
    if (items && items.length > 0) {
      const deletedSet = new Set(loadStored<string[]>(STORAGE_KEYS.DELETED_EMPLOYEES, []));
      const localEmployees = loadStored<EmployeeDetails[]>(STORAGE_KEYS.EMPLOYEES, initialEmployees);
      const merged = mergeRecordsByFreshness(localEmployees, items, deletedSet);
      saveStored(STORAGE_KEYS.EMPLOYEES, merged);

      // Keep active employee session in sync with latest profile record
      const currentSession = loadStored<UserSession | null>(STORAGE_KEYS.SESSION, null);
      if (currentSession && currentSession.user.role === 'employee') {
        const matched = merged.find(
          e =>
            e.id === currentSession.employeeDetails?.id ||
            e.employee_id === currentSession.employeeDetails?.employee_id ||
            e.email.toLowerCase() === currentSession.user.email.toLowerCase()
        );
        if (matched) {
          saveStored(STORAGE_KEYS.SESSION, {
            ...currentSession,
            user: { ...currentSession.user, full_name: matched.full_name, phone: matched.phone },
            employeeDetails: matched,
            isPendingApplicant: false
          });
        }
      }
      notifyListeners();
    }
  });

  // Scope attendance listener strictly to the authenticated session (leads use on-demand paginated fetches)
  const initialSession = loadStored<UserSession | null>(STORAGE_KEYS.SESSION, null);
  syncAttendanceSubscription(initialSession);

  firebaseService.subscribeCollection<CompanyProject>('projects', (items) => {
    if (items && items.length > 0) {
      const deletedSet = new Set(loadStored<string[]>(STORAGE_KEYS.DELETED_PROJECTS, []));
      const localProjects = loadStored<CompanyProject[]>(STORAGE_KEYS.PROJECTS, initialProjects);
      const merged = mergeProjectRecords(localProjects, items, deletedSet);
      saveStored(STORAGE_KEYS.PROJECTS, merged);
      notifyListeners();
    }
  });

  firebaseService.subscribeCollection<JobApplication>('jobApplications', (items) => {
    if (items && items.length > 0) {
      const localApps = loadStored<JobApplication[]>(STORAGE_KEYS.APPLICATIONS, initialJobApplications);
      const mergedApps = mergeRecordsByFreshness(localApps, items).sort((a, b) =>
        (b.created_at || '').localeCompare(a.created_at || '')
      );
      saveStored(STORAGE_KEYS.APPLICATIONS, mergedApps);

      // Refresh applicant session if candidate has been updated/enrolled
      const currentSession = loadStored<UserSession | null>(STORAGE_KEYS.SESSION, null);
      if (currentSession?.applicationDetails) {
        const updatedApp = mergedApps.find(a => a.id === currentSession.applicationDetails?.id);
        if (updatedApp) {
          saveStored(STORAGE_KEYS.SESSION, {
            ...currentSession,
            applicationDetails: updatedApp
          });
        }
      }
      notifyListeners();
    }
  });

  firebaseService.subscribeCollection<AttendanceCorrectionRequest>('attendanceCorrections', (items) => {
    if (items && items.length > 0) {
      const local = loadStored<AttendanceCorrectionRequest[]>(STORAGE_KEYS.CORRECTION_REQUESTS, initialCorrectionRequests);
      const merged = mergeRecordsByFreshness(local, items);
      saveStored(STORAGE_KEYS.CORRECTION_REQUESTS, merged);
      notifyListeners();
    }
  });

  firebaseService.subscribeCollection<SalaryAdvance>('advances', (items) => {
    if (items && items.length > 0) {
      const local = loadStored<SalaryAdvance[]>(STORAGE_KEYS.ADVANCES, initialAdvances);
      const merged = mergeRecordsByFreshness(local, items);
      saveStored(STORAGE_KEYS.ADVANCES, merged);
      notifyListeners();
    }
  });

  firebaseService.subscribeCollection<EmployeeLoan>('loans', (items) => {
    if (items && items.length > 0) {
      const local = loadStored<EmployeeLoan[]>(STORAGE_KEYS.LOANS, initialLoans);
      const merged = mergeRecordsByFreshness(local, items);
      saveStored(STORAGE_KEYS.LOANS, merged);
      notifyListeners();
    }
  });

  firebaseService.subscribeCollection<LeaveRequest>('leaveRequests', (items) => {
    if (items && items.length > 0) {
      const local = loadStored<LeaveRequest[]>(STORAGE_KEYS.LEAVE_REQUESTS, initialLeaveRequests);
      const merged = mergeRecordsByFreshness(local, items);
      saveStored(STORAGE_KEYS.LEAVE_REQUESTS, merged);
      notifyListeners();
    }
  });

  firebaseService.subscribeCollection<LeaveBalance & { id?: string }>('leaveBalances', (items) => {
    if (items && items.length > 0) {
      const local = loadStored<LeaveBalance[]>(STORAGE_KEYS.LEAVE_BALANCES, initialLeaveBalances);
      const byEmpId = new Map<string, LeaveBalance>();
      local.forEach(b => byEmpId.set(b.employee_id, b));
      items.forEach(remote => {
        const empId = remote.employee_id || remote.id;
        if (empId) {
          byEmpId.set(empId, { ...byEmpId.get(empId), ...remote, employee_id: empId });
        }
      });
      saveStored(STORAGE_KEYS.LEAVE_BALANCES, Array.from(byEmpId.values()));
      notifyListeners();
    }
  });

  firebaseService.subscribeCollection<PayrollPeriod>('payrollPeriods', (items) => {
    if (items && items.length > 0) {
      saveStored(STORAGE_KEYS.PAYROLL_PERIODS, items);
      notifyListeners();
    }
  });

  firebaseService.subscribeCollection<PayslipRecord>('payslips', (items) => {
    if (items && items.length > 0) {
      saveStored(STORAGE_KEYS.PAYSLIPS, items);
      notifyListeners();
    }
  });

  firebaseService.subscribeCollection<Announcement>('announcements', (items) => {
    if (items && items.length > 0) {
      saveStored(STORAGE_KEYS.ANNOUNCEMENTS, items);
      notifyListeners();
    }
  });

  firebaseService.subscribeCollection<AuditLog>('auditLogs', (items) => {
    if (items && items.length > 0) {
      saveStored(STORAGE_KEYS.AUDIT_LOGS, items);
      notifyListeners();
    }
  });

  firebaseService.subscribeCollection<WebsiteContent & { id?: string }>('websiteContent', (items) => {
    const corpDoc = items?.find(i => i.id === 'corporate_web') || items?.[0];
    if (corpDoc && corpDoc.homepage) {
      const normalized = db.normalizeWebsiteContent(corpDoc);
      saveStored(STORAGE_KEYS.WEBSITE_CONTENT, normalized);
      // Only refresh draft if there are no local unsaved draft modifications
      const currentDraft = loadStored<WebsiteContent | null>(STORAGE_KEYS.WEBSITE_DRAFT, null);
      if (!currentDraft || !currentDraft.is_draft_modified) {
        saveStored(STORAGE_KEYS.WEBSITE_DRAFT, { ...normalized, is_draft_modified: false });
      }
      notifyListeners();
    }
  });

  firebaseService.subscribeCollection<WebsiteMediaItem>('websiteMedia', (items) => {
    if (items && items.length > 0) {
      const localMedia = memoryWebsiteMediaCache ?? loadStored<WebsiteMediaItem[]>(STORAGE_KEYS.WEBSITE_MEDIA, initialWebsiteMedia);
      const byId = new Map<string, WebsiteMediaItem>();
      // Keep local uploads (including recent client logos) and merge remote cloud media
      localMedia.forEach(m => { if (m?.id) byId.set(m.id, m); });
      items.forEach(m => { if (m?.id) byId.set(m.id, m); });
      saveWebsiteMediaSafe(Array.from(byId.values()));
      notifyListeners();
    }
  });

  // Independent India Map Manager live published entries sync (strictly separate from Projects Manager)
  firebaseService.subscribePublishedIndiaMapEntries((remotePublished) => {
    const deletedSet = new Set(loadStored<string[]>(STORAGE_KEYS.DELETED_INDIA_MAP_ENTRIES, []));
    const localEntries = loadStored<IndiaMapEntry[]>(STORAGE_KEYS.INDIA_MAP_ENTRIES, []);
    const merged = mergeRecordsByFreshness(localEntries, remotePublished, deletedSet).sort((a, b) =>
      (b.updated_at || '').localeCompare(a.updated_at || '')
    );
    if (merged.length > 0 || remotePublished.length > 0) {
      saveStored(STORAGE_KEYS.INDIA_MAP_ENTRIES, merged);
      notifyListeners();
    }
  });

  // Live Client Logo Management sync (public visitors receive ONLY active logos; verified admins receive all)
  let hadRemoteActiveClientLogos = false;
  const syncClientLogoSubscription = () => {
    const isAdminAuth = hasVerifiedFirebaseAdminAuth();
    const nextScope = isAdminAuth ? 'admin_all' : 'public_active';
    if (clientLogosScopeKey === nextScope && clientLogosUnsubscribe) return;
    if (clientLogosUnsubscribe) {
      clientLogosUnsubscribe();
      clientLogosUnsubscribe = null;
    }
    clientLogosScopeKey = nextScope;

    const applyRemoteClients = (remoteItems: HomepageClientItem[], isFullAdminList: boolean) => {
      const deletedSet = new Set(loadStored<string[]>(STORAGE_KEYS.DELETED_CLIENT_LOGOS, []));
      const existingStored = loadStored<HomepageClientItem[] | null>(STORAGE_KEYS.CLIENT_LOGOS, null);
      const baseline = existingStored ?? db.getClientLogos();

      if (isFullAdminList) {
        if (remoteItems.length === 0 && baseline.length > 0) {
          return;
        }
        const merged = mergeRecordsByFreshness(baseline, remoteItems, deletedSet).sort((a, b) => {
          if (a.order_index !== b.order_index) return a.order_index - b.order_index;
          return (a.name || '').localeCompare(b.name || '');
        });
        memoryClientLogosCache = merged;
        saveStored(STORAGE_KEYS.CLIENT_LOGOS, merged);
        db.syncClientLogosToWebsiteCache(merged);
        notifyListeners();
      } else {
        if (remoteItems.length > 0) {
          hadRemoteActiveClientLogos = true;
        }
        // If Firestore has never had active client logos yet, preserve local state without wiping
        if (remoteItems.length === 0 && !hadRemoteActiveClientLogos) return;

        // Merge remote active cloud logos with local state without silently disabling locally uploaded logos
        const merged = mergeRecordsByFreshness(baseline, remoteItems, deletedSet).sort((a, b) => {
          if (a.order_index !== b.order_index) return a.order_index - b.order_index;
          return (a.name || '').localeCompare(b.name || '');
        });
        memoryClientLogosCache = merged;
        saveStored(STORAGE_KEYS.CLIENT_LOGOS, merged);
        db.syncClientLogosToWebsiteCache(merged);
        notifyListeners();
      }
    };

    if (isAdminAuth) {
      clientLogosUnsubscribe = firebaseService.subscribeAllClientLogos((items) => applyRemoteClients(items, true));
    } else {
      clientLogosUnsubscribe = firebaseService.subscribeActiveClientLogos((items) => applyRemoteClients(items, false));
    }
  };

  syncClientLogoSubscription();
  onAuthStateChanged(auth, () => {
    syncClientLogoSubscription();
    notifyListeners();
  });
}

export const db = {
  subscribe(cb: Listener): () => void {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },

  // --- SESSION & AUTHENTICATION ---
  getSession(): UserSession | null {
    return loadStored<UserSession | null>(STORAGE_KEYS.SESSION, null);
  },

  setSession(session: UserSession | null) {
    saveStored(STORAGE_KEYS.SESSION, session);
    syncAttendanceSubscription(session);
    if (!session) {
      inMemoryAdminToken = null;
    }
    notifyListeners();
  },

  setAdminAuthToken(token: string | null) {
    inMemoryAdminToken = token && token.trim().length > 0 ? token.trim() : null;
  },

  getAdminAuthToken(): string | null {
    return inMemoryAdminToken;
  },

  logout() {
    inMemoryAdminToken = null;
    this.setSession(null);
  },

  loginEmployee(email: string, password?: string): { success: boolean; session?: UserSession; error?: string } {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      return { success: false, error: 'Employee email or ID is required.' };
    }
    if (!password || password.trim().length < 3) {
      return { success: false, error: 'Please enter your account password (minimum 3 characters).' };
    }

    const employees = this.getEmployees();
    const existingEmp = employees.find(e => 
      e.email.toLowerCase() === trimmed ||
      e.employee_id.toLowerCase() === trimmed
    );

    if (existingEmp) {
      if (existingEmp.password && existingEmp.password !== password.trim()) {
        return { success: false, error: 'Invalid password for employee account. If you forgot your password, please click "Forgot Password?" below to reset it.' };
      }

      const user: Profile = {
        id: existingEmp.user_id,
        email: existingEmp.email.toLowerCase(),
        full_name: existingEmp.full_name,
        role: 'employee',
        phone: existingEmp.phone,
        created_at: existingEmp.created_at,
        updated_at: new Date().toISOString()
      };

      const session: UserSession = {
        user,
        employeeDetails: existingEmp,
        isPendingApplicant: false
      };

      this.setSession(session);
      this.logAction(user.full_name, user.email, 'EMPLOYEE_LOGIN', 'EmployeeDetails', existingEmp.id, `Employee ${existingEmp.employee_id} logged into portal.`);
      return { success: true, session };
    }

    // Check if it's a registered job applicant
    const applications = this.getJobApplications();
    const existingApp = applications.find(a => 
      a.email.toLowerCase() === trimmed ||
      a.application_number.toLowerCase() === trimmed
    );

    if (existingApp) {
      if (existingApp.password && existingApp.password !== password.trim()) {
        return { success: false, error: 'Invalid passcode for candidate tracking portal. Please check your passcode or click "Forgot Password?" to reset.' };
      }

      // If joined, see if we can find their enrolled employee profile
      if (existingApp.status === 'Joined' && existingApp.enrolled_employee_id) {
        const enrolledEmp = employees.find(e => e.employee_id === existingApp.enrolled_employee_id);
        if (enrolledEmp) {
          const user: Profile = {
            id: enrolledEmp.user_id,
            email: enrolledEmp.email.toLowerCase(),
            full_name: enrolledEmp.full_name,
            role: 'employee',
            phone: enrolledEmp.phone,
            created_at: enrolledEmp.created_at,
            updated_at: new Date().toISOString()
          };
          const session: UserSession = { user, employeeDetails: enrolledEmp, isPendingApplicant: false };
          this.setSession(session);
          return { success: true, session };
        }
      }

      // Candidate tracking session
      const user: Profile = {
        id: `applicant-${existingApp.id}`,
        email: existingApp.email.toLowerCase(),
        full_name: existingApp.full_name,
        role: 'employee',
        phone: existingApp.phone,
        created_at: existingApp.created_at,
        updated_at: new Date().toISOString()
      };

      const session: UserSession = {
        user,
        applicationDetails: existingApp,
        isPendingApplicant: true
      };

      this.setSession(session);
      this.logAction(user.full_name, user.email, 'APPLICANT_STATUS_CHECK', 'JobApplication', existingApp.id, `Candidate accessed tracking portal for application ${existingApp.application_number}.`);
      return { success: true, session };
    }

    return { success: false, error: 'Invalid employee email/ID, application tracking code, or account password. Please check your credentials.' };
  },

  trackApplication(identifier: string): { success: boolean; session?: UserSession; error?: string } {
    const trimmed = identifier.trim().toLowerCase();
    if (!trimmed) {
      return { success: false, error: 'Please enter your Application Tracking Code (e.g. APP-2026-101) or registered Email.' };
    }

    const applications = this.getJobApplications();
    const app = applications.find(a => 
      a.application_number.toLowerCase() === trimmed ||
      a.email.toLowerCase() === trimmed
    );

    if (!app) {
      return { success: false, error: `No registered application found matching "${identifier}". Please verify your Application Tracking Code (e.g., APP-2026-101) or submit a new registration.` };
    }

    const employees = this.getEmployees();
    if (app.status === 'Joined' && app.enrolled_employee_id) {
      const enrolledEmp = employees.find(e => e.employee_id === app.enrolled_employee_id);
      if (enrolledEmp) {
        const user: Profile = {
          id: enrolledEmp.user_id,
          email: enrolledEmp.email.toLowerCase(),
          full_name: enrolledEmp.full_name,
          role: 'employee',
          phone: enrolledEmp.phone,
          created_at: enrolledEmp.created_at,
          updated_at: new Date().toISOString()
        };
        const session: UserSession = { user, employeeDetails: enrolledEmp, isPendingApplicant: false };
        this.setSession(session);
        return { success: true, session };
      }
    }

    const user: Profile = {
      id: `applicant-${app.id}`,
      email: app.email.toLowerCase(),
      full_name: app.full_name,
      role: 'employee',
      phone: app.phone,
      created_at: app.created_at,
      updated_at: new Date().toISOString()
    };

    const session: UserSession = {
      user,
      applicationDetails: app,
      isPendingApplicant: true
    };

    this.setSession(session);
    this.logAction(user.full_name, user.email, 'APPLICANT_STATUS_CHECK', 'JobApplication', app.id, `Candidate tracked application status for ${app.application_number}.`);
    return { success: true, session };
  },

  resetEmployeePassword(identifier: string, newPassword: string): { success: boolean; message?: string; error?: string } {
    const trimmed = identifier.trim().toLowerCase();
    if (!trimmed) {
      return { success: false, error: 'Please enter your registered Employee Email Address or Employee ID.' };
    }
    if (!newPassword || newPassword.trim().length < 4) {
      return { success: false, error: 'New password must be at least 4 characters long.' };
    }

    const employees = this.getEmployees();
    const idx = employees.findIndex(e => 
      e.email.toLowerCase() === trimmed ||
      e.employee_id.toLowerCase() === trimmed
    );

    if (idx >= 0) {
      employees[idx] = {
        ...employees[idx],
        password: newPassword.trim(),
        updated_at: new Date().toISOString()
      };
      saveStored(STORAGE_KEYS.EMPLOYEES, employees);
      syncDocInBackground('employees', employees[idx]);
      this.logAction(employees[idx].full_name, employees[idx].email, 'PASSWORD_RESET', 'EmployeeDetails', employees[idx].id, `Password reset successfully for ${employees[idx].employee_id}.`);
      notifyListeners();
      return { success: true, message: `Password reset successfully for ${employees[idx].full_name} (${employees[idx].employee_id}). You can now log in with your new password.` };
    }

    // Check job applications
    const applications = this.getJobApplications();
    const appIdx = applications.findIndex(a => 
      a.email.toLowerCase() === trimmed ||
      a.application_number.toLowerCase() === trimmed
    );

    if (appIdx >= 0) {
      applications[appIdx] = {
        ...applications[appIdx],
        password: newPassword.trim(),
        updated_at: new Date().toISOString()
      };
      saveStored(STORAGE_KEYS.APPLICATIONS, applications);
      syncDocInBackground('jobApplications', applications[appIdx]);
      this.logAction(applications[appIdx].full_name, applications[appIdx].email, 'APPLICANT_PASSWORD_RESET', 'JobApplication', applications[appIdx].id, `Password reset for application ${applications[appIdx].application_number}.`);
      notifyListeners();
      return { success: true, message: `Access passcode updated for Application ${applications[appIdx].application_number}. You can now log in with your new password.` };
    }

    return { success: false, error: 'No employee record or job application found matching the entered email or ID.' };
  },

  loginManager(email: string, passCode?: string): { success: boolean; session?: UserSession; error?: string } {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      return { success: false, error: 'Authorized managerial email is required.' };
    }
    if (!passCode || passCode.trim().length < 4) {
      return { success: false, error: 'Please enter your administrative security password (minimum 4 characters).' };
    }

    const managers = this.getManagers();
    const mgr = managers.find(m => m.email.toLowerCase() === trimmed);

    if (!mgr) {
      return { success: false, error: 'Access denied: Unauthorized management credentials. This ERP console is strictly restricted to authorized company executives and department managers.' };
    }

    if (mgr.password && mgr.password !== passCode.trim()) {
      return { success: false, error: 'Invalid administrative security password. Click "Forgot Password?" to reset your credentials.' };
    }

    const user: Profile = {
      id: mgr.user_id,
      email: mgr.email,
      full_name: mgr.full_name,
      role: mgr.role,
      created_at: mgr.created_at,
      updated_at: new Date().toISOString()
    };

    const session: UserSession = {
      user,
      managerDetails: mgr
    };

    this.setSession(session);
    this.logAction(user.full_name, user.email, 'MANAGER_LOGIN', 'ManagerAccount', mgr.id, `Manager ${mgr.manager_code} (${mgr.role}) authenticated into Company Management ERP.`);
    return { success: true, session };
  },

  resetManagerPassword(email: string, newPassword: string): { success: boolean; message?: string; error?: string } {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      return { success: false, error: 'Please enter your authorized managerial email address.' };
    }
    if (!newPassword || newPassword.trim().length < 4) {
      return { success: false, error: 'New administrative password must be at least 4 characters long.' };
    }

    const managers = this.getManagers();
    const idx = managers.findIndex(m => m.email.toLowerCase() === trimmed);

    if (idx >= 0) {
      managers[idx] = {
        ...managers[idx],
        password: newPassword.trim()
      };
      saveStored(STORAGE_KEYS.MANAGERS, managers);
      this.logAction(managers[idx].full_name, managers[idx].email, 'MANAGER_PASSWORD_RESET', 'ManagerAccount', managers[idx].id, `Administrative password updated for Manager ${managers[idx].manager_code}.`);
      notifyListeners();
      return { success: true, message: `Administrative password updated successfully for ${managers[idx].full_name}. You can now access the ERP Console.` };
    }

    return { success: false, error: 'No authorized manager account found for the entered email address.' };
  },

  // --- 1. EMPLOYEE MANAGEMENT ---
  getEmployees(): EmployeeDetails[] {
    return loadStored<EmployeeDetails[]>(STORAGE_KEYS.EMPLOYEES, initialEmployees);
  },

  getEmployeeById(id: string): EmployeeDetails | undefined {
    return this.getEmployees().find(e => e.id === id || e.employee_id === id);
  },

  generateNextEmployeeId(): string {
    const list = this.getEmployees();
    let maxNum = 100;
    list.forEach(emp => {
      const match = emp.employee_id.match(/FSTP-EMP-(\d+)/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxNum) maxNum = num;
      }
    });
    return `FSTP-EMP-${maxNum + 1}`;
  },

  addEmployee(empData: Omit<EmployeeDetails, 'id' | 'employee_id' | 'created_at' | 'updated_at'>): EmployeeDetails {
    const list = this.getEmployees();
    const newId = `emp-${Date.now()}`;
    const newEmployeeId = this.generateNextEmployeeId();
    const nowIso = new Date().toISOString();

    const newEmp: EmployeeDetails = {
      ...empData,
      id: newId,
      employee_id: newEmployeeId,
      full_name: (empData.full_name || 'Employee').trim().slice(0, 120),
      email: (empData.email || `${newEmployeeId.toLowerCase()}@flashsolar.in`).trim().toLowerCase().slice(0, 254),
      employment_status: empData.employment_status || 'Active',
      password: empData.password || 'FlashSolar@123',
      created_at: nowIso,
      updated_at: nowIso
    };

    list.unshift(newEmp);
    saveStored(STORAGE_KEYS.EMPLOYEES, list);
    syncDocInBackground('employees', newEmp);

    // Initialize leave balance
    this.initializeLeaveBalance(newEmp.employee_id);

    this.logAction('Manager', 'admin@flashsolar.in', 'EMPLOYEE_ADDED', 'EmployeeDetails', newEmp.id, `Created employee record ${newEmp.employee_id} (${newEmp.full_name}).`);
    notifyListeners();
    return newEmp;
  },

  updateEmployee(id: string, updates: Partial<EmployeeDetails>): EmployeeDetails | undefined {
    const list = this.getEmployees();
    const idx = list.findIndex(e => e.id === id || e.employee_id === id);
    if (idx >= 0) {
      const existing = list[idx];
      const nextFullName = (updates.full_name !== undefined ? updates.full_name : existing.full_name).trim().slice(0, 120) || existing.full_name;
      const nextEmail = (updates.email !== undefined ? updates.email : existing.email).trim().toLowerCase().slice(0, 254) || existing.email;

      list[idx] = {
        ...existing,
        ...updates,
        id: existing.id,
        employee_id: existing.employee_id,
        full_name: nextFullName,
        email: nextEmail,
        employment_status: updates.employment_status || existing.employment_status || 'Active',
        updated_at: new Date().toISOString()
      };
      saveStored(STORAGE_KEYS.EMPLOYEES, list);
      syncDocInBackground('employees', list[idx]);

      // Sync active session if this employee is logged in
      const session = this.getSession();
      if (
        session &&
        (session.employeeDetails?.id === list[idx].id ||
          session.employeeDetails?.employee_id === list[idx].employee_id)
      ) {
        session.employeeDetails = list[idx];
        session.user.full_name = list[idx].full_name;
        session.user.email = list[idx].email;
        session.user.phone = list[idx].phone;
        this.setSession(session);
      }

      this.logAction(
        session?.user.full_name || 'Manager',
        session?.user.email || 'admin@flashsolar.in',
        'EMPLOYEE_UPDATED',
        'EmployeeDetails',
        list[idx].id,
        `Updated profile records for ${list[idx].employee_id}.`
      );
      notifyListeners();
      return list[idx];
    }
    return undefined;
  },

  archiveEmployee(id: string, reason: string): void {
    const emp = this.getEmployeeById(id);
    if (emp) {
      this.updateEmployee(id, { employment_status: 'Archived' });
      this.logAction('Manager', 'admin@flashsolar.in', 'EMPLOYEE_ARCHIVED', 'EmployeeDetails', id, `Archived employee ${emp.employee_id}. Reason: ${reason}`);
    }
  },

  deleteEmployee(id: string): void {
    const target = this.getEmployeeById(id);
    const targetDocId = target?.id || id;
    const deletedIds = new Set(loadStored<string[]>(STORAGE_KEYS.DELETED_EMPLOYEES, []));
    deletedIds.add(targetDocId);
    saveStored(STORAGE_KEYS.DELETED_EMPLOYEES, Array.from(deletedIds));

    const list = this.getEmployees().filter(e => e.id !== targetDocId && e.employee_id !== id);
    saveStored(STORAGE_KEYS.EMPLOYEES, list);
    if (hasVerifiedFirebaseAdminAuth()) {
      firebaseService.deleteDocument('employees', targetDocId).catch((err) => {
        console.warn(`Firestore employees/${targetDocId} delete warning:`, err instanceof Error ? err.message : err);
      });
    }
    this.logAction('Manager', 'admin@flashsolar.in', 'EMPLOYEE_DELETED', 'EmployeeDetails', targetDocId, `Permanently removed employee record ${targetDocId}.`);
    notifyListeners();
  },

  // --- 2. ATTENDANCE MANAGEMENT ---
  getAttendance(): AttendanceRecord[] {
    const session = this.getSession();
    return this.getAttendanceForSession(session);
  },

  getAttendanceForSession(session: UserSession | null): AttendanceRecord[] {
    if (!session) return [];
    const list = getRawAttendance();
    if (session.user.role === 'employee') {
      const empId = session.employeeDetails?.employee_id;
      if (!empId) return [];
      return list.filter(a => a.employee_id === empId);
    }
    const isAuthorizedManager =
      session.user.role === 'super_admin' ||
      session.managerDetails?.can_manage_attendance !== false;
    if (!isAuthorizedManager) return [];
    return list;
  },

  getTodayAttendanceForEmployee(employeeId: string, dateStr: string = getLocalDateString()): AttendanceRecord | undefined {
    const session = this.getSession();
    if (!session) return undefined;
    if (session.user.role === 'employee' && session.employeeDetails?.employee_id !== employeeId) {
      return undefined;
    }
    const list = getRawAttendance();
    return (
      list.find(a => a.employee_id === employeeId && (a.attendance_date || a.date) === dateStr) ||
      list.find(a => a.employee_id === employeeId && a.attendance_status === 'ACTIVE')
    );
  },

  async punchInWithGps(
    employee: EmployeeDetails,
    gps: GpsCaptureResult
  ): Promise<{ success: boolean; record?: AttendanceRecord; error?: string }> {
    const session = this.getSession();
    if (
      !session ||
      session.user.role !== 'employee' ||
      session.isPendingApplicant ||
      session.employeeDetails?.employee_id !== employee.employee_id
    ) {
      return {
        success: false,
        error: 'Unauthorized attendance action: employees can only punch attendance for their own authenticated account.'
      };
    }

    if (
      gps.eventType !== 'PUNCH_IN' ||
      !Number.isFinite(gps.latitude) ||
      !Number.isFinite(gps.longitude) ||
      !Number.isFinite(gps.accuracy) ||
      gps.accuracy <= 0
    ) {
      return {
        success: false,
        error: 'Verified GPS coordinates and accuracy are required to Punch In.'
      };
    }

    const todayStr = getLocalDateString();
    const rawList = getRawAttendance();
    const existingActive = rawList.find(
      a => a.employee_id === employee.employee_id && a.attendance_status === 'ACTIVE'
    );
    if (existingActive) {
      return {
        success: false,
        error: `Active work session already open since ${existingActive.check_in} (${existingActive.attendance_date || existingActive.date}). Please Punch Out before starting a new session.`
      };
    }

    const existingToday = rawList.find(
      a => a.employee_id === employee.employee_id && (a.attendance_date || a.date) === todayStr
    );
    if (existingToday) {
      return {
        success: false,
        error: `Attendance session for ${todayStr} is already ${existingToday.attendance_status === 'COMPLETED' ? 'completed' : 'recorded'}. Duplicate punch-in is not allowed.`
      };
    }

    const now = new Date();
    const displayCheckIn = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const verificationStatus = classifyLocationVerification(gps.accuracy);
    const deterministicId = `att_${employee.employee_id}_${todayStr}`;
    const serverIsoNow = now.toISOString();

    const newRecord: AttendanceRecord = {
      id: deterministicId,
      employee_id: employee.employee_id,
      employee_name: employee.full_name,
      department: employee.department_id,
      date: todayStr,
      attendance_date: todayStr,
      check_in: displayCheckIn,
      punch_in_time: serverIsoNow,
      punch_in_latitude: gps.latitude,
      punch_in_longitude: gps.longitude,
      punch_in_accuracy: gps.accuracy,
      punch_in_location_timestamp: gps.locationTimestamp,
      attendance_status: 'ACTIVE',
      location_verification_status: verificationStatus,
      last_event_type: 'PUNCH_IN',
      work_hours: 0,
      overtime_hours: 0,
      status: 'Present',
      site_location: employee.work_location,
      is_corrected: false,
      marked_by: employee.full_name,
      created_at: serverIsoNow,
      updated_at: serverIsoNow
    };

    try {
      await firebaseService.punchInAttendanceTx(newRecord);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('offline') || msg.includes('Failed to get document because the client is offline')) {
        // Offline local queue fallback only for genuine offline transport
        console.warn('Firestore offline during punch-in; storing verified GPS punch locally.');
      } else {
        return {
          success: false,
          error: 'Punch In rejected by attendance server. Duplicate or invalid attendance session blocked.'
        };
      }
    }

    const updated = [newRecord, ...rawList.filter(r => r.id !== newRecord.id)];
    saveStored(STORAGE_KEYS.ATTENDANCE, updated);
    this.logAction(
      employee.full_name,
      employee.email,
      'ATTENDANCE_PUNCH_IN',
      'AttendanceRecord',
      newRecord.id,
      `GPS-verified PUNCH_IN for ${employee.employee_id} (${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)}, ±${gps.accuracy}m).`
    );
    notifyListeners();
    return { success: true, record: newRecord };
  },

  async punchOutWithGps(
    employee: EmployeeDetails,
    gps: GpsCaptureResult
  ): Promise<{ success: boolean; record?: AttendanceRecord; error?: string }> {
    const session = this.getSession();
    if (
      !session ||
      session.user.role !== 'employee' ||
      session.isPendingApplicant ||
      session.employeeDetails?.employee_id !== employee.employee_id
    ) {
      return {
        success: false,
        error: 'Unauthorized attendance action: employees can only punch out for their own authenticated account.'
      };
    }

    if (
      gps.eventType !== 'PUNCH_OUT' ||
      !Number.isFinite(gps.latitude) ||
      !Number.isFinite(gps.longitude) ||
      !Number.isFinite(gps.accuracy) ||
      gps.accuracy <= 0
    ) {
      return {
        success: false,
        error: 'Verified GPS coordinates and accuracy are required to Punch Out.'
      };
    }

    const todayStr = getLocalDateString();
    const rawList = getRawAttendance();
    const activeIdx = rawList.findIndex(
      a =>
        a.employee_id === employee.employee_id &&
        ((a.attendance_date || a.date) === todayStr || a.attendance_status === 'ACTIVE') &&
        !a.punch_out_time &&
        a.attendance_status !== 'COMPLETED'
    );

    if (activeIdx < 0) {
      return {
        success: false,
        error: 'Cannot Punch Out without an active Punch In session.'
      };
    }

    const current = rawList[activeIdx];
    const now = new Date();
    const displayCheckOut = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const punchInMs = current.punch_in_time ? Date.parse(current.punch_in_time) : NaN;
    const elapsedHours = Number.isFinite(punchInMs)
      ? Math.max(0, Math.min(24, Math.round(((now.getTime() - punchInMs) / 3600000) * 100) / 100))
      : 8;
    const overtimeHours = elapsedHours > 8 ? Math.round((elapsedHours - 8) * 100) / 100 : 0;
    const outVerification = classifyLocationVerification(gps.accuracy);
    const combinedVerification =
      current.location_verification_status === 'Low Accuracy GPS' || outVerification === 'Low Accuracy GPS'
        ? 'Low Accuracy GPS'
        : (current.location_verification_status === 'High Accuracy GPS' && outVerification === 'High Accuracy GPS')
          ? 'High Accuracy GPS'
          : 'Verified GPS';

    const updates = {
      check_out: displayCheckOut,
      punch_out_latitude: gps.latitude,
      punch_out_longitude: gps.longitude,
      punch_out_accuracy: gps.accuracy,
      punch_out_location_timestamp: gps.locationTimestamp,
      location_verification_status: combinedVerification,
      work_hours: elapsedHours,
      overtime_hours: overtimeHours
    };

    try {
      await firebaseService.punchOutAttendanceTx(current.id, updates);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('offline') || msg.includes('Failed to get document because the client is offline')) {
        console.warn('Firestore offline during punch-out; storing verified GPS punch-out locally.');
      } else {
        return {
          success: false,
          error: 'Punch Out rejected by attendance server. Active session not found or already completed.'
        };
      }
    }

    const completedRecord: AttendanceRecord = {
      ...current,
      check_out: displayCheckOut,
      punch_out_time: now.toISOString(),
      punch_out_latitude: gps.latitude,
      punch_out_longitude: gps.longitude,
      punch_out_accuracy: gps.accuracy,
      punch_out_location_timestamp: gps.locationTimestamp,
      attendance_status: 'COMPLETED',
      location_verification_status: combinedVerification,
      last_event_type: 'PUNCH_OUT',
      work_hours: elapsedHours,
      overtime_hours: overtimeHours,
      updated_at: now.toISOString()
    };

    rawList[activeIdx] = completedRecord;
    saveStored(STORAGE_KEYS.ATTENDANCE, rawList);
    this.logAction(
      employee.full_name,
      employee.email,
      'ATTENDANCE_PUNCH_OUT',
      'AttendanceRecord',
      completedRecord.id,
      `GPS-verified PUNCH_OUT for ${employee.employee_id} (${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)}, ±${gps.accuracy}m, ${elapsedHours} hrs).`
    );
    notifyListeners();
    return { success: true, record: completedRecord };
  },

  markAttendance(record: Omit<AttendanceRecord, 'id'>): AttendanceRecord {
    const list = getRawAttendance();
    const newRecord: AttendanceRecord = {
      ...record,
      id: `att-${Date.now()}`
    };
    list.unshift(newRecord);
    saveStored(STORAGE_KEYS.ATTENDANCE, list);
    firebaseService.setDocument('attendance', newRecord);
    this.logAction(record.marked_by || 'Staff', 'admin@flashsolar.in', 'ATTENDANCE_MARKED', 'AttendanceRecord', newRecord.id, `Marked attendance for ${record.employee_name} on ${record.date} as ${record.status}.`);
    notifyListeners();
    return newRecord;
  },

  correctAttendance(id: string, updates: Partial<AttendanceRecord>, managerName: string, reason: string): void {
    const session = this.getSession();
    if (!session || session.user.role === 'employee') return;
    const list = getRawAttendance();
    const idx = list.findIndex(a => a.id === id);
    if (idx >= 0) {
      // Preserve immutable GPS coordinates & original timestamps during corrections
      const {
        punch_in_latitude: _piLat,
        punch_in_longitude: _piLng,
        punch_in_accuracy: _piAcc,
        punch_in_time: _piTime,
        punch_in_location_timestamp: _piLocTs,
        punch_out_latitude: _poLat,
        punch_out_longitude: _poLng,
        punch_out_accuracy: _poAcc,
        punch_out_time: _poTime,
        punch_out_location_timestamp: _poLocTs,
        ...safeUpdates
      } = updates;

      list[idx] = {
        ...list[idx],
        ...safeUpdates,
        is_corrected: true,
        correction_reason: reason
      };
      saveStored(STORAGE_KEYS.ATTENDANCE, list);
      if (hasVerifiedFirebaseAdminAuth()) {
        firebaseService.updateDocument('attendance', list[idx].id, {
          ...safeUpdates,
          is_corrected: true,
          correction_reason: reason
        }).catch((err) => {
          console.warn('Attendance correction remote sync skipped:', err?.message);
        });
      }
      this.logAction(managerName, 'admin@flashsolar.in', 'ATTENDANCE_CORRECTED', 'AttendanceRecord', id, `Corrected attendance for ${list[idx].employee_name}. Reason: ${reason}`);
      notifyListeners();
    }
  },

  getCorrectionRequests(): AttendanceCorrectionRequest[] {
    return loadStored<AttendanceCorrectionRequest[]>(STORAGE_KEYS.CORRECTION_REQUESTS, initialCorrectionRequests);
  },

  submitCorrectionRequest(req: Omit<AttendanceCorrectionRequest, 'id' | 'status' | 'created_at'>): AttendanceCorrectionRequest {
    const list = this.getCorrectionRequests();
    const newReq: AttendanceCorrectionRequest = {
      ...req,
      id: `cor-${Date.now()}`,
      status: 'Pending',
      created_at: new Date().toISOString()
    };
    list.unshift(newReq);
    saveStored(STORAGE_KEYS.CORRECTION_REQUESTS, list);
    syncDocInBackground('attendanceCorrections', newReq);
    this.logAction(req.employee_name, 'employee@flashsolar.in', 'ATTENDANCE_CORRECTION_REQUESTED', 'AttendanceCorrectionRequest', newReq.id, `Requested attendance correction for ${req.date}.`);
    notifyListeners();
    return newReq;
  },

  reviewCorrectionRequest(id: string, status: 'Approved' | 'Rejected', managerName: string, remarks: string): void {
    const list = this.getCorrectionRequests();
    const idx = list.findIndex(c => c.id === id);
    if (idx >= 0) {
      list[idx].status = status;
      list[idx].reviewed_by = managerName;
      list[idx].review_remarks = remarks;
      saveStored(STORAGE_KEYS.CORRECTION_REQUESTS, list);
      syncDocInBackground('attendanceCorrections', list[idx]);

      if (status === 'Approved') {
        // Also update the actual attendance record
        const attList = getRawAttendance();
        const att = attList.find(a => a.employee_id === list[idx].employee_id && a.date === list[idx].date);
        if (att) {
          att.status = list[idx].requested_status;
          att.check_in = list[idx].requested_check_in;
          att.check_out = list[idx].requested_check_out;
          att.is_corrected = true;
          att.correction_reason = `Approved correction: ${list[idx].reason}`;
          saveStored(STORAGE_KEYS.ATTENDANCE, attList);
        }
      }

      this.logAction(managerName, 'admin@flashsolar.in', 'CORRECTION_REVIEWED', 'AttendanceCorrectionRequest', id, `${status} attendance correction for ${list[idx].employee_name}.`);
      notifyListeners();
    }
  },

  reviewCorrection(id: string, status: 'Approved' | 'Rejected', remarks: string, managerName: string = 'Operations Manager'): void {
    this.reviewCorrectionRequest(id, status, managerName, remarks);
  },

  // --- 3. SALARY & PAYROLL MANAGEMENT ---
  getSalaryStructures(): SalaryStructure[] {
    return loadStored<SalaryStructure[]>(STORAGE_KEYS.SALARY_STRUCTURES, initialSalaryStructures);
  },

  updateSalaryStructure(structure: SalaryStructure): void {
    const list = this.getSalaryStructures();
    const idx = list.findIndex(s => s.id === structure.id);
    if (idx >= 0) {
      list[idx] = structure;
    } else {
      list.push(structure);
    }
    saveStored(STORAGE_KEYS.SALARY_STRUCTURES, list);
    notifyListeners();
  },

  getPayrollPeriods(): PayrollPeriod[] {
    return loadStored<PayrollPeriod[]>(STORAGE_KEYS.PAYROLL_PERIODS, initialPayrollPeriods);
  },

  getPayslips(): PayslipRecord[] {
    return loadStored<PayslipRecord[]>(STORAGE_KEYS.PAYSLIPS, initialPayslips);
  },

  getPayslipsByEmployee(empId: string): PayslipRecord[] {
    return this.getPayslips().filter(p => p.employee_id === empId);
  },

  processMonthlyPayroll(monthYear: string, managerName: string): PayrollPeriod {
    const employees = this.getEmployees().filter(e => e.employment_status === 'Active' || e.employment_status === 'On Probation');
    const structures = this.getSalaryStructures();
    const advances = this.getAdvances();
    const loans = this.getLoans();
    const payslips = this.getPayslips().filter(p => p.month_year !== monthYear);

    let totalPayout = 0;
    const periodId = `pay-per-${monthYear.toLowerCase().replace(/\s+/g, '-')}`;

    employees.forEach(emp => {
      const struct = structures.find(s => s.id === emp.salary_structure_id) || structures[0];
      
      // Calculate payable days from attendance
      const attendance = this.getAttendance().filter(a => a.employee_id === emp.employee_id);
      const presentCount = attendance.filter(a => a.status === 'Present' || a.status === 'On Site Duty').length;
      const absentCount = attendance.filter(a => a.status === 'Absent').length;
      const totalWorkingDays = 26;
      const payableDays = Math.max(1, totalWorkingDays - absentCount);

      const ratio = payableDays / totalWorkingDays;
      const basic = Math.round(struct.basic_salary * ratio);
      const hra = Math.round(struct.hra * ratio);
      const travel = Math.round(struct.travel_allowance * ratio);
      const special = Math.round(struct.special_allowance * ratio);
      const other = Math.round(struct.other_allowances * ratio);

      // Overtime
      const otHours = attendance.reduce((sum, a) => sum + (a.overtime_hours || 0), 0);
      const otPay = Math.round(otHours * struct.overtime_hourly_rate);

      const gross = basic + hra + travel + special + other + otPay;

      // Deductions
      const pf = Math.round((basic * struct.pf_deduction_percent) / 100);
      const esi = Math.round((gross * struct.esi_deduction_percent) / 100);

      // Check active advance recovery
      const activeAdv = advances.find(a => a.employee_id === emp.employee_id && (a.status === 'Active' || a.status === 'Approved') && a.outstanding_balance > 0);
      let advanceRecovery = 0;
      if (activeAdv) {
        advanceRecovery = Math.min(activeAdv.recovery_per_month, activeAdv.outstanding_balance);
        activeAdv.outstanding_balance -= advanceRecovery;
        activeAdv.total_recovered += advanceRecovery;
        if (activeAdv.outstanding_balance <= 0) activeAdv.status = 'Recovered';
      }

      // Check active loan recovery
      const activeLoan = loans.find(l => l.employee_id === emp.employee_id && l.status === 'Active' && l.outstanding_balance > 0);
      let loanRecovery = 0;
      if (activeLoan) {
        loanRecovery = Math.min(activeLoan.monthly_emi, activeLoan.outstanding_balance);
        activeLoan.outstanding_balance -= loanRecovery;
        if (activeLoan.outstanding_balance <= 0) activeLoan.status = 'Closed';
      }

      const totalDeductions = pf + esi + advanceRecovery + loanRecovery;
      const netSalary = gross - totalDeductions;
      totalPayout += netSalary;

      const slip: PayslipRecord = {
        id: `slip-${emp.employee_id}-${monthYear.replace(/\s+/g, '-')}`,
        payroll_period_id: periodId,
        month_year: monthYear,
        employee_id: emp.employee_id,
        employee_name: emp.full_name,
        department: emp.department_id,
        designation: emp.designation_id,
        bank_name: emp.bank_name,
        bank_account: emp.bank_account_number,
        pan_number: emp.pan_number,
        total_working_days: totalWorkingDays,
        payable_days: payableDays,
        present_days: presentCount || 25,
        absent_days: absentCount,
        overtime_hours: otHours,
        basic_salary: basic,
        hra,
        travel_allowance: travel,
        special_allowance: special,
        other_allowances: other,
        overtime_payment: otPay,
        bonus: 0,
        incentives: 0,
        reimbursements: 0,
        gross_earnings: gross,
        pf_deduction: pf,
        esi_deduction: esi,
        other_deductions: 0,
        advance_recovery: advanceRecovery,
        loan_recovery: loanRecovery,
        total_deductions: totalDeductions,
        net_salary: netSalary,
        status: 'Processed'
      };

      payslips.push(slip);
    });

    saveStored(STORAGE_KEYS.PAYSLIPS, payslips);
    saveStored(STORAGE_KEYS.ADVANCES, advances);
    saveStored(STORAGE_KEYS.LOANS, loans);

    const periods = this.getPayrollPeriods();
    const existingIdx = periods.findIndex(p => p.month_year === monthYear);
    const newPeriod: PayrollPeriod = {
      id: periodId,
      month_year: monthYear,
      start_date: new Date().toISOString().split('T')[0],
      end_date: new Date().toISOString().split('T')[0],
      total_working_days: 26,
      total_employees: employees.length,
      total_payout: totalPayout,
      status: 'Processed',
      locked: false
    };

    if (existingIdx >= 0) {
      periods[existingIdx] = newPeriod;
    } else {
      periods.unshift(newPeriod);
    }
    saveStored(STORAGE_KEYS.PAYROLL_PERIODS, periods);

    this.logAction(managerName, 'accounts@flashsolar.in', 'PAYROLL_PROCESSED', 'PayrollPeriod', periodId, `Calculated payroll for ${monthYear} (${employees.length} employees, total payout ₹${totalPayout.toLocaleString()}).`);
    notifyListeners();
    return newPeriod;
  },

  updatePayrollStatus(periodId: string, status: 'Draft' | 'Processed' | 'Approved' | 'Paid', paymentRef?: string, managerName?: string): void {
    const periods = this.getPayrollPeriods();
    const idx = periods.findIndex(p => p.id === periodId);
    if (idx >= 0) {
      periods[idx].status = status;
      if (status === 'Paid') {
        periods[idx].locked = true;
        periods[idx].payment_date = new Date().toISOString().split('T')[0];
        periods[idx].payment_reference = paymentRef || `NEFT-FSTP-SAL-${Date.now()}`;
      }
      saveStored(STORAGE_KEYS.PAYROLL_PERIODS, periods);

      // Update associated payslips
      const slips = this.getPayslips();
      slips.forEach(s => {
        if (s.payroll_period_id === periodId) {
          s.status = status;
          if (status === 'Paid') {
            s.payment_date = periods[idx].payment_date;
            s.payment_reference = periods[idx].payment_reference;
          }
        }
      });
      saveStored(STORAGE_KEYS.PAYSLIPS, slips);

      this.logAction(managerName || 'Manager', 'accounts@flashsolar.in', 'PAYROLL_STATUS_UPDATED', 'PayrollPeriod', periodId, `Updated payroll period status to ${status}.`);
      notifyListeners();
    }
  },

  // --- 4. SALARY ADVANCE & LOANS ---
  getAdvances(): SalaryAdvance[] {
    return loadStored<SalaryAdvance[]>(STORAGE_KEYS.ADVANCES, initialAdvances);
  },

  requestSalaryAdvance(req: Omit<SalaryAdvance, 'id' | 'outstanding_balance' | 'total_recovered' | 'status'>): SalaryAdvance {
    const list = this.getAdvances();
    const newAdv: SalaryAdvance = {
      ...req,
      id: `adv-${Date.now()}`,
      outstanding_balance: req.amount,
      total_recovered: 0,
      status: 'Pending'
    };
    list.unshift(newAdv);
    saveStored(STORAGE_KEYS.ADVANCES, list);
    syncDocInBackground('advances', newAdv);
    this.logAction(req.employee_name, 'employee@flashsolar.in', 'ADVANCE_REQUESTED', 'SalaryAdvance', newAdv.id, `Submitted request for ₹${req.amount.toLocaleString()} salary advance.`);
    notifyListeners();
    return newAdv;
  },

  approveSalaryAdvance(id: string, status: 'Approved' | 'Rejected', managerName: string): void {
    const list = this.getAdvances();
    const idx = list.findIndex(a => a.id === id);
    if (idx >= 0) {
      list[idx].status = status === 'Approved' ? 'Active' : 'Rejected';
      list[idx].approved_by = managerName;
      saveStored(STORAGE_KEYS.ADVANCES, list);
      syncDocInBackground('advances', list[idx]);
      this.logAction(managerName, 'accounts@flashsolar.in', 'ADVANCE_APPROVAL', 'SalaryAdvance', id, `${status} salary advance request for ${list[idx].employee_name}.`);
      notifyListeners();
    }
  },

  getLoans(): EmployeeLoan[] {
    return loadStored<EmployeeLoan[]>(STORAGE_KEYS.LOANS, initialLoans);
  },

  addLoan(loanData: Omit<EmployeeLoan, 'id' | 'outstanding_balance' | 'status'>): EmployeeLoan {
    const list = this.getLoans();
    const newLoan: EmployeeLoan = {
      ...loanData,
      id: `loan-${Date.now()}`,
      outstanding_balance: loanData.principal_amount,
      status: 'Active'
    };
    list.unshift(newLoan);
    saveStored(STORAGE_KEYS.LOANS, list);
    syncDocInBackground('loans', newLoan);
    notifyListeners();
    return newLoan;
  },

  // --- 5. LEAVE MANAGEMENT ---
  getLeaveTypes(): LeaveType[] {
    return loadStored<LeaveType[]>(STORAGE_KEYS.LEAVE_TYPES, initialLeaveTypes);
  },

  getLeaveBalances(): LeaveBalance[] {
    return loadStored<LeaveBalance[]>(STORAGE_KEYS.LEAVE_BALANCES, initialLeaveBalances);
  },

  getLeaveBalance(empId: string): LeaveBalance {
    const balances = this.getLeaveBalances();
    let bal = balances.find(b => b.employee_id === empId);
    if (!bal) {
      bal = {
        employee_id: empId,
        casual_leave_quota: 12,
        casual_leave_taken: 0,
        sick_leave_quota: 10,
        sick_leave_taken: 0,
        earned_leave_quota: 15,
        earned_leave_taken: 0,
        unpaid_leave_taken: 0
      };
      balances.push(bal);
      saveStored(STORAGE_KEYS.LEAVE_BALANCES, balances);
      syncDocInBackground('leaveBalances', { id: empId, ...bal });
    }
    return bal;
  },

  initializeLeaveBalance(empId: string) {
    this.getLeaveBalance(empId);
  },

  getLeaveRequests(): LeaveRequest[] {
    return loadStored<LeaveRequest[]>(STORAGE_KEYS.LEAVE_REQUESTS, initialLeaveRequests);
  },

  submitLeaveRequest(req: Omit<LeaveRequest, 'id' | 'status' | 'created_at'>): LeaveRequest {
    const list = this.getLeaveRequests();
    const newReq: LeaveRequest = {
      ...req,
      id: `lr-${Date.now()}`,
      status: 'Pending',
      created_at: new Date().toISOString()
    };
    list.unshift(newReq);
    saveStored(STORAGE_KEYS.LEAVE_REQUESTS, list);
    syncDocInBackground('leaveRequests', newReq);
    this.logAction(req.employee_name, 'employee@flashsolar.in', 'LEAVE_REQUESTED', 'LeaveRequest', newReq.id, `Applied for ${req.days_count} days ${req.leave_type}.`);
    notifyListeners();
    return newReq;
  },

  reviewLeaveRequest(id: string, status: 'Approved' | 'Rejected', managerName: string, remarks?: string): void {
    const list = this.getLeaveRequests();
    const idx = list.findIndex(l => l.id === id);
    if (idx >= 0) {
      list[idx].status = status;
      list[idx].reviewed_by = managerName;
      if (remarks) list[idx].review_remarks = remarks;
      saveStored(STORAGE_KEYS.LEAVE_REQUESTS, list);
      syncDocInBackground('leaveRequests', list[idx]);

      if (status === 'Approved') {
        const balances = this.getLeaveBalances();
        const bal = balances.find(b => b.employee_id === list[idx].employee_id);
        if (bal) {
          if (list[idx].leave_type === 'Casual Leave') bal.casual_leave_taken += list[idx].days_count;
          else if (list[idx].leave_type === 'Sick Leave') bal.sick_leave_taken += list[idx].days_count;
          else if (list[idx].leave_type === 'Earned Leave') bal.earned_leave_taken += list[idx].days_count;
          else bal.unpaid_leave_taken += list[idx].days_count;
          saveStored(STORAGE_KEYS.LEAVE_BALANCES, balances);
          syncDocInBackground('leaveBalances', { id: bal.employee_id, ...bal });
        }
      }

      this.logAction(managerName, 'hr@flashsolar.in', 'LEAVE_REVIEWED', 'LeaveRequest', id, `${status} leave application for ${list[idx].employee_name}.`);
      notifyListeners();
    }
  },

  getHolidays(): CompanyHoliday[] {
    return loadStored<CompanyHoliday[]>(STORAGE_KEYS.HOLIDAYS, initialHolidays);
  },

  // --- 6. SHIFTS & OVERTIME ---
  getShifts(): Shift[] {
    return loadStored<Shift[]>(STORAGE_KEYS.SHIFTS, initialShifts);
  },

  updateShift(shift: Shift): void {
    const list = this.getShifts();
    const idx = list.findIndex(s => s.id === shift.id);
    if (idx >= 0) list[idx] = shift;
    else list.push(shift);
    saveStored(STORAGE_KEYS.SHIFTS, list);
    notifyListeners();
  },

  getOvertime(): OvertimeRecord[] {
    return loadStored<OvertimeRecord[]>(STORAGE_KEYS.OVERTIME, initialOvertime);
  },

  logOvertime(ot: Omit<OvertimeRecord, 'id' | 'status'>): OvertimeRecord {
    const list = this.getOvertime();
    const newOt: OvertimeRecord = {
      ...ot,
      id: `ot-${Date.now()}`,
      status: 'Approved'
    };
    list.unshift(newOt);
    saveStored(STORAGE_KEYS.OVERTIME, list);
    notifyListeners();
    return newOt;
  },

  // --- 7. DEPARTMENTS & DESIGNATIONS ---
  getDepartments(): Department[] {
    return loadStored<Department[]>(STORAGE_KEYS.DEPARTMENTS, initialDepartments);
  },

  updateDepartment(dept: Department): void {
    const list = this.getDepartments();
    const idx = list.findIndex(d => d.id === dept.id);
    if (idx >= 0) list[idx] = dept;
    else list.push(dept);
    saveStored(STORAGE_KEYS.DEPARTMENTS, list);
    notifyListeners();
  },

  getDesignations(): Designation[] {
    return loadStored<Designation[]>(STORAGE_KEYS.DESIGNATIONS, initialDesignations);
  },

  updateDesignation(desig: Designation): void {
    const list = this.getDesignations();
    const idx = list.findIndex(d => d.id === desig.id);
    if (idx >= 0) list[idx] = desig;
    else list.push(desig);
    saveStored(STORAGE_KEYS.DESIGNATIONS, list);
    notifyListeners();
  },

  // --- 8. PROJECTS & SITES ---
  getProjects(): CompanyProject[] {
    const deletedSet = new Set(loadStored<string[]>(STORAGE_KEYS.DELETED_PROJECTS, []));
    const raw = loadStored<CompanyProject[]>(STORAGE_KEYS.PROJECTS, initialProjects);
    return mergeProjectRecords(raw, [], deletedSet);
  },

  updateProject(project: CompanyProject): void {
    const nowIso = new Date().toISOString();
    const list = this.getProjects();
    const idx = list.findIndex(p => p.id === project.id);
    const existing = idx >= 0 ? list[idx] : undefined;

    const cleanCity = (project.city || '').trim();
    const cleanState = normalizeIndianState(project.state);
    const cleanCountry = (project.country || '').trim() || 'India';
    const composedLocation =
      (project.location || '').trim() ||
      [cleanCity, cleanState].filter(Boolean).join(', ') ||
      cleanCountry;

    const cleanImageUrl =
      (project.image_url || '').trim() ||
      '/assets/images/project_factory_rooftop_array_1794194811641.jpg';

    const normalized: CompanyProject = enrichProjectLocation({
      ...project,
      title: (project.title || '').trim().slice(0, 200),
      client: (project.client || '').trim().slice(0, 200),
      capacity: (project.capacity || '').trim().slice(0, 64),
      location: composedLocation.slice(0, 160),
      city: cleanCity ? cleanCity.slice(0, 100) : undefined,
      state: cleanState ? cleanState.slice(0, 100) : undefined,
      country: cleanCountry.slice(0, 80),
      latitude: isValidCoordinate(project.latitude, project.longitude) ? Number(project.latitude) : undefined,
      longitude: isValidCoordinate(project.latitude, project.longitude) ? Number(project.longitude) : undefined,
      image_url: cleanImageUrl,
      is_published: project.is_published !== false,
      created_at: project.created_at || existing?.created_at || nowIso,
      updated_at: nowIso
    });

    // Clear deleted tombstone if re-adding a previously deleted project ID
    const deleted = loadStored<string[]>(STORAGE_KEYS.DELETED_PROJECTS, []).filter(d => d !== normalized.id);
    saveStored(STORAGE_KEYS.DELETED_PROJECTS, deleted);

    if (idx >= 0) list[idx] = normalized;
    else list.unshift(normalized);
    saveStored(STORAGE_KEYS.PROJECTS, list);

    // Sync to Firestore (ensure image payload stays under Firestore's 1MB document limit)
    const firestoreSafeProject: CompanyProject =
      normalized.image_url.length > 750_000
        ? {
            ...normalized,
            image_url: '/assets/images/project_factory_rooftop_array_1794194811641.jpg'
          }
        : normalized;
    syncDocInBackground('projects', firestoreSafeProject);

    this.logAction(
      'Manager',
      'projects@flashsolar.in',
      idx >= 0 ? 'PROJECT_UPDATED' : 'PROJECT_CREATED',
      'CompanyProject',
      normalized.id,
      `${idx >= 0 ? 'Updated' : 'Added'} solar project "${normalized.title}" (${normalized.capacity}, ${normalized.location}).`
    );
    notifyListeners();
  },

  deleteProject(id: string): void {
    const existing = this.getProjects().find(p => p.id === id);
    const list = this.getProjects().filter(p => p.id !== id);
    const deleted = Array.from(new Set([...loadStored<string[]>(STORAGE_KEYS.DELETED_PROJECTS, []), id]));
    saveStored(STORAGE_KEYS.DELETED_PROJECTS, deleted);
    saveStored(STORAGE_KEYS.PROJECTS, list);
    if (hasVerifiedFirebaseAdminAuth()) {
      firebaseService.deleteDocument('projects', id).catch((err) => {
        console.warn('Firestore project delete skipped:', err instanceof Error ? err.message : err);
      });
    }
    if (existing) {
      this.logAction(
        'Manager',
        'projects@flashsolar.in',
        'PROJECT_DELETED',
        'CompanyProject',
        id,
        `Deleted solar project "${existing.title}" (${existing.capacity}).`
      );
    }
    notifyListeners();
  },

  getProjectAssignments(): ProjectSiteAssignment[] {
    return loadStored<ProjectSiteAssignment[]>(STORAGE_KEYS.PROJECT_ASSIGNMENTS, initialProjectAssignments);
  },

  assignEmployeeToProject(assignment: Omit<ProjectSiteAssignment, 'id' | 'status'>): ProjectSiteAssignment {
    const list = this.getProjectAssignments();
    const newAssign: ProjectSiteAssignment = {
      ...assignment,
      id: `pa-${Date.now()}`,
      status: 'Active'
    };
    list.unshift(newAssign);
    saveStored(STORAGE_KEYS.PROJECT_ASSIGNMENTS, list);
    notifyListeners();
    return newAssign;
  },

  // --- 9. POLICIES & DOCUMENTS ---
  getPolicies(): CompanyPolicy[] {
    return loadStored<CompanyPolicy[]>(STORAGE_KEYS.POLICIES, initialPolicies);
  },

  updatePolicy(policy: CompanyPolicy): void {
    const list = this.getPolicies();
    const idx = list.findIndex(p => p.id === policy.id);
    if (idx >= 0) list[idx] = policy;
    else list.unshift(policy);
    saveStored(STORAGE_KEYS.POLICIES, list);
    notifyListeners();
  },

  // --- 10. COMPANY INFORMATION & SERVICES ---
  getServices(): CompanyService[] {
    return loadStored<CompanyService[]>(STORAGE_KEYS.SERVICES, initialServices);
  },

  getLatestTerms(): TermsVersion {
    const terms = loadStored<TermsVersion>(STORAGE_KEYS.TERMS, initialTerms);
    if (terms.published_by && terms.published_by.includes('Meenakshi Sundaram')) {
      const updated = { ...terms, published_by: 'Shamsher Ali' };
      saveStored(STORAGE_KEYS.TERMS, updated);
      return updated;
    }
    return terms;
  },

  getCompanyInfo(): CompanyInformation {
    return loadStored<CompanyInformation>(STORAGE_KEYS.COMPANY_INFO, initialCompanyInfo);
  },

  updateCompanyInfo(info: CompanyInformation): void {
    saveStored(STORAGE_KEYS.COMPANY_INFO, info);
    notifyListeners();
  },

  getExecutives(): ExecutiveLeader[] {
    const list = loadStored<ExecutiveLeader[]>(STORAGE_KEYS.EXECUTIVES, initialExecutives);
    const normalized = list.map(e => {
      if (e.id === 'exec-shamsher') {
        return { ...e, image_url: '/owner_image.png' };
      }
      if (e.id === 'exec-aayan') {
        return {
          ...e,
          name: e.name === 'Aayan Malik' ? 'Mohammad Aayan' : e.name,
          experience: e.experience === '4 years' ? '3 years' : e.experience,
          specialty:
            e.specialty === 'Quotations & Estimation · Drawings · Payroll & Operations'
              ? 'ERP Engineering · Enterprise Operations · Management'
              : e.specialty,
          image_url:
            !e.image_url ||
            e.image_url === '/assets/team/aayan_malik.jpg' ||
            e.image_url === '/assets/aistudio/Profileimage__1___1__59fa39db.jpeg'
              ? '/assets/team/mohammad_aayan_executive_1797360931686.jpg'
              : e.image_url
        };
      }
      return e;
    });

    // Ensure Mohammad Aayan is placed in the third card slot after Shamsher Ali and Mohd Altaf
    const aayanIdx = normalized.findIndex(e => e.id === 'exec-aayan');
    const altafIdx = normalized.findIndex(e => e.id === 'exec-altaf');
    if (aayanIdx !== -1 && altafIdx !== -1 && aayanIdx < altafIdx) {
      const reordered = [...normalized];
      const [aayanItem] = reordered.splice(aayanIdx, 1);
      const newAltafIdx = reordered.findIndex(e => e.id === 'exec-altaf');
      reordered.splice(newAltafIdx + 1, 0, aayanItem);
      return reordered;
    }

    return normalized;
  },

  updateExecutives(execs: ExecutiveLeader[]): void {
    saveStored(STORAGE_KEYS.EXECUTIVES, execs);
    notifyListeners();
  },

  // --- 11. ANNOUNCEMENTS ---
  getAnnouncements(): Announcement[] {
    return loadStored<Announcement[]>(STORAGE_KEYS.ANNOUNCEMENTS, initialAnnouncements);
  },

  createAnnouncement(ann: Omit<Announcement, 'id' | 'created_at'>): Announcement {
    const list = this.getAnnouncements();
    const newAnn: Announcement = {
      ...ann,
      id: `ann-${Date.now()}`,
      created_at: new Date().toISOString()
    };
    list.unshift(newAnn);
    saveStored(STORAGE_KEYS.ANNOUNCEMENTS, list);
    firebaseService.setDocument('announcements', newAnn);
    this.logAction(ann.author_name, 'admin@flashsolar.in', 'ANNOUNCEMENT_CREATED', 'Announcement', newAnn.id, `Dispatched corporate announcement: ${ann.title}`);
    notifyListeners();
    return newAnn;
  },

  // --- 12. MANAGERS ---
  getManagers(): ManagerAccount[] {
    return loadStored<ManagerAccount[]>(STORAGE_KEYS.MANAGERS, initialManagers);
  },

  createManagerAccount(mgr: Omit<ManagerAccount, 'id' | 'created_at'>): ManagerAccount {
    const list = this.getManagers();
    const newMgr: ManagerAccount = {
      ...mgr,
      id: `mgr-${Date.now()}`,
      created_at: new Date().toISOString()
    };
    list.push(newMgr);
    saveStored(STORAGE_KEYS.MANAGERS, list);
    this.logAction('Super Admin', 'admin@flashsolar.in', 'MANAGER_CREATED', 'ManagerAccount', newMgr.id, `Provisioned managerial access for ${newMgr.full_name} (${newMgr.email}).`);
    notifyListeners();
    return newMgr;
  },

  // --- 13. AUDIT LOGS ---
  getAuditLogs(): AuditLog[] {
    return loadStored<AuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, initialAuditLogs);
  },

  logAction(actorName: string, actorEmail: string, action: string, entityType: string, entityId: string, details: string): void {
    const list = this.getAuditLogs();
    const log: AuditLog = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actor_name: actorName,
      actor_email: actorEmail,
      action,
      entity_type: entityType,
      entity_id: entityId,
      details,
      timestamp: new Date().toISOString()
    };
    list.unshift(log);
    if (list.length > 150) list.pop();
    saveStored(STORAGE_KEYS.AUDIT_LOGS, list);
    firebaseService.setDocument('auditLogs', log).catch((err) => {
      console.warn('Audit log Firestore sync warning:', err);
    });
    notifyListeners();
  },

  // --- 14. JOB APPLICATIONS & RECRUITMENT ---
  getJobApplications(): JobApplication[] {
    return loadStored<JobApplication[]>(STORAGE_KEYS.APPLICATIONS, initialJobApplications);
  },

  getJobApplicationById(id: string): JobApplication | undefined {
    return this.getJobApplications().find(a => a.id === id || a.application_number === id);
  },

  createJobApplication(appData: Omit<JobApplication, 'id' | 'application_number' | 'status' | 'created_at' | 'updated_at'>): JobApplication {
    const list = this.getJobApplications();
    const appNum = `APP-2026-${Math.floor(100 + Math.random() * 900)}`;
    const now = new Date().toISOString();
    const newApp: JobApplication = {
      ...appData,
      id: `app-${Date.now()}`,
      application_number: appNum,
      status: 'Submitted',
      created_at: now,
      updated_at: now
    };

    list.unshift(newApp);
    saveStored(STORAGE_KEYS.APPLICATIONS, list);
    firebaseService.setDocument('jobApplications', newApp);

    // Initial status history
    this.addApplicationHistory({
      application_id: newApp.id,
      old_status: 'Submitted',
      new_status: 'Submitted',
      changed_by: newApp.full_name,
      remarks: 'Application submitted successfully via Flash Solar Careers portal.'
    });

    // Record terms acceptance
    if (newApp.terms_accepted && newApp.terms_version_id) {
      this.recordTermsAcceptance({
        user_email: newApp.email,
        user_name: newApp.full_name,
        terms_version_id: newApp.terms_version_id,
        version_number: 2,
        role: 'applicant'
      });
    }

    this.logAction(newApp.full_name, newApp.email, 'APPLICATION_SUBMITTED', 'JobApplication', newApp.id, `Candidate registered for ${newApp.preferred_position} (${appNum}).`);
    notifyListeners();
    return newApp;
  },

  updateApplicationStatus(applicationId: string, newStatus: ApplicationStatus, remarks: string, changedBy: string): boolean {
    const list = this.getJobApplications();
    const app = list.find(a => a.id === applicationId);
    if (!app) return false;

    const oldStatus = app.status;
    app.status = newStatus;
    app.updated_at = new Date().toISOString();
    if (remarks) app.internal_remarks = remarks;

    saveStored(STORAGE_KEYS.APPLICATIONS, list);
    firebaseService.setDocument('jobApplications', app);
    this.addApplicationHistory({
      application_id: applicationId,
      old_status: oldStatus,
      new_status: newStatus,
      changed_by: changedBy,
      remarks: remarks || `Status transitioned to ${newStatus}`
    });

    this.logAction(changedBy, 'hr@flashsolar.in', 'APPLICATION_STATUS_UPDATED', 'JobApplication', applicationId, `Application ${app.application_number} changed from ${oldStatus} to ${newStatus}.`);
    notifyListeners();
    return true;
  },

  scheduleInterview(applicationId: string, interview: { date: string; time: string; venue: string; remarks?: string }, changedBy: string): boolean {
    const list = this.getJobApplications();
    const app = list.find(a => a.id === applicationId);
    if (!app) return false;

    app.status = 'Interview Scheduled';
    app.interview_date = interview.date;
    app.interview_time = interview.time;
    app.interview_venue = interview.venue;
    if (interview.remarks) app.internal_remarks = interview.remarks;
    app.updated_at = new Date().toISOString();

    saveStored(STORAGE_KEYS.APPLICATIONS, list);
    syncDocInBackground('jobApplications', app);
    this.addApplicationHistory({
      application_id: applicationId,
      old_status: 'Shortlisted',
      new_status: 'Interview Scheduled',
      changed_by: changedBy,
      remarks: `Interview scheduled on ${interview.date} at ${interview.time}. Venue: ${interview.venue}. ${interview.remarks || ''}`
    });

    this.logAction(changedBy, 'hr@flashsolar.in', 'INTERVIEW_SCHEDULED', 'JobApplication', applicationId, `Scheduled interview for ${app.full_name} (${app.application_number}) on ${interview.date}.`);
    notifyListeners();
    return true;
  },

  updateApplicationRemarks(applicationId: string, remarks: string): boolean {
    const list = this.getJobApplications();
    const app = list.find(a => a.id === applicationId);
    if (!app) return false;
    app.internal_remarks = remarks;
    app.updated_at = new Date().toISOString();
    saveStored(STORAGE_KEYS.APPLICATIONS, list);
    syncDocInBackground('jobApplications', app);
    notifyListeners();
    return true;
  },

  // History entries
  getApplicationHistory(applicationId?: string): ApplicationStatusHistory[] {
    const list = loadStored<ApplicationStatusHistory[]>(STORAGE_KEYS.APPLICATION_HISTORY, initialApplicationHistory);
    return applicationId ? list.filter(h => h.application_id === applicationId) : list;
  },

  addApplicationHistory(entry: Omit<ApplicationStatusHistory, 'id' | 'timestamp'>): void {
    const list = this.getApplicationHistory();
    const newEntry: ApplicationStatusHistory = {
      ...entry,
      id: `ash-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString()
    };
    list.unshift(newEntry);
    saveStored(STORAGE_KEYS.APPLICATION_HISTORY, list);
  },

  // 4.2 ENROLMENT CONFIRMATION WORKFLOW: Convert Application into Official Employee Profile
  enrollApplication(params: {
    applicationId: string;
    departmentId: string;
    designationId: string;
    reportingManager: string;
    joiningDate: string;
    salaryStructureId: string;
    employmentStatus: EmploymentStatus;
    workLocation?: string;
    initialGrossSalary?: number;
    password?: string;
    enrolledBy: string;
  }): { success: boolean; employee?: EmployeeDetails; error?: string } {
    const apps = this.getJobApplications();
    const app = apps.find(a => a.id === params.applicationId);
    if (!app) return { success: false, error: 'Application record not found.' };

    if (app.status === 'Joined' || app.enrolled_employee_id) {
      return { success: false, error: `Candidate is already enrolled as Employee ID ${app.enrolled_employee_id}. Duplicate enrollment prevented.` };
    }

    const employees = this.getEmployees();
    const existingWithEmail = employees.find(e => e.email.toLowerCase() === app.email.toLowerCase());
    if (existingWithEmail) {
      return { success: false, error: `An employee profile with email ${app.email} already exists (${existingWithEmail.employee_id}).` };
    }

    // Auto-generate next employee ID
    let maxIdNum = 100;
    employees.forEach(e => {
      const match = e.employee_id.match(/FSTP-EMP-(\d+)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxIdNum) maxIdNum = num;
      }
    });
    const nextEmpId = `FSTP-EMP-${maxIdNum + 1}`;

    const departments = this.getDepartments();
    const deptObj = departments.find(d => d.id === params.departmentId || d.name === params.departmentId);
    const deptName = deptObj?.name || params.departmentId;

    const designations = this.getDesignations();
    const desigObj = designations.find(d => d.id === params.designationId || d.title === params.designationId);
    const desigTitle = desigObj?.title || app.preferred_position || 'Solar Engineer';

    const nowIso = new Date().toISOString();
    const newEmp: EmployeeDetails = {
      id: `emp-${Date.now()}`,
      user_id: `usr-${Date.now()}`,
      employee_id: nextEmpId,
      full_name: (app.full_name || 'Employee').trim().slice(0, 120),
      email: (app.email || '').trim().toLowerCase().slice(0, 254),
      password: (params.password || app.password || 'FlashSolar@123').trim(),
      father_name: app.father_name || '',
      dob: app.dob || '',
      gender: app.gender || 'Male',
      marital_status: 'Single',
      phone: app.phone || '',
      emergency_contact_name: app.father_name ? `${app.father_name} (Father)` : app.full_name,
      emergency_contact_phone: app.phone || '',
      current_address: app.current_address || '',
      permanent_address: app.permanent_address || '',
      family_details: app.father_name ? [{ name: app.father_name, relation: 'Father', contact: app.phone }] : [],
      education_details: [{ degree: app.qualification || 'Graduate', institution: 'Accredited Board / University', passing_year: 2020, score_percentage: 'First Class' }],
      previous_experience: app.previous_company ? [{
        company_name: app.previous_company,
        designation: app.preferred_position,
        start_date: '2022-01-01',
        end_date: '2025-12-31',
        duration_months: Math.round((app.years_of_experience || 0) * 12),
        key_responsibilities: app.technical_skills || ''
      }] : [],
      previous_company: app.previous_company || '',
      past_experience_years: app.years_of_experience || 0,
      joining_date: params.joiningDate,
      probation_period_months: 6,
      department_id: deptName,
      designation_id: desigTitle,
      reporting_manager: params.reportingManager,
      employment_status: params.employmentStatus || 'Active',
      work_location: params.workLocation || 'Corporate HQ - Faridabad',
      documents: app.resume_url ? [{
        id: `doc-${Date.now()}`,
        name: app.resume_filename || 'Candidate_Resume.pdf',
        category: 'Resume',
        upload_date: nowIso.split('T')[0],
        file_url: app.resume_url
      }] : [],
      history: [{
        id: `hist-${Date.now()}`,
        date: params.joiningDate,
        type: 'Joining',
        description: `Enrolled into Flash Solar Technology Projects as ${desigTitle}. Enrolment processed from Application ${app.application_number}.`,
        approved_by: params.enrolledBy
      }],
      salary_structure_id: params.salaryStructureId,
      current_gross_salary: params.initialGrossSalary || app.expected_salary || 40000,
      created_at: nowIso,
      updated_at: nowIso
    };

    employees.unshift(newEmp);
    saveStored(STORAGE_KEYS.EMPLOYEES, employees);
    syncDocInBackground('employees', newEmp);

    // Initialize employee leave balance and sync to Firestore
    this.initializeLeaveBalance(newEmp.employee_id);

    // Update application to Joined and sync to Firestore
    app.status = 'Joined';
    app.enrolled_employee_id = nextEmpId;
    app.updated_at = nowIso;
    saveStored(STORAGE_KEYS.APPLICATIONS, apps);
    syncDocInBackground('jobApplications', app);

    this.addApplicationHistory({
      application_id: app.id,
      old_status: 'Approved',
      new_status: 'Joined',
      changed_by: params.enrolledBy,
      remarks: `Enrolled as official company employee with ID ${nextEmpId}. Profile created and account activated.`
    });

    this.logAction(params.enrolledBy, 'admin@flashsolar.in', 'EMPLOYEE_ENROLLED', 'EmployeeDetails', newEmp.id, `Candidate ${app.full_name} (${app.application_number}) officially enrolled as ${nextEmpId}.`);
    notifyListeners();
    return { success: true, employee: newEmp };
  },

  // --- 15. WEBSITE CONTENT MANAGEMENT (DRAFT & PUBLISHING) ---
  normalizeWebsiteContent(raw: Partial<WebsiteContent> | null | undefined): WebsiteContent {
    const def = initialWebsiteContent;
    const defHp = def.homepage!;
    const rawHp = raw?.homepage;

    const normalizedHomepage = {
      hero: {
        ...defHp.hero,
        ...(rawHp?.hero || {}),
        slides: Array.isArray(rawHp?.hero?.slides) && rawHp!.hero!.slides.length > 0
          ? rawHp!.hero!.slides
          : defHp.hero.slides
      },
      overview: {
        ...defHp.overview,
        ...(rawHp?.overview || {})
      },
      services: {
        ...defHp.services,
        ...(rawHp?.services || {}),
        selected_service_ids: Array.isArray(rawHp?.services?.selected_service_ids)
          ? rawHp!.services!.selected_service_ids
          : defHp.services.selected_service_ids,
        description_overrides: {
          ...defHp.services.description_overrides,
          ...(rawHp?.services?.description_overrides || {})
        },
        image_overrides: {
          ...defHp.services.image_overrides,
          ...(rawHp?.services?.image_overrides || {})
        }
      },
      projects: {
        ...defHp.projects,
        ...(rawHp?.projects || {}),
        selected_project_ids: Array.isArray(rawHp?.projects?.selected_project_ids)
          ? rawHp!.projects!.selected_project_ids
          : defHp.projects.selected_project_ids
      },
      why_choose: {
        ...defHp.why_choose,
        ...(rawHp?.why_choose || {}),
        items: Array.isArray(rawHp?.why_choose?.items)
          ? rawHp!.why_choose!.items
          : defHp.why_choose.items
      },
      clients: {
        ...defHp.clients,
        ...(rawHp?.clients || {}),
        clients: Array.isArray(rawHp?.clients?.clients)
          ? rawHp!.clients!.clients
          : defHp.clients.clients
      },
      final_cta: {
        ...defHp.final_cta,
        ...(rawHp?.final_cta || {})
      },
      section_order: (() => {
        const baseOrder =
          Array.isArray(rawHp?.section_order) && rawHp!.section_order!.length > 0
            ? [...rawHp!.section_order!]
            : [...defHp.section_order];
        if (!baseOrder.some(sec => sec.key === 'clients')) {
          baseOrder.push({
            id: 'hsec-6',
            key: 'clients',
            label: 'Our Clients',
            is_enabled: true,
            order_index: baseOrder.length + 1
          });
        }
        return baseOrder;
      })()
    };

    return {
      ...def,
      ...(raw || {}),
      hero: { ...def.hero, ...(raw?.hero || {}) },
      about: { ...def.about, ...(raw?.about || {}) },
      sections: Array.isArray(raw?.sections) && raw!.sections.length > 0 ? raw!.sections : def.sections,
      navbar: { ...def.navbar, ...(raw?.navbar || {}) },
      footer: { ...def.footer, ...(raw?.footer || {}) },
      theme: { ...def.theme, ...(raw?.theme || {}) },
      seo: { ...def.seo, ...(raw?.seo || {}) },
      homepage: normalizedHomepage
    };
  },

  getWebsiteContent(): WebsiteContent {
    const stored = loadStored<WebsiteContent>(STORAGE_KEYS.WEBSITE_CONTENT, initialWebsiteContent);
    return this.normalizeWebsiteContent(stored);
  },

  getWebsiteDraft(): WebsiteContent {
    const storedDraft = loadStored<WebsiteContent | null>(STORAGE_KEYS.WEBSITE_DRAFT, null);
    if (!storedDraft) {
      return this.getWebsiteContent();
    }
    return this.normalizeWebsiteContent(storedDraft);
  },

  updateWebsiteDraft(updater: (draft: WebsiteContent) => WebsiteContent): void {
    const currentDraft = this.getWebsiteDraft();
    const clonedDraft: WebsiteContent = JSON.parse(JSON.stringify(currentDraft));
    const updated = this.normalizeWebsiteContent(updater(clonedDraft));
    updated.is_draft_modified = true;
    saveStored(STORAGE_KEYS.WEBSITE_DRAFT, updated);
    notifyListeners();
  },

  publishWebsiteChanges(publisherName: string): { success: boolean; publishedAt: string } {
    const draft = this.getWebsiteDraft();
    const publishedAt = new Date().toISOString();
    const latestClientLogos = this.getClientLogos();
    const publishedPayload: WebsiteContent = {
      ...draft,
      homepage: draft.homepage
        ? {
            ...draft.homepage,
            clients: {
              ...draft.homepage.clients,
              clients: latestClientLogos
            }
          }
        : draft.homepage,
      last_published_at: publishedAt,
      is_draft_modified: false
    };

    // Keep legacy hero headline/subtitle synchronized when homepage hero is updated
    if (publishedPayload.homepage?.hero) {
      publishedPayload.hero = {
        ...publishedPayload.hero,
        headline: publishedPayload.homepage.hero.heading,
        subtitle: publishedPayload.homepage.hero.description,
        explore_btn_text: publishedPayload.homepage.hero.primary_btn_text,
        join_btn_text: publishedPayload.homepage.hero.secondary_btn_text,
        hero_image:
          publishedPayload.homepage.hero.slides.find(s => s.is_active)?.image_url ||
          publishedPayload.hero.hero_image
      };
    }

    saveStored(STORAGE_KEYS.WEBSITE_CONTENT, publishedPayload);
    saveStored(STORAGE_KEYS.WEBSITE_DRAFT, publishedPayload);

    // Sync to Firestore when manager is authenticated with verified Firebase Admin Auth
    if (hasVerifiedFirebaseAdminAuth()) {
      const firestorePayload: WebsiteContent = publishedPayload.homepage?.clients
        ? {
            ...publishedPayload,
            homepage: {
              ...publishedPayload.homepage,
              clients: {
                ...publishedPayload.homepage.clients,
                clients: publishedPayload.homepage.clients.clients.map(c =>
                  c.logo_url && c.logo_url.startsWith('data:') && c.logo_url.length > 40_000
                    ? { ...c, logo_url: '' }
                    : c
                )
              }
            }
          }
        : publishedPayload;
      firebaseService
        .setDocument('websiteContent', { id: 'corporate_web', ...firestorePayload })
        .catch(err => console.warn('Firestore websiteContent sync skipped:', err));
    }

    this.logAction(
      publisherName,
      'admin@flashsolar.in',
      'WEBSITE_PUBLISHED',
      'WebsiteContent',
      'corporate_web',
      `Published live website & homepage updates. All public visitor sessions synchronized.`
    );
    notifyListeners();
    return { success: true, publishedAt };
  },

  discardWebsiteDraft(): void {
    const published = this.getWebsiteContent();
    saveStored(STORAGE_KEYS.WEBSITE_DRAFT, { ...published, is_draft_modified: false });
    notifyListeners();
  },

  // --- 16. WEBSITE MEDIA LIBRARY ---
  getWebsiteMedia(): WebsiteMediaItem[] {
    if (memoryWebsiteMediaCache) {
      return memoryWebsiteMediaCache;
    }
    const stored = loadStored<WebsiteMediaItem[]>(STORAGE_KEYS.WEBSITE_MEDIA, initialWebsiteMedia);
    // Replace broken legacy external Unsplash placeholders if untouched
    const hasUnsplash = stored.some(m => m.url.includes('images.unsplash.com'));
    if (hasUnsplash && stored.length === initialWebsiteMedia.length && stored.every(m => m.id.startsWith('med-'))) {
      saveWebsiteMediaSafe(initialWebsiteMedia);
      return initialWebsiteMedia;
    }
    memoryWebsiteMediaCache = stored;
    return stored;
  },

  addWebsiteMedia(item: Omit<WebsiteMediaItem, 'id' | 'uploaded_at'>): WebsiteMediaItem {
    const list = [...this.getWebsiteMedia()];
    const newItem: WebsiteMediaItem = {
      ...item,
      id: `med-${Date.now()}`,
      uploaded_at: new Date().toISOString().split('T')[0]
    };
    list.unshift(newItem);
    saveWebsiteMediaSafe(list);
    // Keep Firestore documents well below the 1 MB limit and require verified Firebase Admin Auth
    if (hasVerifiedFirebaseAdminAuth() && newItem.url.length <= 750_000) {
      firebaseService
        .setDocument('websiteMedia', newItem)
        .catch(err => console.warn('Firestore websiteMedia sync skipped:', err));
    }
    this.logAction('Website Manager', 'admin@flashsolar.in', 'MEDIA_UPLOADED', 'WebsiteMedia', newItem.id, `Uploaded media asset: ${newItem.name}`);
    notifyListeners();
    return newItem;
  },

  deleteWebsiteMedia(id: string): boolean {
    const list = this.getWebsiteMedia();
    const filtered = list.filter(m => m.id !== id);
    if (filtered.length !== list.length) {
      saveWebsiteMediaSafe(filtered);
      if (hasVerifiedFirebaseAdminAuth()) {
        firebaseService
          .deleteDocument('websiteMedia', id)
          .catch(err => console.warn('Firestore websiteMedia delete skipped:', err));
      }
      notifyListeners();
      return true;
    }
    return false;
  },

  // --- 17. TERMS & CONDITIONS MANAGEMENT ---
  getTermsVersions(): TermsVersion[] {
    const list = loadStored<TermsVersion[]>(STORAGE_KEYS.TERMS_VERSIONS, [initialTerms]);
    let changed = false;
    const normalized = list.map(t => {
      if (t.published_by && t.published_by.includes('Meenakshi Sundaram')) {
        changed = true;
        return { ...t, published_by: 'Shamsher Ali' };
      }
      return t;
    });
    if (changed) {
      saveStored(STORAGE_KEYS.TERMS_VERSIONS, normalized);
    }
    return normalized;
  },

  publishNewTermsVersion(title: string, content: string, publishedBy: string): TermsVersion {
    const versions = this.getTermsVersions();
    const latestNum = versions.length > 0 ? Math.max(...versions.map(v => v.version_number)) : 1;
    const newVersion: TermsVersion = {
      id: `terms-v${latestNum + 1}`,
      version_number: latestNum + 1,
      title,
      content,
      published_by: publishedBy,
      published_at: new Date().toISOString(),
      created_at: new Date().toISOString()
    };
    versions.unshift(newVersion);
    saveStored(STORAGE_KEYS.TERMS_VERSIONS, versions);
    saveStored(STORAGE_KEYS.TERMS, newVersion);
    this.logAction(publishedBy, 'admin@flashsolar.in', 'TERMS_PUBLISHED', 'TermsVersion', newVersion.id, `Published statutory terms & conditions v${newVersion.version_number}.0: ${title}`);
    notifyListeners();
    return newVersion;
  },

  recordTermsAcceptance(record: Omit<TermsAcceptanceRecord, 'id' | 'accepted_at'>): TermsAcceptanceRecord {
    const acceptances = this.getTermsAcceptances();
    const newRecord: TermsAcceptanceRecord = {
      ...record,
      id: `ta-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      accepted_at: new Date().toISOString()
    };
    acceptances.unshift(newRecord);
    saveStored(STORAGE_KEYS.TERMS_ACCEPTANCES, acceptances);
    return newRecord;
  },

  getTermsAcceptances(): TermsAcceptanceRecord[] {
    return loadStored<TermsAcceptanceRecord[]>(STORAGE_KEYS.TERMS_ACCEPTANCES, initialTermsAcceptances);
  },

  // --- 18. LEAD MANAGEMENT, QUOTA-SAFE ANALYTICS & PAGINATED FIRESTORE SYNC ---
  // Note: Visitor sessions, page views, and UI events stay browser-local so page loads/refreshes
  // NEVER consume Firestore write quota or create leads.
  getVisitorSessions(): VisitorSession[] {
    const session = this.getSession();
    if (!session || session.user.role === 'employee') return [];
    const list = loadStored<VisitorSession[]>(STORAGE_KEYS.VISITOR_SESSIONS, []);
    return [...list].sort((a, b) => (b.last_visit_at || '').localeCompare(a.last_visit_at || ''));
  },

  upsertVisitorSession(sessionData: VisitorSession): VisitorSession {
    const clean = sanitizeVisitorSessionPayload(sessionData);
    const list = loadStored<VisitorSession[]>(STORAGE_KEYS.VISITOR_SESSIONS, []);
    const existingIdx = list.findIndex(s => s.id === clean.id);

    if (existingIdx >= 0) {
      const prev = list[existingIdx];
      const merged: VisitorSession = sanitizeVisitorSessionPayload({
        ...prev,
        last_visit_at: clean.last_visit_at,
        pages_visited: clean.pages_visited.length > 0 ? clean.pages_visited : prev.pages_visited,
        page_count: Math.max(clean.page_count, prev.page_count || 0),
        duration_seconds: Math.max(clean.duration_seconds, prev.duration_seconds || 0),
        approx_location: clean.approx_location || prev.approx_location,
        city: clean.city || prev.city,
        country: clean.country || prev.country,
        timezone: clean.timezone || prev.timezone,
        screen_resolution: clean.screen_resolution || prev.screen_resolution,
        language: clean.language || prev.language,
        device_category: clean.device_category || prev.device_category,
        browser: clean.browser !== 'Unknown' ? clean.browser : prev.browser,
        os: clean.os !== 'Unknown' ? clean.os : prev.os,
        referrer: clean.referrer || prev.referrer,
        consent_granted: clean.consent_granted
      });
      list[existingIdx] = merged;
      saveStored(STORAGE_KEYS.VISITOR_SESSIONS, list.slice(0, 500));
      notifyListeners();
      return merged;
    }

    list.unshift(clean);
    saveStored(STORAGE_KEYS.VISITOR_SESSIONS, list.slice(0, 500));
    notifyListeners();
    return clean;
  },

  deleteVisitorSession(sessionId: string): boolean {
    const session = this.getSession();
    if (!session || session.user.role === 'employee') return false;
    const list = loadStored<VisitorSession[]>(STORAGE_KEYS.VISITOR_SESSIONS, []);
    const next = list.filter(s => s.id !== sessionId);
    if (next.length === list.length) return false;
    saveStored(STORAGE_KEYS.VISITOR_SESSIONS, next);

    const views = loadStored<PageViewRecord[]>(STORAGE_KEYS.PAGE_VIEWS, []);
    const nextViews = views.filter(v => v.session_id !== sessionId);
    if (nextViews.length !== views.length) {
      saveStored(STORAGE_KEYS.PAGE_VIEWS, nextViews);
    }

    if (hasVerifiedFirebaseAdminAuth()) {
      firebaseService.deleteDocument('visitorSessions', sessionId).catch(() => {});
    }
    notifyListeners();
    return true;
  },

  clearVisitorSessions(managerName: string): number {
    const session = this.getSession();
    if (!session || session.user.role === 'employee') return 0;
    const list = loadStored<VisitorSession[]>(STORAGE_KEYS.VISITOR_SESSIONS, []);
    const count = list.length;
    saveStored(STORAGE_KEYS.VISITOR_SESSIONS, []);
    saveStored(STORAGE_KEYS.PAGE_VIEWS, []);
    this.logAction(
      managerName || session.user.full_name,
      session.user.email,
      'CLEAR_LOCAL_VISITOR_LOG',
      'VisitorSessions',
      'local_sessions',
      `Cleared ${count} local visitor session record(s).`
    );
    notifyListeners();
    return count;
  },

  getPageViews(): PageViewRecord[] {
    const session = this.getSession();
    if (!session || session.user.role === 'employee') return [];
    const list = loadStored<PageViewRecord[]>(STORAGE_KEYS.PAGE_VIEWS, []);
    return [...list].sort((a, b) => (b.entered_at || '').localeCompare(a.entered_at || ''));
  },

  recordPageView(viewData: PageViewRecord): PageViewRecord {
    const clean = sanitizePageViewPayload(viewData);
    const list = loadStored<PageViewRecord[]>(STORAGE_KEYS.PAGE_VIEWS, []);
    list.unshift(clean);
    saveStored(STORAGE_KEYS.PAGE_VIEWS, list.slice(0, 1000));
    notifyListeners();
    return clean;
  },

  updatePageViewEngagement(viewId: string, engagementSeconds: number): void {
    const safeId = sanitizeSafeId(viewId, 'pv');
    const boundedSeconds = Math.max(0, Math.min(86400, Math.round(engagementSeconds)));
    const list = loadStored<PageViewRecord[]>(STORAGE_KEYS.PAGE_VIEWS, []);
    const idx = list.findIndex(v => v.id === safeId);
    if (idx >= 0) {
      list[idx] = { ...list[idx], engagement_seconds: boundedSeconds };
      saveStored(STORAGE_KEYS.PAGE_VIEWS, list);
      notifyListeners();
    }
  },

  getAnalyticsEvents(): AnalyticsEventRecord[] {
    const session = this.getSession();
    if (!session || session.user.role === 'employee') return [];
    const list = loadStored<AnalyticsEventRecord[]>(STORAGE_KEYS.ANALYTICS_EVENTS, []);
    return [...list].sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''));
  },

  recordAnalyticsEvent(evtData: AnalyticsEventRecord): AnalyticsEventRecord {
    const clean = sanitizeAnalyticsEventPayload(evtData);
    const list = loadStored<AnalyticsEventRecord[]>(STORAGE_KEYS.ANALYTICS_EVENTS, []);
    list.unshift(clean);
    saveStored(STORAGE_KEYS.ANALYTICS_EVENTS, list.slice(0, 1000));
    notifyListeners();
    return clean;
  },

  getFirestoreQuotaUsage(): FirestoreQuotaUsage {
    const stored = readStoredQuota();
    const readPercent = Math.min(100, Math.round((stored.reads / FIRESTORE_DAILY_READ_LIMIT) * 1000) / 10);
    const writePercent = Math.min(100, Math.round((stored.writes / FIRESTORE_DAILY_WRITE_LIMIT) * 1000) / 10);
    return {
      date_key: stored.date_key,
      reads: stored.reads,
      writes: stored.writes,
      daily_read_limit: FIRESTORE_DAILY_READ_LIMIT,
      daily_write_limit: FIRESTORE_DAILY_WRITE_LIMIT,
      read_percent: readPercent,
      write_percent: writePercent,
      warning: readPercent >= 75 || writePercent >= 75
    };
  },

  getLeadRecords(): LeadRecord[] {
    const session = this.getSession();
    if (!session || session.user.role === 'employee') return [];
    const list = loadStored<LeadRecord[]>(STORAGE_KEYS.LEAD_RECORDS, []);
    return list
      .map(item => sanitizeLeadRecordPayload(item))
      .sort((a, b) => (b.submitted_at || '').localeCompare(a.submitted_at || ''));
  },

  getLeadRecordById(leadId: string): LeadRecord | undefined {
    return this.getLeadRecords().find(l => l.id === leadId);
  },

  async fetchLeadsFromCloud(
    pageSize: number = 25,
    cursorDoc?: any
  ): Promise<{
    success: boolean;
    fetchedCount: number;
    hasMore: boolean;
    lastDoc: any;
    error?: string;
  }> {
    const session = this.getSession();
    if (!session || session.user.role === 'employee') {
      return { success: false, fetchedCount: 0, hasMore: false, lastDoc: null, error: 'Unauthorized' };
    }
    try {
      const page = await firebaseService.fetchLeadsPage(pageSize, cursorDoc);
      trackFirestoreQuotaDelta(page.readsCount, 0);
      if (page.items.length > 0) {
        const local = loadStored<LeadRecord[]>(STORAGE_KEYS.LEAD_RECORDS, []).map(item =>
          sanitizeLeadRecordPayload(item)
        );
        const normalizedRemote = page.items.map(item => sanitizeLeadRecordPayload(item));
        const merged = mergeByIdDesc(local, normalizedRemote, l => l.submitted_at || '');
        saveStored(STORAGE_KEYS.LEAD_RECORDS, merged.slice(0, 1000));
        notifyListeners();
      }
      return {
        success: true,
        fetchedCount: page.items.length,
        hasMore: page.hasMore,
        lastDoc: page.lastDoc
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to sync leads from Firestore.';
      return {
        success: false,
        fetchedCount: 0,
        hasMore: false,
        lastDoc: null,
        error: message
      };
    }
  },

  createLeadRecord(leadData: LeadRecord): { created: boolean; duplicate?: boolean; record: LeadRecord } {
    const clean = sanitizeLeadRecordPayload({
      ...leadData,
      status: 'New',
      notes: [],
      status_history: []
    });
    const list = loadStored<LeadRecord[]>(STORAGE_KEYS.LEAD_RECORDS, []);
    const tenMinAgo = Date.now() - 10 * 60 * 1000;
    const recentDuplicate = list.find(
      item =>
        item.dedup_hash === clean.dedup_hash &&
        Date.parse(item.submitted_at || '') >= tenMinAgo
    );
    if (recentDuplicate) {
      return { created: false, duplicate: true, record: sanitizeLeadRecordPayload(recentDuplicate) };
    }

    list.unshift(clean);
    saveStored(STORAGE_KEYS.LEAD_RECORDS, list.slice(0, 1000));
    firebaseService
      .createDocument('leadRecords', clean)
      .then(() => {
        trackFirestoreQuotaDelta(0, 1);
      })
      .catch((err) => {
        console.warn('Firestore leadRecords create sync warning:', err instanceof Error ? err.message : err);
      });

    this.logAction(
      clean.customer_name || 'Website Visitor',
      clean.email,
      clean.enquiry_type === 'quote' ? 'QUOTE_LEAD_SUBMITTED' : 'CONTACT_ENQUIRY_SUBMITTED',
      'LeadRecord',
      clean.id,
      `${clean.enquiry_type === 'quote' ? 'Quote request' : 'Contact enquiry'} (${clean.customer_segment}) submitted by ${clean.customer_name}${clean.city ? ` from ${clean.city}` : ''}.`
    );
    notifyListeners();
    return { created: true, record: clean };
  },

  // Save-first async creation used by public Quote & Contact forms before triggering Resend email
  async createLeadRecordAsync(leadData: LeadRecord): Promise<{
    created: boolean;
    duplicate?: boolean;
    cloudSaved: boolean;
    record: LeadRecord;
    error?: string;
  }> {
    const clean = sanitizeLeadRecordPayload({
      ...leadData,
      status: 'New',
      notes: [],
      status_history: []
    });
    const list = loadStored<LeadRecord[]>(STORAGE_KEYS.LEAD_RECORDS, []);
    const tenMinAgo = Date.now() - 10 * 60 * 1000;
    const recentDuplicate = list.find(
      item =>
        item.dedup_hash === clean.dedup_hash &&
        Date.parse(item.submitted_at || '') >= tenMinAgo
    );
    if (recentDuplicate) {
      return {
        created: false,
        duplicate: true,
        cloudSaved: false,
        record: sanitizeLeadRecordPayload(recentDuplicate)
      };
    }

    let cloudSaved = false;
    try {
      await Promise.race([
        firebaseService.createDocument('leadRecords', clean),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Firestore create timeout (offline or unreachable)')), 4000)
        )
      ]);
      cloudSaved = true;
      trackFirestoreQuotaDelta(0, 1);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('Firestore leadRecords create fallback to local cache:', msg);
    }

    list.unshift(clean);
    saveStored(STORAGE_KEYS.LEAD_RECORDS, list.slice(0, 1000));

    this.logAction(
      clean.customer_name || 'Website Visitor',
      clean.email,
      clean.enquiry_type === 'quote' ? 'QUOTE_LEAD_SUBMITTED' : 'CONTACT_ENQUIRY_SUBMITTED',
      'LeadRecord',
      clean.id,
      `${clean.enquiry_type === 'quote' ? 'Quote request' : 'Contact enquiry'} (${clean.customer_segment}) saved${cloudSaved ? ' to Firestore' : ' locally'} for ${clean.customer_name}.`
    );
    notifyListeners();
    return { created: true, cloudSaved, record: clean };
  },

  updateLeadEmailDelivery(
    leadId: string,
    status: EmailNotificationStatus,
    detail: string
  ): LeadRecord | undefined {
    const list = loadStored<LeadRecord[]>(STORAGE_KEYS.LEAD_RECORDS, []);
    const idx = list.findIndex(l => l.id === leadId);
    if (idx < 0) return undefined;

    const now = new Date().toISOString();
    const updated = sanitizeLeadRecordPayload({
      ...list[idx],
      email_notification_status: status,
      email_notification_detail: clampString(detail, 400),
      updated_at: now
    });
    list[idx] = updated;
    saveStored(STORAGE_KEYS.LEAD_RECORDS, list);

    // Only attempt Firestore update if verified Firebase Admin Auth is active
    if (hasVerifiedFirebaseAdminAuth()) {
      firebaseService
        .updateDocument('leadRecords', leadId, {
          email_notification_status: updated.email_notification_status,
          email_notification_detail: updated.email_notification_detail,
          updated_at: now
        })
        .then(() => trackFirestoreQuotaDelta(0, 1))
        .catch(() => { /* admin Firestore auth may not be active */ });
    }

    notifyListeners();
    return updated;
  },

  updateLeadStatus(
    leadId: string,
    newStatus: LeadStatus,
    managerName: string,
    managerEmail: string = 'projects@flashsolar.in'
  ): LeadRecord | undefined {
    const session = this.getSession();
    if (!session || session.user.role === 'employee') return undefined;

    const list = loadStored<LeadRecord[]>(STORAGE_KEYS.LEAD_RECORDS, []);
    const idx = list.findIndex(l => l.id === leadId);
    if (idx < 0) return undefined;

    const prev = sanitizeLeadRecordPayload(list[idx]);
    const normalizedNext = normalizeLeadStatus(newStatus);
    if (prev.status === normalizedNext) return prev;

    const now = new Date().toISOString();
    const historyEntry: LeadStatusHistoryEntry = {
      id: `lsh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      old_status: prev.status,
      new_status: normalizedNext,
      changed_by: clampString(managerName || session.user.full_name, 120),
      changed_at: now
    };
    const nextHistory = [historyEntry, ...(Array.isArray(prev.status_history) ? prev.status_history : [])].slice(0, 100);
    const updated: LeadRecord = {
      ...prev,
      status: normalizedNext,
      status_history: nextHistory,
      updated_at: now
    };

    list[idx] = updated;
    saveStored(STORAGE_KEYS.LEAD_RECORDS, list);

    if (hasVerifiedFirebaseAdminAuth()) {
      firebaseService
        .updateDocument('leadRecords', leadId, {
          status: normalizedNext,
          status_history: nextHistory,
          updated_at: now
        })
        .then(() => trackFirestoreQuotaDelta(0, 1))
        .catch((err) => {
          console.warn('Firestore lead status update sync skipped:', err instanceof Error ? err.message : err);
        });
    }

    this.logAction(
      managerName || session.user.full_name,
      managerEmail || session.user.email,
      'LEAD_STATUS_UPDATED',
      'LeadRecord',
      leadId,
      `Lead ${leadId} (${prev.customer_name}) status changed from ${prev.status} to ${normalizedNext}.`
    );
    notifyListeners();
    return updated;
  },

  addLeadNote(
    leadId: string,
    content: string,
    managerName: string,
    managerEmail: string = 'projects@flashsolar.in'
  ): LeadRecord | undefined {
    const session = this.getSession();
    if (!session || session.user.role === 'employee') return undefined;

    const cleanContent = clampString(content, 1000);
    if (!cleanContent) return undefined;

    const list = loadStored<LeadRecord[]>(STORAGE_KEYS.LEAD_RECORDS, []);
    const idx = list.findIndex(l => l.id === leadId);
    if (idx < 0) return undefined;

    const prev = sanitizeLeadRecordPayload(list[idx]);
    const now = new Date().toISOString();
    const newNote: LeadNote = {
      id: `ln_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      author: clampString(managerName || session.user.full_name, 120),
      content: cleanContent,
      created_at: now
    };
    const nextNotes = [newNote, ...(Array.isArray(prev.notes) ? prev.notes : [])].slice(0, 100);
    const updated: LeadRecord = {
      ...prev,
      notes: nextNotes,
      updated_at: now
    };

    list[idx] = updated;
    saveStored(STORAGE_KEYS.LEAD_RECORDS, list);

    if (hasVerifiedFirebaseAdminAuth()) {
      firebaseService
        .updateDocument('leadRecords', leadId, {
          notes: nextNotes,
          updated_at: now
        })
        .then(() => trackFirestoreQuotaDelta(0, 1))
        .catch((err) => {
          console.warn('Firestore lead note update sync skipped:', err instanceof Error ? err.message : err);
        });
    }

    this.logAction(
      managerName || session.user.full_name,
      managerEmail || session.user.email,
      'LEAD_NOTE_ADDED',
      'LeadRecord',
      leadId,
      `Added internal note on lead ${leadId} (${prev.customer_name}).`
    );
    notifyListeners();
    return updated;
  },

  deleteLeadRecord(
    leadId: string,
    managerName: string,
    managerEmail: string = 'projects@flashsolar.in'
  ): boolean {
    const session = this.getSession();
    if (!session || session.user.role === 'employee') return false;

    const list = loadStored<LeadRecord[]>(STORAGE_KEYS.LEAD_RECORDS, []);
    const target = list.find(l => l.id === leadId);
    if (!target) return false;

    const filtered = list.filter(l => l.id !== leadId);
    saveStored(STORAGE_KEYS.LEAD_RECORDS, filtered);
    if (hasVerifiedFirebaseAdminAuth()) {
      firebaseService
        .deleteDocument('leadRecords', leadId)
        .then(() => trackFirestoreQuotaDelta(0, 1))
        .catch((err) => {
          console.warn('Firestore lead delete sync skipped:', err instanceof Error ? err.message : err);
        });
    }

    this.logAction(
      managerName || session.user.full_name,
      managerEmail || session.user.email,
      'LEAD_DELETED',
      'LeadRecord',
      leadId,
      `Deleted lead record ${leadId} (${target.customer_name}).`
    );
    notifyListeners();
    return true;
  },

  getAnalyticsRetentionConfig(): AnalyticsRetentionConfig {
    return loadStored<AnalyticsRetentionConfig>(STORAGE_KEYS.ANALYTICS_RETENTION, {
      retention_days: 90
    });
  },

  setAnalyticsRetentionDays(days: 30 | 90 | 180 | 365): AnalyticsRetentionConfig {
    const current = this.getAnalyticsRetentionConfig();
    const updated: AnalyticsRetentionConfig = { ...current, retention_days: days };
    saveStored(STORAGE_KEYS.ANALYTICS_RETENTION, updated);
    notifyListeners();
    return updated;
  },

  purgeExpiredAnalytics(managerName: string): {
    sessionsRemoved: number;
    viewsRemoved: number;
    eventsRemoved: number;
  } {
    const session = this.getSession();
    if (!session || session.user.role === 'employee') {
      return { sessionsRemoved: 0, viewsRemoved: 0, eventsRemoved: 0 };
    }

    const config = this.getAnalyticsRetentionConfig();
    const cutoffMs = Date.now() - config.retention_days * 24 * 60 * 60 * 1000;

    const sessions = loadStored<VisitorSession[]>(STORAGE_KEYS.VISITOR_SESSIONS, []);
    const keptSessions: VisitorSession[] = [];
    const removedSessions: VisitorSession[] = [];
    sessions.forEach(s => {
      const ts = Date.parse(s.last_visit_at || s.first_visit_at || '');
      if (Number.isFinite(ts) && ts < cutoffMs) {
        removedSessions.push(s);
      } else {
        keptSessions.push(s);
      }
    });

    const views = loadStored<PageViewRecord[]>(STORAGE_KEYS.PAGE_VIEWS, []);
    const keptViews: PageViewRecord[] = [];
    const removedViews: PageViewRecord[] = [];
    views.forEach(v => {
      const ts = Date.parse(v.entered_at || '');
      if (Number.isFinite(ts) && ts < cutoffMs) {
        removedViews.push(v);
      } else {
        keptViews.push(v);
      }
    });

    const events = loadStored<AnalyticsEventRecord[]>(STORAGE_KEYS.ANALYTICS_EVENTS, []);
    const keptEvents: AnalyticsEventRecord[] = [];
    const removedEvents: AnalyticsEventRecord[] = [];
    events.forEach(e => {
      const ts = Date.parse(e.timestamp || '');
      if (Number.isFinite(ts) && ts < cutoffMs) {
        removedEvents.push(e);
      } else {
        keptEvents.push(e);
      }
    });

    saveStored(STORAGE_KEYS.VISITOR_SESSIONS, keptSessions);
    saveStored(STORAGE_KEYS.PAGE_VIEWS, keptViews);
    saveStored(STORAGE_KEYS.ANALYTICS_EVENTS, keptEvents);

    if (hasVerifiedFirebaseAdminAuth()) {
      removedSessions.forEach(s => firebaseService.deleteDocument('visitorSessions', s.id).catch(() => {}));
      removedViews.forEach(v => firebaseService.deleteDocument('pageViews', v.id).catch(() => {}));
      removedEvents.forEach(e => firebaseService.deleteDocument('analyticsEvents', e.id).catch(() => {}));
    }

    const updatedConfig: AnalyticsRetentionConfig = {
      ...config,
      last_purged_at: new Date().toISOString()
    };
    saveStored(STORAGE_KEYS.ANALYTICS_RETENTION, updatedConfig);

    this.logAction(
      managerName || session.user.full_name,
      session.user.email,
      'ANALYTICS_RETENTION_PURGE',
      'AnalyticsRetention',
      'retention_policy',
      `Purged analytics older than ${config.retention_days} days (${removedSessions.length} sessions, ${removedViews.length} page views, ${removedEvents.length} events).`
    );
    notifyListeners();

    return {
      sessionsRemoved: removedSessions.length,
      viewsRemoved: removedViews.length,
      eventsRemoved: removedEvents.length
    };
  },

  // --- 19. INDEPENDENT INDIA MAP MANAGER (COMPLETELY SEPARATE FROM PROJECTS MANAGER) ---
  getIndiaMapEntries(): IndiaMapEntry[] {
    const raw = loadStored<IndiaMapEntry[]>(STORAGE_KEYS.INDIA_MAP_ENTRIES, []);
    return [...raw].sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
  },

  getPublishedIndiaMapEntries(): IndiaMapEntry[] {
    return this.getIndiaMapEntries().filter(entry => entry.visibility_status === 'Published');
  },

  saveIndiaMapEntry(entry: IndiaMapEntry, actorName: string = 'Manager'): IndiaMapEntry {
    const nowIso = new Date().toISOString();
    const allowedVisibility: IndiaMapEntryStatus[] = ['Published', 'Draft', 'Hidden'];
    const visibility: IndiaMapEntryStatus = allowedVisibility.includes(entry.visibility_status)
      ? entry.visibility_status
      : 'Draft';

    const cleanId = sanitizeSafeId(entry.id, 'imap');
    const cleanCity = clampString(entry.city, 100);
    const cleanState = normalizeIndianState(entry.state).slice(0, 100);
    const cleanCountry = clampString(entry.country || 'India', 80) || 'India';
    const latNum = Number(entry.latitude);
    const lngNum = Number(entry.longitude);

    const normalized: IndiaMapEntry = {
      id: cleanId,
      project_name: clampString(entry.project_name, 200),
      client_name: clampString(entry.client_name || '', 160) || undefined,
      city: cleanCity,
      state: cleanState,
      country: cleanCountry,
      latitude: isValidCoordinate(latNum, lngNum) ? latNum : 28.6139,
      longitude: isValidCoordinate(latNum, lngNum) ? lngNum : 77.209,
      installed_capacity: clampString(entry.installed_capacity, 64),
      project_type: entry.project_type || 'Industrial Rooftop',
      installation_status: entry.installation_status || 'Commissioned',
      completion_year: clampString(entry.completion_year || '', 16) || undefined,
      photo_url: (entry.photo_url || '').trim().slice(0, 500_000),
      summary: clampString(entry.summary || '', 800) || undefined,
      visibility_status: visibility,
      linked_project_id: entry.linked_project_id ? sanitizeSafeId(entry.linked_project_id, 'proj') : undefined,
      created_at: clampString(entry.created_at || nowIso, 64) || nowIso,
      updated_at: nowIso
    };

    const list = this.getIndiaMapEntries();
    const idx = list.findIndex(item => item.id === normalized.id);
    const isCreate = idx < 0;
    if (idx >= 0) {
      list[idx] = normalized;
    } else {
      list.unshift(normalized);
    }

    // Remove from deleted tombstone list if re-saved
    const deleted = loadStored<string[]>(STORAGE_KEYS.DELETED_INDIA_MAP_ENTRIES, []).filter(d => d !== normalized.id);
    saveStored(STORAGE_KEYS.DELETED_INDIA_MAP_ENTRIES, deleted);
    saveStored(STORAGE_KEYS.INDIA_MAP_ENTRIES, list);

    if (hasVerifiedFirebaseAdminAuth() && normalized.photo_url.length <= 750_000) {
      syncDocInBackground('indiaMapEntries', normalized);
    }

    this.logAction(
      actorName,
      'admin@flashsolar.in',
      isCreate ? 'INDIA_MAP_ENTRY_CREATED' : 'INDIA_MAP_ENTRY_UPDATED',
      'IndiaMapEntry',
      normalized.id,
      `${isCreate ? 'Added' : 'Updated'} India map location "${normalized.project_name}" (${normalized.city}, ${normalized.state} · ${normalized.installed_capacity}) [${normalized.visibility_status}].`
    );
    notifyListeners();
    return normalized;
  },

  setIndiaMapEntryVisibility(
    id: string,
    visibility: IndiaMapEntryStatus,
    actorName: string = 'Manager'
  ): IndiaMapEntry | null {
    const list = this.getIndiaMapEntries();
    const target = list.find(item => item.id === id);
    if (!target) return null;

    const updated: IndiaMapEntry = {
      ...target,
      visibility_status: visibility,
      updated_at: new Date().toISOString()
    };
    const nextList = list.map(item => (item.id === id ? updated : item));
    saveStored(STORAGE_KEYS.INDIA_MAP_ENTRIES, nextList);

    if (hasVerifiedFirebaseAdminAuth() && updated.photo_url.length <= 750_000) {
      syncDocInBackground('indiaMapEntries', updated);
    }

    this.logAction(
      actorName,
      'admin@flashsolar.in',
      'INDIA_MAP_ENTRY_VISIBILITY_CHANGED',
      'IndiaMapEntry',
      updated.id,
      `Changed map visibility for "${updated.project_name}" to ${visibility}.`
    );
    notifyListeners();
    return updated;
  },

  deleteIndiaMapEntry(id: string, actorName: string = 'Manager'): boolean {
    const list = this.getIndiaMapEntries();
    const target = list.find(item => item.id === id);
    if (!target) return false;

    const filtered = list.filter(item => item.id !== id);
    saveStored(STORAGE_KEYS.INDIA_MAP_ENTRIES, filtered);

    const deleted = Array.from(new Set([...loadStored<string[]>(STORAGE_KEYS.DELETED_INDIA_MAP_ENTRIES, []), id]));
    saveStored(STORAGE_KEYS.DELETED_INDIA_MAP_ENTRIES, deleted);

    if (hasVerifiedFirebaseAdminAuth()) {
      firebaseService.deleteDocument('indiaMapEntries', id).catch((err) => {
        console.warn('Firestore indiaMapEntries delete warning:', err instanceof Error ? err.message : err);
      });
    }

    this.logAction(
      actorName,
      'admin@flashsolar.in',
      'INDIA_MAP_ENTRY_DELETED',
      'IndiaMapEntry',
      id,
      `Deleted India map location "${target.project_name}" (${target.city}, ${target.state}).`
    );
    notifyListeners();
    return true;
  },

  // --- 20. CLIENT LOGO MANAGEMENT (EXTENDING HOMEPAGE MANAGEMENT) ---
  syncClientLogosToWebsiteCache(clients: HomepageClientItem[]): void {
    // Store lightweight metadata in websiteContent/draft caches so bulky base64 logos aren't duplicated 4x in localStorage
    const compactOrdered = [...clients]
      .sort((a, b) => a.order_index - b.order_index)
      .map(c =>
        c.logo_url && c.logo_url.startsWith('data:') && c.logo_url.length > 20_000
          ? { ...c, logo_url: '' }
          : c
      );
    const live = loadStored<WebsiteContent | null>(STORAGE_KEYS.WEBSITE_CONTENT, null);
    if (live && live.homepage?.clients) {
      saveStored(STORAGE_KEYS.WEBSITE_CONTENT, {
        ...live,
        homepage: {
          ...live.homepage,
          clients: {
            ...live.homepage.clients,
            clients: compactOrdered
          }
        }
      });
    }
    const draft = loadStored<WebsiteContent | null>(STORAGE_KEYS.WEBSITE_DRAFT, null);
    if (draft && draft.homepage?.clients) {
      saveStored(STORAGE_KEYS.WEBSITE_DRAFT, {
        ...draft,
        homepage: {
          ...draft.homepage,
          clients: {
            ...draft.homepage.clients,
            clients: compactOrdered
          }
        }
      });
    }
  },

  getClientLogos(): HomepageClientItem[] {
    const deletedSet = new Set(loadStored<string[]>(STORAGE_KEYS.DELETED_CLIENT_LOGOS, []));
    const stored = memoryClientLogosCache ?? loadStored<HomepageClientItem[] | null>(STORAGE_KEYS.CLIENT_LOGOS, null);
    const websiteClients = this.getWebsiteContent().homepage?.clients?.clients || [];
    const draftClients = loadStored<WebsiteContent | null>(STORAGE_KEYS.WEBSITE_DRAFT, null)?.homepage?.clients?.clients || [];

    // Recover any logo_url still present in draft or live website cache if missing from primary list
    const recoveredLogoById = new Map<string, string>();
    [...websiteClients, ...draftClients].forEach(c => {
      if (c?.id && (c.logo_url || '').trim()) {
        recoveredLogoById.set(c.id, c.logo_url!.trim());
      }
    });

    // Preserve all existing client records on first migration into dedicated client logo storage
    const sourceList = stored !== null ? stored : websiteClients;
    const normalized = sourceList
      .filter(item => item && item.id && !deletedSet.has(item.id))
      .map((item, idx) => ({
        ...item,
        name: (item.name || '').trim(),
        sector: (item.sector || '').trim(),
        location: (item.location || '').trim(),
        logo_url: (item.logo_url || '').trim() || recoveredLogoById.get(item.id) || '',
        is_active: item.is_active !== false,
        order_index: typeof item.order_index === 'number' && Number.isFinite(item.order_index) ? item.order_index : idx + 1
      }))
      .sort((a, b) => {
        if (a.order_index !== b.order_index) return a.order_index - b.order_index;
        return (a.name || '').localeCompare(b.name || '');
      });
    memoryClientLogosCache = normalized;
    return normalized;
  },

  getActiveClientLogos(): HomepageClientItem[] {
    return this.getClientLogos().filter(
      item => item.is_active === true && Boolean((item.logo_url || '').trim())
    );
  },

  async saveClientLogo(
    input: Partial<HomepageClientItem> & { name: string },
    actorName: string = 'Manager'
  ): Promise<{ saved: HomepageClientItem; syncedToCloud: boolean; warning?: string }> {
    if (!hasAuthorizedManagerSession()) {
      throw new Error('Unauthorized: Only authorized managers or administrators can manage client logos.');
    }

    const cleanName = clampString(input.name, 160);
    if (!cleanName) {
      throw new Error('Company name is required.');
    }

    const existingList = this.getClientLogos();
    const cleanId = input.id ? sanitizeSafeId(input.id, 'cli') : `cli_${Date.now()}`;
    const existingIdx = existingList.findIndex(c => c.id === cleanId);
    const existing = existingIdx >= 0 ? existingList[existingIdx] : undefined;
    const nowIso = new Date().toISOString();

    const cleanLogoUrl = (input.logo_url ?? existing?.logo_url ?? '').trim();
    if (cleanLogoUrl.length > 500_000) {
      throw new Error('Logo image exceeds maximum supported size. Please upload a smaller or optimized logo.');
    }

    const nextOrder =
      typeof input.order_index === 'number' && Number.isFinite(input.order_index)
        ? Math.max(1, Math.round(input.order_index))
        : existing?.order_index ?? existingList.length + 1;

    const normalized: HomepageClientItem = {
      id: cleanId,
      name: cleanName,
      sector: clampString(input.sector ?? existing?.sector ?? 'Industrial Partner', 120),
      location: clampString(input.location ?? existing?.location ?? '', 120),
      logo_url: cleanLogoUrl,
      is_active: input.is_active !== undefined ? Boolean(input.is_active) : existing?.is_active ?? true,
      order_index: nextOrder,
      created_at: clampString(input.created_at || existing?.created_at || nowIso, 64) || nowIso,
      updated_at: nowIso
    };

    const nextList = [...existingList];
    if (existingIdx >= 0) {
      nextList[existingIdx] = normalized;
    } else {
      nextList.push(normalized);
    }

    const sortedList = nextList
      .sort((a, b) => a.order_index - b.order_index)
      .map((item, idx) => ({ ...item, order_index: idx + 1 }));

    const savedItem = sortedList.find(c => c.id === normalized.id) || normalized;
    const firestoreClientDoc: HomepageClientItem = {
      id: savedItem.id,
      name: clampString(savedItem.name, 160),
      sector: clampString(savedItem.sector || 'Industrial Partner', 120),
      location: clampString(savedItem.location || '', 120),
      logo_url: (savedItem.logo_url || '').trim().slice(0, 500_000),
      is_active: Boolean(savedItem.is_active),
      order_index: Math.max(0, Math.min(10000, Math.round(savedItem.order_index))),
      created_at: clampString(savedItem.created_at || nowIso, 64) || nowIso,
      updated_at: nowIso
    };

    const deleted = loadStored<string[]>(STORAGE_KEYS.DELETED_CLIENT_LOGOS, []).filter(id => id !== savedItem.id);
    memoryClientLogosCache = sortedList;
    saveStored(STORAGE_KEYS.DELETED_CLIENT_LOGOS, deleted);
    saveStored(STORAGE_KEYS.CLIENT_LOGOS, sortedList);
    this.syncClientLogosToWebsiteCache(sortedList);

    let syncedToCloud = false;
    let warning: string | undefined;
    if (hasVerifiedFirebaseAdminAuth()) {
      try {
        await firebaseService.setDocument('clientLogos', firestoreClientDoc);
        syncedToCloud = true;
      } catch (err) {
        warning = err instanceof Error ? err.message : 'Cloud sync skipped; saved locally.';
        console.warn('Firestore clientLogos save warning:', warning);
      }
    }

    this.logAction(
      actorName,
      'admin@flashsolar.in',
      existingIdx >= 0 ? 'CLIENT_LOGO_UPDATED' : 'CLIENT_LOGO_CREATED',
      'ClientLogo',
      savedItem.id,
      `${existingIdx >= 0 ? 'Updated' : 'Added'} client logo "${savedItem.name}" (${savedItem.is_active ? 'Visible' : 'Hidden'}).`
    );
    notifyListeners();
    return { saved: savedItem, syncedToCloud, warning };
  },

  async toggleClientLogoVisibility(
    id: string,
    isActive: boolean,
    actorName: string = 'Manager'
  ): Promise<{ saved: HomepageClientItem; syncedToCloud: boolean }> {
    if (!hasAuthorizedManagerSession()) {
      throw new Error('Unauthorized: Only authorized managers or administrators can change client visibility.');
    }
    const existing = this.getClientLogos().find(c => c.id === id);
    if (!existing) {
      throw new Error('Client record not found.');
    }
    return this.saveClientLogo({ ...existing, is_active: isActive }, actorName);
  },

  async reorderClientLogos(
    orderedIds: string[],
    actorName: string = 'Manager'
  ): Promise<{ clients: HomepageClientItem[]; syncedToCloud: boolean }> {
    if (!hasAuthorizedManagerSession()) {
      throw new Error('Unauthorized: Only authorized managers or administrators can reorder clients.');
    }
    const current = this.getClientLogos();
    const byId = new Map(current.map(c => [c.id, c]));
    const nowIso = new Date().toISOString();
    const reordered: HomepageClientItem[] = [];

    orderedIds.forEach(id => {
      const item = byId.get(id);
      if (item) {
        reordered.push(item);
        byId.delete(id);
      }
    });
    byId.forEach(item => reordered.push(item));

    const updated: HomepageClientItem[] = reordered.map((item, idx) => ({
      id: sanitizeSafeId(item.id, 'cli'),
      name: clampString(item.name || 'Client Partner', 160) || 'Client Partner',
      sector: clampString(item.sector || 'Industrial Partner', 120),
      location: clampString(item.location || '', 120),
      logo_url: (item.logo_url || '').trim().slice(0, 500_000),
      is_active: item.is_active !== false,
      order_index: idx + 1,
      created_at: clampString(item.created_at || nowIso, 64) || nowIso,
      updated_at: nowIso
    }));

    memoryClientLogosCache = updated;
    saveStored(STORAGE_KEYS.CLIENT_LOGOS, updated);
    this.syncClientLogosToWebsiteCache(updated);

    let syncedToCloud = false;
    if (hasVerifiedFirebaseAdminAuth()) {
      try {
        await Promise.all(
          updated.map(item => firebaseService.setDocument('clientLogos', item))
        );
        syncedToCloud = true;
      } catch (err) {
        console.warn('Firestore clientLogos reorder warning:', err instanceof Error ? err.message : err);
      }
    }

    this.logAction(
      actorName,
      'admin@flashsolar.in',
      'CLIENT_LOGOS_REORDERED',
      'ClientLogo',
      'order',
      `Updated homepage display order for ${updated.length} client logo entries.`
    );
    notifyListeners();
    return { clients: updated, syncedToCloud };
  },

  async deleteClientLogo(
    id: string,
    actorName: string = 'Manager'
  ): Promise<{ deleted: boolean; syncedToCloud: boolean }> {
    if (!hasAuthorizedManagerSession()) {
      throw new Error('Unauthorized: Only authorized managers or administrators can delete clients.');
    }
    const current = this.getClientLogos();
    const target = current.find(c => c.id === id);
    if (!target) {
      return { deleted: false, syncedToCloud: false };
    }

    const remaining = current
      .filter(c => c.id !== id)
      .map((item, idx) => ({ ...item, order_index: idx + 1 }));

    const deletedIds = Array.from(
      new Set([...loadStored<string[]>(STORAGE_KEYS.DELETED_CLIENT_LOGOS, []), id])
    );
    memoryClientLogosCache = remaining;
    saveStored(STORAGE_KEYS.DELETED_CLIENT_LOGOS, deletedIds);
    saveStored(STORAGE_KEYS.CLIENT_LOGOS, remaining);
    this.syncClientLogosToWebsiteCache(remaining);

    let syncedToCloud = false;
    if (hasVerifiedFirebaseAdminAuth()) {
      try {
        await firebaseService.deleteDocument('clientLogos', id);
        if (target.logo_url && target.logo_url.startsWith('http')) {
          await firebaseService.deleteFile(target.logo_url);
        }
        syncedToCloud = true;
      } catch (err) {
        console.warn('Firestore clientLogos delete warning:', err instanceof Error ? err.message : err);
      }
    }

    this.logAction(
      actorName,
      'admin@flashsolar.in',
      'CLIENT_LOGO_DELETED',
      'ClientLogo',
      id,
      `Deleted client "${target.name}" from Client Logo Management.`
    );
    notifyListeners();
    return { deleted: true, syncedToCloud };
  },

  isCloudAdminConnected(): boolean {
    return hasVerifiedFirebaseAdminAuth();
  },

  async syncAllClientLogosToCloud(
    actorName: string = 'Manager'
  ): Promise<{ syncedCount: number; failedCount: number; error?: string }> {
    if (!hasVerifiedFirebaseAdminAuth()) {
      return {
        syncedCount: 0,
        failedCount: 0,
        error: 'Please sign in with an authorized Google Admin account to sync client logos to the live website.'
      };
    }
    const nowIso = new Date().toISOString();
    const list = this.getClientLogos();
    let syncedCount = 0;
    let failedCount = 0;
    let lastError: string | undefined;

    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const docPayload: HomepageClientItem = {
        id: sanitizeSafeId(item.id, 'cli'),
        name: clampString(item.name || 'Client Partner', 160) || 'Client Partner',
        sector: clampString(item.sector || 'Industrial Partner', 120),
        location: clampString(item.location || '', 120),
        logo_url: (item.logo_url || '').trim().slice(0, 500_000),
        is_active: item.is_active !== false,
        order_index: Math.max(0, Math.min(10000, Math.round(item.order_index || i + 1))),
        created_at: clampString(item.created_at || nowIso, 64) || nowIso,
        updated_at: nowIso
      };
      try {
        await firebaseService.setDocument('clientLogos', docPayload);
        syncedCount++;
      } catch (err) {
        failedCount++;
        lastError = err instanceof Error ? err.message : String(err);
      }
    }

    this.logAction(
      actorName,
      auth.currentUser?.email || 'admin@flashsolar.in',
      'CLIENT_LOGOS_CLOUD_SYNCED',
      'ClientLogo',
      'batch',
      `Synced ${syncedCount} client logo records to Cloud Firestore (${failedCount} failed).`
    );
    notifyListeners();
    return { syncedCount, failedCount, error: lastError };
  }
};
