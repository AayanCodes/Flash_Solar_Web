import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Users,
  Eye,
  FileText,
  Mail,
  Download,
  Search,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MessageSquare,
  MessageCircle,
  Send,
  Trash2,
  X,
  RefreshCw,
  ShieldCheck,
  Activity,
  Phone,
  MapPin,
  Building2,
  History,
  BarChart3,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Database,
  Gauge,
  Globe,
  RotateCcw,
  Smartphone,
  Monitor,
  Tablet,
  Link2,
  Languages,
  UserCheck
} from 'lucide-react';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, formatFirebaseAuthError } from '../../firebase/config';
import { db } from '../../services/db';
import {
  deriveLocationFromTimezone,
  getAdminRequestHeaders,
  requestServerAdminSession
} from '../../services/analytics';
import {
  exportMultiSheetExcel,
  exportReportToPDF,
  type ReportExportOptions
} from '../../services/exportImport';
import { ExportButtons } from '../ui/ExportImportToolbar';
import {
  EmailNotificationStatus,
  LeadEnquiryType,
  LeadRecord,
  LeadSegment,
  LeadStatus,
  PageViewRecord,
  VisitorSession
} from '../../types';

interface VisitorAnalyticsManagerProps {
  managerName: string;
  managerEmail: string;
  initialLeadId?: string;
  onToast?: (msg: string) => void;
}

type ManagerTab = 'leads' | 'analytics' | 'system_quota' | 'local_activity';
type DateRangePreset = 'all' | 'today' | '7d' | '30d' | 'custom';
type TrendGranularity = 'daily' | 'weekly' | 'monthly';

interface ResendQuotaSnapshot {
  dailySent: number;
  dailyLimit: number;
  dailyPercent: number;
  monthlySent: number;
  monthlyLimit: number;
  monthlyPercent: number;
  warningThresholdPercent: number;
  approachingQuota: boolean;
  quotaExceeded: boolean;
  dateKey: string;
  monthKey: string;
}

interface ResendStatusResponse {
  ok: boolean;
  provider: 'resend';
  configured: boolean;
  missingVars: string[];
  toEmail: string;
  fromEmail: string;
  fromEmailConfigured: boolean;
  apiKeyConfigured: boolean;
  quota: ResendQuotaSnapshot;
  verifiedAdmin?: string;
  authMethod?: string;
}

const LEAD_STATUSES: LeadStatus[] = ['New', 'Follow-Up', 'Converted', 'Lost'];

function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds || 0));
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}m ${rem}s`;
}

function formatVisitorCodes(rawId: string | undefined): { badgeId: string; rawCode: string } {
  const cleaned = (rawId || 'VIS_UNKNOWN').trim();
  const parts = cleaned.split(/[_-]+/).filter(Boolean);
  let suffix = cleaned;
  if (parts.length >= 2 && parts[0].toLowerCase() === 'vis') {
    suffix = parts[parts.length - 1];
  } else if (cleaned.toLowerCase().startsWith('vis')) {
    suffix = cleaned.slice(3).replace(/^[_-]+/, '');
  }
  const compact = suffix.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 12) || 'SESSION';
  return {
    badgeId: `VIS-${compact}`,
    rawCode: `VIS_${compact}`
  };
}

function formatCheckedSectionLabel(rawPath: string): string {
  const trimmed = (rawPath || '/').trim();
  if (!trimmed || trimmed === '/' || trimmed === '#') return '#home';
  const stripped = trimmed.replace(/^[#/]+/, '').split(/[?#]/)[0];
  if (!stripped) return '#home';
  return `#${stripped.toLowerCase()}`;
}

function resolveVisitorLocationLabel(session: VisitorSession): string {
  const approx = (session.approx_location || '').trim();
  const isGenericBad =
    !approx ||
    approx.toLowerCase() === 'unavailable' ||
    approx.toLowerCase() === 'approximate location unavailable';
  if (!isGenericBad) return approx;

  const city = (session.city || '').trim();
  const country = (session.country || '').trim();
  if (city && country) return `${city}, ${country}`;
  if (country) return country;

  if (session.timezone) {
    const derived = deriveLocationFromTimezone(session.timezone);
    if (derived.label) return derived.label;
  }
  return 'Local Region';
}

function formatVisitorSource(referrer: string | undefined): string {
  const raw = (referrer || '').trim();
  if (
    !raw ||
    raw.toLowerCase() === 'direct' ||
    raw.toLowerCase() === 'direct visit' ||
    raw.toLowerCase() === 'internal navigation'
  ) {
    return 'Direct Visit';
  }
  return raw.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0] || 'Direct Visit';
}

function formatDeviceOsLabel(category: VisitorSession['device_category'], os: string | undefined): string {
  const dev = category === 'mobile' ? 'Mobile' : category === 'tablet' ? 'Tablet' : 'Desktop';
  const cleanOs = (os || '').trim();
  if (!cleanOs || cleanOs.toLowerCase() === 'unknown') return dev;
  return `${dev} · ${cleanOs}`;
}

function normalizePhoneDigits(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function buildWhatsAppUrl(lead: LeadRecord): string {
  const digits = normalizePhoneDigits(lead.phone);
  const text = encodeURIComponent(
    `Hello ${lead.customer_name}, this is ${'Flash Solar Technology Projects'} regarding your ${
      lead.enquiry_type === 'quote' ? 'Solar Feasibility Quote Request' : 'Project Enquiry'
    } (Ref: ${lead.id}). How may we assist you?`
  );
  return digits ? `https://wa.me/${digits}?text=${text}` : '#';
}

function buildTelUrl(phone: string): string {
  const cleaned = (phone || '').replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '#';
}

function getStatusBadgeClass(status: LeadStatus): string {
  switch (status) {
    case 'New':
      return 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800';
    case 'Follow-Up':
      return 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800';
    case 'Converted':
      return 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
    case 'Lost':
      return 'bg-neutral-100 text-neutral-700 dark:bg-slate-800 dark:text-slate-300 border-neutral-200 dark:border-slate-700';
  }
}

function renderEmailBadge(status: EmailNotificationStatus) {
  if (status === 'sent') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
        <CheckCircle2 className="w-3 h-3" />
        Sent
      </span>
    );
  }
  if (status === 'failed') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
        <AlertTriangle className="w-3 h-3" />
        Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
      <Clock className="w-3 h-3" />
      Pending Resend
    </span>
  );
}

function matchesDateFilter(
  isoDate: string | undefined,
  preset: DateRangePreset,
  fromDate: string,
  toDate: string
): boolean {
  if (preset === 'all') return true;
  if (!isoDate) return false;
  const ts = Date.parse(isoDate);
  if (!Number.isFinite(ts)) return false;

  const now = new Date();
  if (preset === 'today') {
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return ts >= startOfToday;
  }
  if (preset === '7d') {
    return ts >= Date.now() - 7 * 24 * 60 * 60 * 1000;
  }
  if (preset === '30d') {
    return ts >= Date.now() - 30 * 24 * 60 * 60 * 1000;
  }
  if (preset === 'custom') {
    if (fromDate) {
      const fromTs = new Date(`${fromDate}T00:00:00`).getTime();
      if (Number.isFinite(fromTs) && ts < fromTs) return false;
    }
    if (toDate) {
      const toTs = new Date(`${toDate}T23:59:59.999`).getTime();
      if (Number.isFinite(toTs) && ts > toTs) return false;
    }
  }
  return true;
}

function toDayKey(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function toMonthKey(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${yyyy}-${mm}`;
}

export const VisitorAnalyticsManager: React.FC<VisitorAnalyticsManagerProps> = ({
  managerName,
  managerEmail,
  initialLeadId,
  onToast
}) => {
  const [activeTab, setActiveTab] = useState<ManagerTab>('leads');
  const [refreshTick, setRefreshTick] = useState(0);

  // Filters: Leads
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | LeadEnquiryType>('all');
  const [segmentFilter, setSegmentFilter] = useState<'all' | LeadSegment>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<DateRangePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Pagination (local table + Firestore cursor)
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [cloudCursor, setCloudCursor] = useState<any>(null);
  const [cloudHasMore, setCloudHasMore] = useState<boolean>(false);
  const [cloudSyncing, setCloudSyncing] = useState<boolean>(false);
  const [cloudSyncMessage, setCloudSyncMessage] = useState<string | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);

  // Analytics view toggle
  const [trendGranularity, setTrendGranularity] = useState<TrendGranularity>('daily');

  // Lead detail modal
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(initialLeadId || null);
  const [newNoteText, setNewNoteText] = useState('');
  const [confirmDeleteLeadId, setConfirmDeleteLeadId] = useState<string | null>(null);

  // Website Visitors tab filters & pagination
  const [visitorSearchQuery, setVisitorSearchQuery] = useState('');
  const [visitorDeviceFilter, setVisitorDeviceFilter] = useState<'all' | 'mobile' | 'desktop' | 'tablet'>('all');
  const [visitorPage, setVisitorPage] = useState<number>(1);
  const [confirmClearVisitors, setConfirmClearVisitors] = useState(false);

  // Firebase Auth state for Firestore Admin Sync
  const [firebaseAdminEmail, setFirebaseAdminEmail] = useState<string | null>(
    auth.currentUser?.email || null
  );
  const [authActionLoading, setAuthActionLoading] = useState(false);

  // Server Resend Status & Quota
  const [resendStatus, setResendStatus] = useState<ResendStatusResponse | null>(null);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);
  const [testEmailRunning, setTestEmailRunning] = useState(false);
  const [testEmailFeedback, setTestEmailFeedback] = useState<{
    status: EmailNotificationStatus;
    detail: string;
    recipient?: string;
  } | null>(null);

  useEffect(() => {
    return db.subscribe(() => setRefreshTick(t => t + 1));
  }, []);

  const autoSyncedAdminRef = useRef<string | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, (fbUser) => {
      setFirebaseAdminEmail(fbUser?.email || null);
    });
  }, []);

  // One-time automatic cloud lead sync whenever a verified Firebase Admin session is active
  useEffect(() => {
    if (!firebaseAdminEmail) {
      autoSyncedAdminRef.current = null;
      return;
    }
    if (autoSyncedAdminRef.current === firebaseAdminEmail) return;
    autoSyncedAdminRef.current = firebaseAdminEmail;
    void (async () => {
      setCloudSyncing(true);
      const res = await db.fetchLeadsFromCloud(50, null);
      setCloudSyncing(false);
      if (res.success) {
        setCloudCursor(res.lastDoc);
        setCloudHasMore(res.hasMore);
        setCloudSyncError(null);
      } else if (res.error) {
        setCloudSyncError(
          res.error.includes('permission') || res.error.includes('PERMISSION_DENIED')
            ? 'Firestore cloud read requires an authorized admin Google account.'
            : res.error
        );
      }
    })();
  }, [firebaseAdminEmail]);

  useEffect(() => {
    if (initialLeadId) {
      setActiveTab('leads');
      setSelectedLeadId(initialLeadId);
    }
  }, [initialLeadId]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, typeFilter, segmentFilter, statusFilter, cityFilter, sourceFilter, datePreset, fromDate, toDate, pageSize]);

  const fetchResendAndQuotaStatus = async () => {
    setResendLoading(true);
    setResendError(null);
    try {
      const headers = await getAdminRequestHeaders();
      if (!headers.Authorization) {
        setResendStatus(null);
        setResendError(
          'Server admin verification token is required after a page reload. Click "Connect Google Admin Auth" below or sign in again to inspect Resend status.'
        );
        return;
      }
      const res = await fetch('/api/email/status', { headers });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setResendError(
          (data && data.error) || `Server verification required (HTTP ${res.status}).`
        );
        return;
      }
      setResendStatus(data as ResendStatusResponse);
    } catch {
      setResendError('Notification server (/api/email/status) is unavailable in this runtime.');
    } finally {
      setResendLoading(false);
    }
  };

  useEffect(() => {
    void fetchResendAndQuotaStatus();
  }, [managerEmail, firebaseAdminEmail]);

  // Data from DB
  const leads: LeadRecord[] = useMemo(() => db.getLeadRecords(), [refreshTick]);
  const firestoreQuota = useMemo(() => db.getFirestoreQuotaUsage(), [refreshTick]);
  const localSessions: VisitorSession[] = useMemo(() => db.getVisitorSessions(), [refreshTick]);
  const localPageViews: PageViewRecord[] = useMemo(() => db.getPageViews(), [refreshTick]);
  const retentionConfig = useMemo(() => db.getAnalyticsRetentionConfig(), [refreshTick]);

  const selectedLead = useMemo(
    () => (selectedLeadId ? leads.find(l => l.id === selectedLeadId) || null : null),
    [leads, selectedLeadId]
  );

  // Unique dropdown values derived from real leads
  const availableCities = useMemo(() => {
    const set = new Set<string>();
    leads.forEach(l => {
      const c = (l.city || '').trim();
      if (c) set.add(c);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [leads]);

  const availableSources = useMemo(() => {
    const set = new Set<string>();
    leads.forEach(l => {
      const s = (l.source_page || '/').trim();
      if (s) set.add(s);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [leads]);

  // Core KPIs
  const kpis = useMemo(() => {
    const total = leads.length;
    const newCount = leads.filter(l => l.status === 'New').length;
    const followUpCount = leads.filter(l => l.status === 'Follow-Up').length;
    const convertedCount = leads.filter(l => l.status === 'Converted').length;
    const lostCount = leads.filter(l => l.status === 'Lost').length;
    const quoteCount = leads.filter(l => l.enquiry_type === 'quote').length;
    const contactCount = leads.filter(l => l.enquiry_type === 'contact').length;
    const conversionPct = total > 0 ? Math.round((convertedCount / total) * 1000) / 10 : 0;
    const handledCount = followUpCount + convertedCount + lostCount;
    const followUpRatePct = total > 0 ? Math.round((handledCount / total) * 1000) / 10 : 0;
    const totalNotes = leads.reduce((sum, l) => sum + (l.notes?.length || 0), 0);
    return {
      total,
      newCount,
      followUpCount,
      convertedCount,
      lostCount,
      quoteCount,
      contactCount,
      conversionPct,
      handledCount,
      followUpRatePct,
      totalNotes
    };
  }, [leads]);

  // Executive Overview metrics (Top Form/Service, Today's Visits, Latest Activity)
  const overviewHighlights = useMemo(() => {
    const serviceCounts = new Map<string, number>();
    leads.forEach(l => {
      const label =
        (l.project_type || '').trim() ||
        (l.enquiry_type === 'quote' ? 'Solar EPC Quote Request' : 'General Project Enquiry');
      serviceCounts.set(label, (serviceCounts.get(label) || 0) + 1);
    });
    let topServiceName = 'No enquiries yet';
    let topServiceCount = 0;
    for (const [name, count] of serviceCounts.entries()) {
      if (count > topServiceCount) {
        topServiceName = name;
        topServiceCount = count;
      }
    }

    const now = new Date();
    const startOfTodayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const visitsToday = localSessions.filter(s => {
      const ts = Date.parse(s.last_visit_at || s.first_visit_at || '');
      return Number.isFinite(ts) && ts >= startOfTodayMs;
    }).length;

    const latestSession = localSessions[0] || null;
    const latestLead = leads[0] || null;
    const latestSessionTs = latestSession ? Date.parse(latestSession.last_visit_at || '') : 0;
    const latestLeadTs = latestLead ? Date.parse(latestLead.submitted_at || '') : 0;

    let latestActivityTime = 'No activity yet';
    let latestActivityMeta = 'Waiting for first visit';

    if (latestSession && latestSessionTs >= latestLeadTs) {
      latestActivityTime = formatDateTime(latestSession.last_visit_at);
      const devLabel =
        latestSession.device_category === 'mobile'
          ? 'Mobile'
          : latestSession.device_category === 'tablet'
            ? 'Tablet'
            : 'Desktop';
      latestActivityMeta = `${devLabel} (${latestSession.browser || 'Browser'})`;
    } else if (latestLead) {
      latestActivityTime = formatDateTime(latestLead.submitted_at);
      latestActivityMeta = `${latestLead.customer_name} · ${latestLead.enquiry_type === 'quote' ? 'Quote' : 'Contact'}`;
    }

    return {
      topServiceName,
      topServiceCount,
      visitsToday,
      latestActivityTime,
      latestActivityMeta
    };
  }, [leads, localSessions]);

  // Filtered Website Visitors
  const filteredVisitorSessions = useMemo(() => {
    const q = visitorSearchQuery.trim().toLowerCase();
    return localSessions.filter(s => {
      if (visitorDeviceFilter !== 'all' && s.device_category !== visitorDeviceFilter) return false;
      if (!q) return true;
      const codes = formatVisitorCodes(s.visitor_id);
      const loc = resolveVisitorLocationLabel(s).toLowerCase();
      const src = formatVisitorSource(s.referrer).toLowerCase();
      const pages = (s.pages_visited || []).map(formatCheckedSectionLabel).join(' ').toLowerCase();
      return (
        codes.badgeId.toLowerCase().includes(q) ||
        codes.rawCode.toLowerCase().includes(q) ||
        (s.visitor_id || '').toLowerCase().includes(q) ||
        loc.includes(q) ||
        (s.timezone || '').toLowerCase().includes(q) ||
        (s.browser || '').toLowerCase().includes(q) ||
        (s.os || '').toLowerCase().includes(q) ||
        (s.language || '').toLowerCase().includes(q) ||
        (s.screen_resolution || '').toLowerCase().includes(q) ||
        src.includes(q) ||
        pages.includes(q)
      );
    });
  }, [localSessions, visitorSearchQuery, visitorDeviceFilter]);

  const VISITOR_PAGE_SIZE = 20;
  const totalVisitorPages = Math.max(1, Math.ceil(filteredVisitorSessions.length / VISITOR_PAGE_SIZE));
  const safeVisitorPage = Math.min(visitorPage, totalVisitorPages);
  const paginatedVisitorSessions = useMemo(() => {
    const start = (safeVisitorPage - 1) * VISITOR_PAGE_SIZE;
    return filteredVisitorSessions.slice(start, start + VISITOR_PAGE_SIZE);
  }, [filteredVisitorSessions, safeVisitorPage]);

  // Filtered Leads
  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter(lead => {
      if (typeFilter !== 'all' && lead.enquiry_type !== typeFilter) return false;
      if (segmentFilter !== 'all' && lead.customer_segment !== segmentFilter) return false;
      if (statusFilter !== 'all' && lead.status !== statusFilter) return false;
      if (cityFilter !== 'all' && (lead.city || '').trim() !== cityFilter) return false;
      if (sourceFilter !== 'all' && (lead.source_page || '/').trim() !== sourceFilter) return false;
      if (!matchesDateFilter(lead.submitted_at, datePreset, fromDate, toDate)) return false;
      if (!q) return true;
      return (
        lead.id.toLowerCase().includes(q) ||
        lead.customer_name.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        (lead.city || '').toLowerCase().includes(q) ||
        (lead.company_name || '').toLowerCase().includes(q) ||
        (lead.project_location || '').toLowerCase().includes(q) ||
        (lead.source_page || '').toLowerCase().includes(q) ||
        (lead.project_type || '').toLowerCase().includes(q) ||
        (lead.message || '').toLowerCase().includes(q)
      );
    });
  }, [leads, searchQuery, typeFilter, segmentFilter, statusFilter, cityFilter, sourceFilter, datePreset, fromDate, toDate]);

  // Paginated slice
  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLeads = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredLeads.slice(start, start + pageSize);
  }, [filteredLeads, safePage, pageSize]);

  const recentLeads = useMemo(() => leads.slice(0, 5), [leads]);

  // =========================================================================
  // ANALYTICS COMPUTATIONS (DAILY / WEEKLY / MONTHLY, SEGMENT, CITY, SOURCE)
  // =========================================================================
  const analyticsData = useMemo(() => {
    const now = new Date();

    // 1. Daily (last 14 days)
    const dailyBuckets: { key: string; label: string; count: number; converted: number }[] = [];
    const dailyMap = new Map<string, { count: number; converted: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = toDayKey(d);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      dailyMap.set(key, { count: 0, converted: 0 });
      dailyBuckets.push({ key, label, count: 0, converted: 0 });
    }

    // 2. Weekly (last 8 weeks)
    const weeklyBuckets: { startMs: number; endMs: number; label: string; count: number; converted: number }[] = [];
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
    for (let w = 7; w >= 0; w--) {
      const endMs = todayEnd - w * 7 * 86400000;
      const startMs = endMs - 7 * 86400000 + 1;
      const startD = new Date(startMs);
      const label = `${startD.getDate()} ${startD.toLocaleDateString('en-IN', { month: 'short' })}`;
      weeklyBuckets.push({ startMs, endMs, label, count: 0, converted: 0 });
    }

    // 3. Monthly (last 6 months)
    const monthlyBuckets: { key: string; label: string; count: number; converted: number }[] = [];
    const monthlyMap = new Map<string, { count: number; converted: number }>();
    for (let m = 5; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const key = toMonthKey(d);
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      monthlyMap.set(key, { count: 0, converted: 0 });
      monthlyBuckets.push({ key, label, count: 0, converted: 0 });
    }

    // Segment, City, Source aggregations
    let residentialCount = 0;
    let residentialConverted = 0;
    let commercialCount = 0;
    let commercialConverted = 0;
    const cityCounts = new Map<string, number>();
    const sourceCounts = new Map<string, { total: number; quote: number; contact: number }>();

    leads.forEach(lead => {
      if (lead.customer_segment === 'Residential') {
        residentialCount += 1;
        if (lead.status === 'Converted') residentialConverted += 1;
      } else {
        commercialCount += 1;
        if (lead.status === 'Converted') commercialConverted += 1;
      }

      const cityName = (lead.city || '').trim() || 'Unspecified';
      cityCounts.set(cityName, (cityCounts.get(cityName) || 0) + 1);

      const src = (lead.source_page || '/').trim() || '/';
      const prevSrc = sourceCounts.get(src) || { total: 0, quote: 0, contact: 0 };
      prevSrc.total += 1;
      if (lead.enquiry_type === 'quote') prevSrc.quote += 1;
      else prevSrc.contact += 1;
      sourceCounts.set(src, prevSrc);

      const ts = Date.parse(lead.submitted_at || '');
      if (!Number.isFinite(ts)) return;
      const dt = new Date(ts);

      const dKey = toDayKey(dt);
      const dBucket = dailyMap.get(dKey);
      if (dBucket) {
        dBucket.count += 1;
        if (lead.status === 'Converted') dBucket.converted += 1;
      }

      for (const wb of weeklyBuckets) {
        if (ts >= wb.startMs && ts <= wb.endMs) {
          wb.count += 1;
          if (lead.status === 'Converted') wb.converted += 1;
          break;
        }
      }

      const mKey = toMonthKey(dt);
      const mBucket = monthlyMap.get(mKey);
      if (mBucket) {
        mBucket.count += 1;
        if (lead.status === 'Converted') mBucket.converted += 1;
      }
    });

    dailyBuckets.forEach(b => {
      const m = dailyMap.get(b.key);
      if (m) {
        b.count = m.count;
        b.converted = m.converted;
      }
    });

    monthlyBuckets.forEach(b => {
      const m = monthlyMap.get(b.key);
      if (m) {
        b.count = m.count;
        b.converted = m.converted;
      }
    });

    const currentMonth = monthlyBuckets[monthlyBuckets.length - 1]?.count || 0;
    const prevMonth = monthlyBuckets[monthlyBuckets.length - 2]?.count || 0;
    const momDeltaPct =
      prevMonth > 0
        ? Math.round(((currentMonth - prevMonth) / prevMonth) * 100)
        : currentMonth > 0
          ? 100
          : 0;

    const topCities = Array.from(cityCounts.entries())
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const sources = Array.from(sourceCounts.entries())
      .map(([source, stats]) => ({ source, ...stats }))
      .sort((a, b) => b.total - a.total);

    return {
      dailyBuckets,
      weeklyBuckets,
      monthlyBuckets,
      currentMonth,
      prevMonth,
      momDeltaPct,
      residentialCount,
      residentialConverted,
      commercialCount,
      commercialConverted,
      topCities,
      sources
    };
  }, [leads]);

  const activeTrendSeries =
    trendGranularity === 'daily'
      ? analyticsData.dailyBuckets
      : trendGranularity === 'weekly'
        ? analyticsData.weeklyBuckets
        : analyticsData.monthlyBuckets;

  const maxTrendCount = Math.max(1, ...activeTrendSeries.map(b => b.count));
  const maxMonthlyCount = Math.max(1, ...analyticsData.monthlyBuckets.map(b => b.count));

  // Combined quota warning banner condition (>= 75% of any free-tier cap)
  const quotaWarningActive = Boolean(firestoreQuota.warning || resendStatus?.quota?.approachingQuota);

  // =========================================================================
  // HANDLERS
  // =========================================================================
  const handleSyncFromFirestore = async (loadMore: boolean = false) => {
    setCloudSyncing(true);
    setCloudSyncError(null);
    setCloudSyncMessage(null);
    const res = await db.fetchLeadsFromCloud(25, loadMore ? cloudCursor : null);
    setCloudSyncing(false);
    if (!res.success) {
      const isPermErr = Boolean(
        res.error?.includes('permission') ||
          res.error?.includes('PERMISSION_DENIED') ||
          res.error?.includes('Missing or insufficient permissions')
      );
      setCloudSyncError(
        isPermErr
          ? firebaseAdminEmail
            ? `Signed-in Google account (${firebaseAdminEmail}) does not have Firestore admin permission. Click "Switch Google Account" and sign in with an authorized admin email (e.g., aayanmalik3114@gmail.com).`
            : 'Firestore cloud read requires verified Firebase Admin sign-in. Click "Connect Google Auth" to load all leads from Cloud Firestore.'
          : res.error || 'Could not sync leads from Firestore.'
      );
      return;
    }
    setCloudCursor(res.lastDoc);
    setCloudHasMore(res.hasMore);
    setCloudSyncMessage(
      res.fetchedCount > 0
        ? `Synced ${res.fetchedCount} lead${res.fetchedCount === 1 ? '' : 's'} from Firestore (on-demand paginated query).`
        : 'Firestore synced — no additional cloud leads found.'
    );
    if (onToast) {
      onToast(`Synced ${res.fetchedCount} lead(s) from Firestore.`);
    }
  };

  const handleConnectGoogleAdmin = async () => {
    setAuthActionLoading(true);
    setCloudSyncError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      const fbEmail = (cred.user.email || '').trim().toLowerCase();
      const idToken = await cred.user.getIdToken();
      const verified = await requestServerAdminSession({ firebaseIdToken: idToken });
      const authorizedAdminEmails = new Set([
        'aayanmalik3114@gmail.com',
        'alishamsher1975@gmail.com',
        'altaf8132@gmail.com',
        'hr@flashsolar.in',
        'projects@flashsolar.in',
        'admin@flashsolar.in',
        'manager@flashsolar.in',
        'accounts@flashsolar.in'
      ]);
      const isLocallyAllowlisted = Boolean(cred.user.emailVerified && authorizedAdminEmails.has(fbEmail));

      if (!verified.ok && !(verified.serverUnavailable && isLocallyAllowlisted)) {
        await signOut(auth).catch(() => {});
        setCloudSyncError(
          verified.error ||
            `Google account "${fbEmail}" is not in the authorized Flash Solar admin allowlist.`
        );
        return;
      }
      if (onToast) onToast(`Firebase Admin verified as ${cred.user.email}.`);
      await fetchResendAndQuotaStatus();
      await handleSyncFromFirestore(false);
    } catch (err) {
      setCloudSyncError(formatFirebaseAuthError(err));
    } finally {
      setAuthActionLoading(false);
    }
  };

  const handleStatusChange = (leadId: string, nextStatus: LeadStatus) => {
    const updated = db.updateLeadStatus(leadId, nextStatus, managerName, managerEmail);
    if (updated && onToast) {
      onToast(`Lead ${leadId} moved to "${nextStatus}".`);
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !newNoteText.trim()) return;
    const updated = db.addLeadNote(selectedLead.id, newNoteText, managerName, managerEmail);
    if (updated) {
      setNewNoteText('');
      if (onToast) onToast(`Internal note saved on lead ${selectedLead.id}.`);
    }
  };

  const handleDeleteLead = (leadId: string) => {
    const deleted = db.deleteLeadRecord(leadId, managerName, managerEmail);
    if (deleted) {
      setConfirmDeleteLeadId(null);
      if (selectedLeadId === leadId) setSelectedLeadId(null);
      if (onToast) onToast(`Lead ${leadId} deleted.`);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setSegmentFilter('all');
    setStatusFilter('all');
    setCityFilter('all');
    setSourceFilter('all');
    setDatePreset('all');
    setFromDate('');
    setToDate('');
  };

  const activeLeadsFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (typeFilter !== 'all') parts.push(`Type: ${typeFilter}`);
    if (segmentFilter !== 'all') parts.push(`Segment: ${segmentFilter}`);
    if (statusFilter !== 'all') parts.push(`Status: ${statusFilter}`);
    if (cityFilter !== 'all') parts.push(`City: ${cityFilter}`);
    if (sourceFilter !== 'all') parts.push(`Source: ${sourceFilter}`);
    if (datePreset !== 'all') {
      parts.push(
        datePreset === 'custom'
          ? `Dates: ${fromDate || 'Any'} to ${toDate || 'Any'}`
          : `Range: ${datePreset}`
      );
    }
    if (searchQuery.trim()) parts.push(`Search: "${searchQuery.trim()}"`);
    return parts.length > 0 ? parts.join(' | ') : 'All Leads (No Filters)';
  }, [typeFilter, segmentFilter, statusFilter, cityFilter, sourceFilter, datePreset, fromDate, toDate, searchQuery]);

  const leadsExportReport: ReportExportOptions = useMemo(
    () => ({
      filename: 'FlashSolar_Leads_Register',
      title: 'Flash Solar Lead Management & Enquiries Register',
      subtitle: 'Qualified Website Quote Requests & Contact Enquiries',
      sheetName: 'Leads Register',
      filterSummary: activeLeadsFilterSummary,
      summaryMetrics: [
        { label: 'Total Leads', value: String(filteredLeads.length) },
        { label: 'New', value: String(filteredLeads.filter(l => l.status === 'New').length) },
        { label: 'Follow-Up', value: String(filteredLeads.filter(l => l.status === 'Follow-Up').length) },
        { label: 'Converted', value: String(filteredLeads.filter(l => l.status === 'Converted').length) },
        { label: 'Conversion %', value: `${kpis.conversionPct}%` }
      ],
      headers: [
        'Lead ID',
        'Enquiry Type',
        'Segment',
        'Status',
        'Customer Name',
        'Phone',
        'Email',
        'City',
        'Company',
        'Project Type',
        'Capacity',
        'Source Page',
        'Message',
        'Email Alert',
        'Submitted At',
        'Notes'
      ],
      rows: filteredLeads.map(l => [
        l.id,
        l.enquiry_type === 'quote' ? 'Quote Request' : 'Contact Enquiry',
        l.customer_segment,
        l.status,
        l.customer_name,
        l.phone,
        l.email,
        l.city || l.project_location || '',
        l.company_name || '',
        l.project_type || '',
        l.required_capacity || '',
        l.source_page || '/',
        l.message || '',
        l.email_notification_status,
        formatDateTime(l.submitted_at),
        l.notes?.length || 0
      ]),
      auth: {
        actorName: managerName,
        actorEmail: managerEmail,
        role: 'Manager',
        allowed: true
      }
    }),
    [filteredLeads, activeLeadsFilterSummary, kpis.conversionPct, managerName, managerEmail]
  );

  const handleExportAnalyticsExcel = async () => {
    const res = await exportMultiSheetExcel({
      filename: 'FlashSolar_Lead_Analytics',
      auth: { actorName: managerName, actorEmail: managerEmail, role: 'Manager', allowed: true },
      sheets: [
        {
          sheetName: 'Executive Summary',
          title: 'Lead Performance & Segment Summary',
          headers: ['Metric', 'Value', 'Notes'],
          rows: [
            ['Total Leads', kpis.total, `${kpis.quoteCount} quotes · ${kpis.contactCount} contacts`],
            ['New Leads', kpis.newCount, 'Awaiting first follow-up'],
            ['Follow-Up Leads', kpis.followUpCount, 'Active sales pipeline'],
            ['Converted Leads', kpis.convertedCount, `${kpis.conversionPct}% overall conversion`],
            ['Lost Leads', kpis.lostCount, 'Closed / disqualified'],
            ['Follow-Up Rate', `${kpis.followUpRatePct}%`, `${kpis.handledCount} leads actioned`],
            ['Commercial Enquiries', analyticsData.commercialCount, `${analyticsData.commercialConverted} converted`],
            ['Residential Enquiries', analyticsData.residentialCount, `${analyticsData.residentialConverted} converted`],
            ['Current Month Leads', analyticsData.currentMonth, `Previous month: ${analyticsData.prevMonth} (${analyticsData.momDeltaPct >= 0 ? '+' : ''}${analyticsData.momDeltaPct}% MoM)`]
          ]
        },
        {
          sheetName: 'Monthly Comparison',
          title: '6-Month Lead Volume & Conversion Comparison',
          headers: ['Month', 'Total Enquiries', 'Converted Leads', 'Conversion Rate (%)'],
          rows: analyticsData.monthlyBuckets.map(b => [
            b.label,
            b.count,
            b.converted,
            b.count > 0 ? Math.round((b.converted / b.count) * 1000) / 10 : 0
          ])
        },
        {
          sheetName: 'City Distribution',
          title: 'City-Wise Lead Distribution',
          headers: ['City / Hub', 'Lead Count', 'Share (%)'],
          rows: analyticsData.topCities.map(c => [
            c.city,
            c.count,
            Math.round((c.count / Math.max(1, leads.length)) * 1000) / 10
          ])
        },
        {
          sheetName: 'Source Analysis',
          title: 'Enquiry Source Page Analysis',
          headers: ['Source Page', 'Total Leads', 'Quote Requests', 'Contact Enquiries'],
          rows: analyticsData.sources.map(s => [s.source, s.total, s.quote, s.contact])
        }
      ]
    });
    if (res.ok) {
      onToast?.(`Downloaded multi-sheet Analytics Excel (${res.filename}).`);
    } else {
      onToast?.(res.error || 'Unable to export Lead Analytics Excel.');
    }
  };

  const handleExportAnalyticsPdf = () => {
    const res = exportReportToPDF({
      filename: 'FlashSolar_Lead_Analytics',
      title: 'Flash Solar Lead Analytics & Conversion Report',
      subtitle: '6-Month Trends, Segment Split, City Distribution & Enquiry Sources',
      orientation: 'landscape',
      summaryMetrics: [
        { label: 'Total Leads', value: String(kpis.total) },
        { label: 'Conversion %', value: `${kpis.conversionPct}%` },
        { label: 'Follow-Up %', value: `${kpis.followUpRatePct}%` },
        { label: 'Commercial', value: String(analyticsData.commercialCount) },
        { label: 'Residential', value: String(analyticsData.residentialCount) },
        { label: 'MoM Trend', value: `${analyticsData.momDeltaPct >= 0 ? '+' : ''}${analyticsData.momDeltaPct}%` }
      ],
      headers: ['Category', 'Label / Period', 'Total Enquiries', 'Quotes / Converted', 'Notes / Share'],
      rows: [
        ...analyticsData.monthlyBuckets.map(b => [
          'Monthly Trend',
          b.label,
          b.count,
          `${b.converted} converted`,
          `${b.count > 0 ? Math.round((b.converted / b.count) * 100) : 0}% conversion`
        ]),
        ...analyticsData.topCities.map(c => [
          'City Distribution',
          c.city,
          c.count,
          '—',
          `${Math.round((c.count / Math.max(1, leads.length)) * 100)}% of total`
        ]),
        ...analyticsData.sources.map(s => [
          'Enquiry Source',
          s.source,
          s.total,
          `${s.quote} quote`,
          `${s.contact} contact`
        ])
      ],
      auth: { actorName: managerName, actorEmail: managerEmail, role: 'Manager', allowed: true }
    });
    if (res.ok) {
      onToast?.(`Downloaded Analytics PDF report (${res.filename}).`);
    } else {
      onToast?.(res.error || 'Unable to export Lead Analytics PDF.');
    }
  };

  const handleSendTestEmail = async () => {
    setTestEmailRunning(true);
    setTestEmailFeedback(null);
    try {
      const headers = await getAdminRequestHeaders();
      if (!headers.Authorization) {
        setTestEmailFeedback({
          status: 'failed',
          detail: 'Server admin verification is required before sending a test email. Click "Connect Google Admin Auth" or sign in again.'
        });
        return;
      }
      const res = await fetch('/api/email/test', {
        method: 'POST',
        headers,
        body: JSON.stringify({})
      });
      const data = await res.json().catch(() => null);
      if (data && data.status) {
        setTestEmailFeedback({
          status: data.status,
          detail: data.detail || data.error || 'No response detail returned.',
          recipient: data.toEmail || data.recipient
        });
      } else {
        setTestEmailFeedback({
          status: 'failed',
          detail: (data && data.error) || `Server responded with HTTP ${res.status}.`
        });
      }
      await fetchResendAndQuotaStatus();
    } catch {
      setTestEmailFeedback({
        status: 'pending_resend_config',
        detail: 'Server email test route (/api/email/test) is unreachable in this runtime.'
      });
    } finally {
      setTestEmailRunning(false);
    }
  };

  const handlePurgeLocalActivity = () => {
    const res = db.purgeExpiredAnalytics(managerName);
    if (onToast) {
      onToast(
        `Cleaned local browser analytics older than ${retentionConfig.retention_days} days (${res.sessionsRemoved} sessions, ${res.viewsRemoved} views).`
      );
    }
  };

  const handleDeleteVisitorSession = (sessionId: string) => {
    const ok = db.deleteVisitorSession(sessionId);
    if (ok && onToast) {
      onToast('Visitor session removed from local log.');
    }
  };

  const handleClearAllVisitorSessions = () => {
    const count = db.clearVisitorSessions(managerName);
    setConfirmClearVisitors(false);
    setVisitorPage(1);
    if (onToast) {
      onToast(`Cleared ${count} local visitor session(s).`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Free-Tier Quota Warning Banner (renders automatically at >= 75% usage) */}
      {quotaWarningActive && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <div className="font-bold text-sm">Approaching Free-Tier Quota Limit</div>
            <p className="leading-relaxed">
              {firestoreQuota.warning &&
                `Firestore daily usage is at ${firestoreQuota.read_percent}% reads / ${firestoreQuota.write_percent}% writes. `}
              {resendStatus?.quota?.approachingQuota &&
                `Resend email usage is at ${resendStatus.quota.dailyPercent}% daily (${resendStatus.quota.dailySent}/${resendStatus.quota.dailyLimit}) / ${resendStatus.quota.monthlyPercent}% monthly (${resendStatus.quota.monthlySent}/${resendStatus.quota.monthlyLimit}). `}
              Free-tier protection is active — paid billing will never be silently activated.
            </p>
          </div>
        </div>
      )}

      {/* Executive Lead Desk Header Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#20252B] dark:bg-[#131B2B] text-white border border-[#E9A923]/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <h2 className="font-outfit font-bold text-sm sm:text-base text-white">
          Flash Solar Lead Management &amp; Analytics System
        </h2>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={authActionLoading}
            onClick={() => void handleConnectGoogleAdmin()}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer ${
              firebaseAdminEmail
                ? 'bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-[#E9A923] hover:bg-[#F6C65B] text-[#20252B]'
            }`}
            title={firebaseAdminEmail ? `Connected as ${firebaseAdminEmail} — click to switch Google account` : 'Connect verified Google Admin account to sync Firestore leads'}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {authActionLoading
                ? 'Connecting...'
                : firebaseAdminEmail
                  ? `Switch Google Account (${firebaseAdminEmail.split('@')[0]})`
                  : 'Connect Google Auth'}
            </span>
          </button>

          <button
            type="button"
            disabled={cloudSyncing}
            onClick={() => void handleSyncFromFirestore(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${cloudSyncing ? 'animate-spin' : ''}`} />
            <span>{cloudSyncing ? 'Syncing...' : 'Sync Firestore'}</span>
          </button>

          {resendStatus ? (
            resendStatus.configured ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Resend Ready
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('system_quota')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 hover:bg-amber-500/25 text-xs font-semibold transition-colors"
              >
                <Clock className="w-3.5 h-3.5" />
                Resend Pending
              </button>
            )
          ) : null}
        </div>
      </div>

      {/* Cloud Sync Feedback */}
      {(cloudSyncMessage || cloudSyncError) && (
        <div
          className={`p-3 rounded-xl text-xs flex flex-wrap items-center justify-between gap-2 border ${
            cloudSyncError
              ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
          }`}
        >
          <span className="flex-1 min-w-[220px]">{cloudSyncError || cloudSyncMessage}</span>
          <div className="flex items-center gap-2 shrink-0">
            {cloudSyncError && (
              <button
                type="button"
                disabled={authActionLoading}
                onClick={() => void handleConnectGoogleAdmin()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E9A923] hover:bg-[#F6C65B] text-[#20252B] text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>
                  {authActionLoading
                    ? 'Connecting...'
                    : firebaseAdminEmail
                      ? 'Switch Google Account'
                      : 'Connect Google Auth'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setCloudSyncError(null);
                setCloudSyncMessage(null);
              }}
              className="p-1 opacity-70 hover:opacity-100"
              aria-label="Dismiss sync notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Top 4 Executive Summary Cards — Flash Solar Corporate Theme */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 sm:p-5 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 hover:border-[#E9A923]/60 transition-colors">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
            Total Inquiries
          </span>
          <div className="font-outfit font-extrabold text-2xl sm:text-3xl text-[#20252B] dark:text-white mt-1.5 tabular-nums">
            {kpis.total}
          </div>
          <div className="text-xs font-semibold text-[#B47B09] dark:text-[#F6C65B] mt-1 tabular-nums">
            {kpis.newCount} new unread
            <span className="text-neutral-400 dark:text-slate-500 font-normal">
              {' '}· {kpis.convertedCount} converted
            </span>
          </div>
        </div>

        <div className="p-4 sm:p-5 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 hover:border-[#E9A923]/60 transition-colors">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
            Top Form / Service
          </span>
          <div
            className="font-outfit font-bold text-base sm:text-lg text-[#20252B] dark:text-white mt-2 truncate"
            title={overviewHighlights.topServiceName}
          >
            {overviewHighlights.topServiceName}
          </div>
          <div className="text-xs font-semibold text-[#0274B3] dark:text-sky-400 mt-1 tabular-nums">
            {overviewHighlights.topServiceCount} inquiry(s)
          </div>
        </div>

        <div className="p-4 sm:p-5 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 hover:border-[#E9A923]/60 transition-colors">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
            Website Visits
          </span>
          <div className="font-outfit font-extrabold text-2xl sm:text-3xl text-[#20252B] dark:text-white mt-1.5 tabular-nums">
            {localSessions.length}
          </div>
          <div className="text-xs font-semibold text-[#236B48] dark:text-emerald-400 mt-1 tabular-nums">
            {overviewHighlights.visitsToday} today
          </div>
        </div>

        <div className="p-4 sm:p-5 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 hover:border-[#E9A923]/60 transition-colors">
          <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
            Latest Activity
          </span>
          <div className="font-outfit font-bold text-base sm:text-lg text-[#20252B] dark:text-white mt-2 tabular-nums truncate">
            {overviewHighlights.latestActivityTime}
          </div>
          <div className="text-xs font-semibold text-[#0274B3] dark:text-sky-400 mt-1 truncate">
            {overviewHighlights.latestActivityMeta}
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 dark:border-slate-800 pb-3">
        {[
          { key: 'leads' as const, label: 'Form Inquiries', icon: <FileText className="w-4 h-4" />, count: leads.length },
          { key: 'local_activity' as const, label: 'Website Visitors', icon: <Users className="w-4 h-4" />, count: localSessions.length },
          { key: 'analytics' as const, label: 'Lead Analytics', icon: <BarChart3 className="w-4 h-4" /> },
          { key: 'system_quota' as const, label: 'Resend & Quota', icon: <Gauge className="w-4 h-4" /> }
        ].map(tab => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B] border border-[#20252B] dark:border-[#E9A923]'
                  : 'bg-white dark:bg-[#131B2B] text-neutral-600 dark:text-slate-300 border border-neutral-200 dark:border-slate-800 hover:border-[#E9A923]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono tabular-nums ${
                    isActive
                      ? 'bg-[#E9A923] text-[#20252B] dark:bg-[#20252B] dark:text-[#F6C65B]'
                      : 'bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-slate-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: FORM INQUIRIES (PIPELINE STRIP + RECENT + DIRECTORY TABLE) */}
      {/* ================================================================= */}
      {activeTab === 'leads' && (
        <div className="space-y-6">
          {/* Compact Pipeline Breakdown Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="px-4 py-3 rounded-xl bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 flex items-center justify-between">
              <span className="font-semibold text-neutral-500 dark:text-slate-400">New</span>
              <span className="font-outfit font-extrabold text-lg text-amber-600 dark:text-amber-400 tabular-nums">
                {kpis.newCount}
              </span>
            </div>
            <div className="px-4 py-3 rounded-xl bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 flex items-center justify-between">
              <span className="font-semibold text-neutral-500 dark:text-slate-400">Follow-Up</span>
              <span className="font-outfit font-extrabold text-lg text-[#0274B3] dark:text-sky-400 tabular-nums">
                {kpis.followUpCount}
              </span>
            </div>
            <div className="px-4 py-3 rounded-xl bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 flex items-center justify-between">
              <span className="font-semibold text-neutral-500 dark:text-slate-400">
                Converted <span className="text-[10px] text-[#236B48] dark:text-emerald-400">({kpis.conversionPct}%)</span>
              </span>
              <span className="font-outfit font-extrabold text-lg text-[#236B48] dark:text-emerald-400 tabular-nums">
                {kpis.convertedCount}
              </span>
            </div>
            <div className="px-4 py-3 rounded-xl bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 flex items-center justify-between">
              <span className="font-semibold text-neutral-500 dark:text-slate-400">Lost</span>
              <span className="font-outfit font-extrabold text-lg text-neutral-600 dark:text-slate-300 tabular-nums">
                {kpis.lostCount}
              </span>
            </div>
          </div>

          {/* Recent Enquiries Strip */}
          {recentLeads.length > 0 && (
            <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-outfit font-bold text-sm text-[#20252B] dark:text-white">
                    Recent Enquiries
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                    Latest verified Quote &amp; Contact submissions with instant Phone and WhatsApp follow-up.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
                {recentLeads.map(lead => (
                  <div
                    key={lead.id}
                    className="p-3 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200/80 dark:border-slate-700/70 space-y-2 flex flex-col justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                            lead.enquiry_type === 'quote'
                              ? 'bg-[#E9A923]/20 text-[#9A6B0A] dark:text-[#F6C65B]'
                              : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                          }`}
                        >
                          {lead.enquiry_type} · {lead.customer_segment}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${getStatusBadgeClass(lead.status)}`}>
                          {lead.status}
                        </span>
                      </div>
                      <div className="font-bold text-xs text-neutral-900 dark:text-white truncate">
                        {lead.customer_name}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-slate-400 truncate">
                        {lead.city || lead.project_location || 'Location N/A'} · {lead.required_capacity || lead.project_type || 'General'}
                      </div>
                      <div className="text-[10px] text-neutral-400">
                        {formatDateTime(lead.submitted_at)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1 border-t border-neutral-200/70 dark:border-slate-700">
                      <a
                        href={buildTelUrl(lead.phone)}
                        title={`Call ${lead.phone}`}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-700 hover:border-[#E9A923] text-neutral-700 dark:text-slate-200 text-[10px] font-bold transition-colors"
                      >
                        <Phone className="w-3 h-3 text-[#236B48] dark:text-emerald-400" />
                        <span>Call</span>
                      </a>
                      <a
                        href={buildWhatsAppUrl(lead)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`WhatsApp ${lead.phone}`}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold transition-colors"
                      >
                        <MessageCircle className="w-3 h-3" />
                        <span>WhatsApp</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setSelectedLeadId(lead.id)}
                        className="px-2 py-1.5 rounded-lg bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B] text-[10px] font-bold"
                      >
                        Open
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Main Leads Table Card */}
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 shadow-2xs overflow-hidden">
            {/* Toolbar & Filters */}
            <div className="p-4 sm:p-5 border-b border-neutral-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                    Lead Pipeline &amp; Enquiries Directory
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-slate-400">
                    Showing {filteredLeads.length} matching lead{filteredLeads.length === 1 ? '' : 's'} out of {leads.length} total.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-300 dark:border-slate-700 text-neutral-700 dark:text-slate-300 hover:border-[#E9A923] text-xs font-semibold transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Filters</span>
                  </button>
                  <ExportButtons
                    report={leadsExportReport}
                    onToast={onToast}
                    size="sm"
                    disabled={filteredLeads.length === 0}
                  />
                </div>
              </div>

              {/* Filter Row 1 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
                <div className="relative lg:col-span-2">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search ID, name, phone, email, city, company..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                  />
                </div>

                <select
                  value={typeFilter}
                  onChange={e => setTypeFilter(e.target.value as 'all' | LeadEnquiryType)}
                  className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                >
                  <option value="all">All Enquiry Types</option>
                  <option value="quote">Quote Requests</option>
                  <option value="contact">Contact Enquiries</option>
                </select>

                <select
                  value={segmentFilter}
                  onChange={e => setSegmentFilter(e.target.value as 'all' | LeadSegment)}
                  className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                >
                  <option value="all">All Segments</option>
                  <option value="Commercial">Commercial / Industrial</option>
                  <option value="Residential">Residential</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value as 'all' | LeadStatus)}
                  className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  {LEAD_STATUSES.map(st => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <select
                  value={cityFilter}
                  onChange={e => setCityFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                >
                  <option value="all">All Cities</option>
                  {availableCities.map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter Row 2: Source Page + Date Range */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
                <select
                  value={sourceFilter}
                  onChange={e => setSourceFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                >
                  <option value="all">All Source Pages</option>
                  {availableSources.map(s => (
                    <option key={s} value={s}>
                      Source: {s}
                    </option>
                  ))}
                </select>

                <select
                  value={datePreset}
                  onChange={e => setDatePreset(e.target.value as DateRangePreset)}
                  className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="custom">Custom Date Range</option>
                </select>

                {datePreset === 'custom' && (
                  <>
                    <input
                      type="date"
                      value={fromDate}
                      onChange={e => setFromDate(e.target.value)}
                      aria-label="From Date"
                      className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                    />
                    <input
                      type="date"
                      value={toDate}
                      onChange={e => setToDate(e.target.value)}
                      aria-label="To Date"
                      className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                    />
                  </>
                )}

                <div className="flex items-center gap-2 lg:justify-end">
                  <span className="text-neutral-500 dark:text-slate-400 whitespace-nowrap">Rows / page:</span>
                  <select
                    value={pageSize}
                    onChange={e => setPageSize(Number(e.target.value))}
                    className="px-2.5 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Table Body */}
            {filteredLeads.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <FileText className="w-8 h-8 text-neutral-300 dark:text-slate-600 mx-auto" />
                <p className="font-semibold text-sm text-neutral-700 dark:text-slate-300">
                  No leads match your current filter.
                </p>
                <p className="text-xs text-neutral-500 dark:text-slate-400 max-w-md mx-auto">
                  Leads are created exclusively when visitors submit a valid Quote Request or Contact Us form.
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 dark:bg-[#0D1320] text-neutral-500 dark:text-slate-400 uppercase text-[10px] tracking-wider border-b border-neutral-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-3 font-bold">Lead &amp; Timestamp</th>
                        <th className="px-4 py-3 font-bold">Customer &amp; City</th>
                        <th className="px-4 py-3 font-bold">Contact &amp; Quick Reach</th>
                        <th className="px-4 py-3 font-bold">Source &amp; Requirement</th>
                        <th className="px-4 py-3 font-bold">Resend Alert</th>
                        <th className="px-4 py-3 font-bold">Status</th>
                        <th className="px-4 py-3 font-bold text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-slate-800/80">
                      {paginatedLeads.map(lead => (
                        <tr
                          key={lead.id}
                          className="hover:bg-neutral-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                                  lead.enquiry_type === 'quote'
                                    ? 'bg-[#E9A923]/15 text-[#9A6B0A] dark:text-[#F6C65B]'
                                    : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                }`}
                              >
                                {lead.enquiry_type === 'quote' ? 'Quote' : 'Contact'}
                              </span>
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-neutral-100 dark:bg-slate-800 text-neutral-600 dark:text-slate-300">
                                {lead.customer_segment}
                              </span>
                            </div>
                            <div className="text-[11px] text-neutral-500 dark:text-slate-400 mt-1">
                              {formatDateTime(lead.submitted_at)}
                            </div>
                            <div className="text-[10px] font-mono text-neutral-400 truncate max-w-[155px]">
                              {lead.id}
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <div className="font-bold text-neutral-900 dark:text-white">{lead.customer_name}</div>
                            {lead.company_name && (
                              <div className="text-[11px] text-neutral-600 dark:text-slate-300 truncate max-w-[180px]">
                                {lead.company_name}
                              </div>
                            )}
                            <div className="text-[11px] text-neutral-500 dark:text-slate-400 inline-flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span>{lead.city || lead.project_location || 'Not specified'}</span>
                            </div>
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="font-mono text-neutral-800 dark:text-slate-200">{lead.phone}</div>
                            <div className="text-[11px] text-neutral-500 dark:text-slate-400 mb-1.5">{lead.email}</div>
                            <div className="inline-flex items-center gap-1.5">
                              <a
                                href={buildTelUrl(lead.phone)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-slate-800 hover:bg-[#236B48] hover:text-white text-neutral-700 dark:text-slate-200 text-[10px] font-bold transition-colors"
                              >
                                <Phone className="w-3 h-3" />
                                <span>Call</span>
                              </a>
                              <a
                                href={buildWhatsAppUrl(lead)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 hover:bg-[#25D366] hover:text-white text-emerald-800 dark:text-emerald-300 text-[10px] font-bold border border-emerald-200 dark:border-emerald-800 transition-colors"
                              >
                                <MessageCircle className="w-3 h-3" />
                                <span>WhatsApp</span>
                              </a>
                            </div>
                          </td>

                          <td className="px-4 py-3 max-w-[220px]">
                            <div className="text-[10px] font-mono text-neutral-400">
                              Source: {lead.source_page || '/'}
                            </div>
                            <div className="font-semibold text-neutral-800 dark:text-slate-200 truncate">
                              {lead.project_type || 'General Enquiry'}
                            </div>
                            {lead.required_capacity && (
                              <div className="text-[11px] font-bold text-[#E9A923]">{lead.required_capacity}</div>
                            )}
                            {lead.message && (
                              <div className="text-[11px] text-neutral-500 dark:text-slate-400 truncate">
                                {lead.message}
                              </div>
                            )}
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            {renderEmailBadge(lead.email_notification_status)}
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap">
                            <select
                              aria-label={`Status for ${lead.customer_name}`}
                              value={lead.status}
                              onChange={e => handleStatusChange(lead.id, e.target.value as LeadStatus)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border focus:outline-none ${getStatusBadgeClass(lead.status)}`}
                            >
                              {LEAD_STATUSES.map(st => (
                                <option key={st} value={st} className="bg-white dark:bg-[#131B2B] text-neutral-900 dark:text-white">
                                  {st}
                                </option>
                              ))}
                            </select>
                            {lead.notes?.length > 0 && (
                              <div className="text-[10px] text-neutral-400 mt-1">
                                {lead.notes.length} note{lead.notes.length === 1 ? '' : 's'}
                              </div>
                            )}
                          </td>

                          <td className="px-4 py-3 whitespace-nowrap text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedLeadId(lead.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-100 dark:bg-slate-800 hover:bg-[#E9A923] hover:text-[#20252B] text-neutral-700 dark:text-slate-200 font-semibold transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Inspect</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Bar */}
                <div className="px-4 py-3.5 border-t border-neutral-200 dark:border-slate-800 bg-neutral-50/70 dark:bg-[#0D1320] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="text-neutral-600 dark:text-slate-400">
                    Showing{' '}
                    <strong className="text-neutral-900 dark:text-white">
                      {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredLeads.length)}
                    </strong>{' '}
                    of <strong className="text-neutral-900 dark:text-white">{filteredLeads.length}</strong> leads
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {cloudHasMore && (
                      <button
                        type="button"
                        disabled={cloudSyncing}
                        onClick={() => void handleSyncFromFirestore(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E9A923]/15 text-[#9A6B0A] dark:text-[#F6C65B] hover:bg-[#E9A923]/25 font-bold transition-colors"
                      >
                        <Cloud className="w-3.5 h-3.5" />
                        <span>Load Older from Firestore</span>
                      </button>
                    )}

                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#131B2B] text-neutral-700 dark:text-slate-200 disabled:opacity-40 font-semibold"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>Prev</span>
                      </button>
                      <span className="px-3 py-1.5 font-mono font-bold text-neutral-700 dark:text-slate-200">
                        Page {safePage} / {totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#131B2B] text-neutral-700 dark:text-slate-200 disabled:opacity-40 font-semibold"
                      >
                        <span>Next</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: LEAD ANALYTICS (DAILY/WEEKLY/MONTHLY, SEGMENT, CITY, ETC.) */}
      {/* ================================================================= */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 px-5 py-3.5">
            <div>
              <h3 className="font-outfit font-bold text-sm text-[#20252B] dark:text-white">
                Lead Analytics Export Suite
              </h3>
              <p className="text-xs text-neutral-500 dark:text-slate-400">
                Download multi-sheet Excel (.xlsx) or formatted executive PDF (.pdf) covering trends, segments, cities, and sources.
              </p>
            </div>
            <ExportButtons
              onCustomExcel={handleExportAnalyticsExcel}
              onCustomPdf={handleExportAnalyticsPdf}
              onToast={onToast}
              size="sm"
            />
          </div>

          {/* Performance KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
                  Lead Conversion %
                </span>
                <TrendingUp className="w-4 h-4 text-[#236B48] dark:text-emerald-400" />
              </div>
              <div className="font-outfit font-extrabold text-3xl text-[#236B48] dark:text-emerald-400 tabular-nums">
                {kpis.conversionPct}%
              </div>
              <p className="text-xs text-neutral-500 dark:text-slate-400">
                {kpis.convertedCount} converted out of {kpis.total} total leads
              </p>
            </div>

            <div className="p-5 bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
                  Follow-Up Performance
                </span>
                <CheckCircle2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              </div>
              <div className="font-outfit font-extrabold text-3xl text-sky-600 dark:text-sky-400 tabular-nums">
                {kpis.followUpRatePct}%
              </div>
              <p className="text-xs text-neutral-500 dark:text-slate-400">
                {kpis.handledCount} actioned · {kpis.totalNotes} internal notes logged
              </p>
            </div>

            <div className="p-5 bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
                  This Month vs Last Month
                </span>
                <BarChart3 className="w-4 h-4 text-[#E9A923]" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-outfit font-extrabold text-3xl text-[#20252B] dark:text-white tabular-nums">
                  {analyticsData.currentMonth}
                </span>
                <span
                  className={`text-xs font-bold ${
                    analyticsData.momDeltaPct >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {analyticsData.momDeltaPct >= 0 ? `+${analyticsData.momDeltaPct}%` : `${analyticsData.momDeltaPct}%`} MoM
                </span>
              </div>
              <p className="text-xs text-neutral-500 dark:text-slate-400">
                Previous month: {analyticsData.prevMonth} leads
              </p>
            </div>

            <div className="p-5 bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
                  Pending Unhandled Queue
                </span>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <div className="font-outfit font-extrabold text-3xl text-amber-600 dark:text-amber-400 tabular-nums">
                {kpis.newCount}
              </div>
              <p className="text-xs text-neutral-500 dark:text-slate-400">
                New leads awaiting first call/WhatsApp
              </p>
            </div>
          </div>

          {/* Daily / Weekly / Monthly Trend Chart */}
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                  Lead Volume Trend ({trendGranularity === 'daily' ? 'Daily · Last 14 Days' : trendGranularity === 'weekly' ? 'Weekly · Last 8 Weeks' : 'Monthly · Last 6 Months'})
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400">
                  Total enquiries received vs converted leads across time periods.
                </p>
              </div>
              <div className="inline-flex rounded-xl bg-neutral-100 dark:bg-slate-800 p-1 text-xs font-bold">
                {(['daily', 'weekly', 'monthly'] as const).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTrendGranularity(mode)}
                    className={`px-3 py-1.5 rounded-lg capitalize transition-colors ${
                      trendGranularity === mode
                        ? 'bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B]'
                        : 'text-neutral-600 dark:text-slate-300'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-7 sm:grid-cols-14 gap-2 items-end h-48 pt-6 border-b border-neutral-200 dark:border-slate-800 pb-2" style={{ gridTemplateColumns: `repeat(${activeTrendSeries.length}, minmax(0, 1fr))` }}>
              {activeTrendSeries.map((bucket, idx) => {
                const totalHeightPct = Math.max(bucket.count > 0 ? 12 : 3, Math.round((bucket.count / maxTrendCount) * 100));
                const convHeightPct = bucket.converted > 0 ? Math.max(8, Math.round((bucket.converted / maxTrendCount) * 100)) : 0;
                return (
                  <div key={`${bucket.label}-${idx}`} className="flex flex-col items-center gap-1.5 h-full justify-end group">
                    <span className="text-[10px] font-mono font-bold text-neutral-600 dark:text-slate-300">
                      {bucket.count > 0 ? bucket.count : ''}
                    </span>
                    <div className="w-full max-w-[36px] flex items-end justify-center gap-0.5 h-32">
                      <div
                        title={`${bucket.label}: ${bucket.count} total leads`}
                        style={{ height: `${totalHeightPct}%` }}
                        className="flex-1 rounded-t-md bg-[#E9A923] transition-all"
                      />
                      {convHeightPct > 0 && (
                        <div
                          title={`${bucket.label}: ${bucket.converted} converted`}
                          style={{ height: `${convHeightPct}%` }}
                          className="w-2.5 rounded-t-md bg-[#236B48] dark:bg-emerald-400 transition-all"
                        />
                      )}
                    </div>
                    <span className="text-[10px] text-neutral-500 dark:text-slate-400 truncate max-w-full">
                      {bucket.label}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-4 text-[11px] text-neutral-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#E9A923]" />
                Total Leads
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#236B48] dark:bg-emerald-400" />
                Converted Leads
              </span>
            </div>
          </div>

          {/* 2-Column: Residential vs Commercial & Monthly Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Residential vs Commercial */}
            <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 p-5 space-y-4">
              <div>
                <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                  Residential vs Commercial Enquiries
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400">
                  Segment share and conversion breakdown across all submitted enquiries.
                </p>
              </div>

              {(() => {
                const totalSeg = Math.max(1, analyticsData.commercialCount + analyticsData.residentialCount);
                const commPct = Math.round((analyticsData.commercialCount / totalSeg) * 100);
                const resPct = leads.length > 0 ? 100 - commPct : 0;
                return (
                  <div className="space-y-4">
                    <div className="h-4 w-full rounded-full overflow-hidden bg-neutral-100 dark:bg-slate-800 flex">
                      <div
                        style={{ width: `${leads.length > 0 ? commPct : 50}%` }}
                        className="bg-[#E9A923] h-full transition-all"
                        title={`Commercial: ${commPct}%`}
                      />
                      <div
                        style={{ width: `${leads.length > 0 ? resPct : 50}%` }}
                        className="bg-[#236B48] dark:bg-emerald-500 h-full transition-all"
                        title={`Residential: ${resPct}%`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 space-y-1">
                        <div className="font-bold text-amber-900 dark:text-amber-300">Commercial / Industrial</div>
                        <div className="font-outfit font-extrabold text-2xl text-[#20252B] dark:text-white tabular-nums">
                          {analyticsData.commercialCount}
                          <span className="text-xs font-normal text-neutral-500 ml-1.5">({leads.length > 0 ? commPct : 0}%)</span>
                        </div>
                        <div className="text-[11px] text-neutral-600 dark:text-slate-400">
                          Converted: {analyticsData.commercialConverted}
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 space-y-1">
                        <div className="font-bold text-emerald-900 dark:text-emerald-300">Residential / Home Solar</div>
                        <div className="font-outfit font-extrabold text-2xl text-[#20252B] dark:text-white tabular-nums">
                          {analyticsData.residentialCount}
                          <span className="text-xs font-normal text-neutral-500 ml-1.5">({resPct}%)</span>
                        </div>
                        <div className="text-[11px] text-neutral-600 dark:text-slate-400">
                          Converted: {analyticsData.residentialConverted}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Monthly Comparison Chart */}
            <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 p-5 space-y-4">
              <div>
                <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                  6-Month Lead &amp; Conversion Comparison
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400">
                  Month-by-month performance tracking total enquiries vs closed wins.
                </p>
              </div>
              <div className="space-y-2.5 text-xs">
                {analyticsData.monthlyBuckets.map(m => {
                  const totalW = Math.round((m.count / maxMonthlyCount) * 100);
                  const convW = Math.round((m.converted / maxMonthlyCount) * 100);
                  return (
                    <div key={m.key} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-neutral-700 dark:text-slate-200">{m.label}</span>
                        <span className="font-mono text-[11px] text-neutral-500 dark:text-slate-400">
                          {m.count} leads · {m.converted} converted
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-neutral-100 dark:bg-slate-800 overflow-hidden relative">
                        <div
                          style={{ width: `${totalW}%` }}
                          className="h-full bg-[#E9A923] rounded-full"
                        />
                        {convW > 0 && (
                          <div
                            style={{ width: `${convW}%` }}
                            className="h-full bg-[#236B48] dark:bg-emerald-400 rounded-full absolute top-0 left-0"
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 2-Column: City-Wise Distribution & Enquiry Source Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* City-Wise Lead Distribution */}
            <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 p-5 space-y-4">
              <div>
                <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                  City-Wise Lead Distribution
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400">
                  Top cities and industrial hubs generating Flash Solar enquiries.
                </p>
              </div>
              {analyticsData.topCities.length === 0 ? (
                <p className="text-xs text-neutral-500 dark:text-slate-400 py-6 text-center">
                  No city data yet. Submitted leads will populate city-wise distribution automatically.
                </p>
              ) : (
                <div className="space-y-3 text-xs">
                  {analyticsData.topCities.map(item => {
                    const maxC = Math.max(1, analyticsData.topCities[0].count);
                    const pct = Math.round((item.count / Math.max(1, leads.length)) * 100);
                    return (
                      <div key={item.city} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-neutral-800 dark:text-slate-200 inline-flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#E9A923]" />
                            {item.city}
                          </span>
                          <span className="font-mono text-neutral-600 dark:text-slate-300">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-neutral-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            style={{ width: `${Math.round((item.count / maxC) * 100)}%` }}
                            className="h-full bg-[#20252B] dark:bg-[#E9A923] rounded-full"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Enquiry Source Analysis */}
            <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 p-5 space-y-4">
              <div>
                <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                  Enquiry Source Analysis
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400">
                  Which website pages and forms drive Quote Requests vs Contact Enquiries.
                </p>
              </div>
              {analyticsData.sources.length === 0 ? (
                <p className="text-xs text-neutral-500 dark:text-slate-400 py-6 text-center">
                  No enquiry sources recorded yet.
                </p>
              ) : (
                <div className="space-y-3 text-xs">
                  {analyticsData.sources.map(src => {
                    const maxS = Math.max(1, analyticsData.sources[0].total);
                    return (
                      <div key={src.source} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-semibold text-neutral-800 dark:text-slate-200">
                            {src.source}
                          </span>
                          <span className="text-[11px] text-neutral-500 dark:text-slate-400">
                            <strong className="text-neutral-900 dark:text-white">{src.total}</strong> total ({src.quote} quote · {src.contact} contact)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-neutral-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            style={{ width: `${Math.round((src.total / maxS) * 100)}%` }}
                            className="h-full bg-[#236B48] dark:bg-emerald-400 rounded-full"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: RESEND EMAIL, ADMIN AUTH & FREE-TIER QUOTA MONITOR         */}
      {/* ================================================================= */}
      {activeTab === 'system_quota' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Resend Email Notification Card */}
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                  Resend Email Notifications
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                  Server-side transactional alerts sent to <strong>projects@flashsolar.in</strong> strictly after a valid lead is saved.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void fetchResendAndQuotaStatus()}
                disabled={resendLoading}
                className="p-2 rounded-lg border border-neutral-200 dark:border-slate-700 hover:border-[#E9A923] text-neutral-600 dark:text-slate-300"
                title="Refresh Resend status"
              >
                <RefreshCw className={`w-4 h-4 ${resendLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {resendError ? (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-300 space-y-2">
                <div>{resendError}</div>
                <button
                  type="button"
                  onClick={() => void fetchResendAndQuotaStatus()}
                  className="px-3 py-1.5 rounded-lg bg-[#20252B] text-white font-bold text-[11px]"
                >
                  Retry Server Verification
                </button>
              </div>
            ) : resendStatus ? (
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-500 dark:text-slate-400">Email Provider</span>
                    <span className="font-bold text-neutral-900 dark:text-white">Resend REST API (Server-Side Only)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-500 dark:text-slate-400">Notification Recipient</span>
                    <span className="font-mono font-bold text-neutral-900 dark:text-white">{resendStatus.toEmail}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-500 dark:text-slate-400">Sender (RESEND_FROM_EMAIL)</span>
                    <span className="font-mono text-neutral-800 dark:text-slate-200">{resendStatus.fromEmail}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-500 dark:text-slate-400">RESEND_API_KEY Status</span>
                    {resendStatus.configured ? (
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Configured on Server
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-700 dark:text-amber-400">
                        <Clock className="w-3.5 h-3.5" />
                        Pending Server Key
                      </span>
                    )}
                  </div>
                  {resendStatus.verifiedAdmin && (
                    <div className="flex items-center justify-between pt-1 border-t border-neutral-200 dark:border-slate-700">
                      <span className="text-neutral-500 dark:text-slate-400">Server-Verified Admin</span>
                      <span className="font-mono text-emerald-700 dark:text-emerald-400">
                        {resendStatus.verifiedAdmin}
                      </span>
                    </div>
                  )}
                </div>

                {!resendStatus.configured && resendStatus.missingVars.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200 space-y-1">
                    <div className="font-bold">Required Server Environment Variables:</div>
                    <div className="font-mono text-[11px]">{resendStatus.missingVars.join(', ')}</div>
                    <p className="text-[11px] opacity-90">
                      Set these in your hosting environment (never in frontend code). Zoho SMTP has been completely removed.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-neutral-500">Checking server Resend configuration...</p>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleSendTestEmail}
                disabled={testEmailRunning}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E9A923] hover:bg-[#F6C65B] disabled:opacity-60 text-[#20252B] font-bold text-xs transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{testEmailRunning ? 'Sending via Resend...' : 'Send Test Email to projects@flashsolar.in'}</span>
              </button>
            </div>

            {testEmailFeedback && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                  testEmailFeedback.status === 'sent'
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                    : testEmailFeedback.status === 'failed'
                      ? 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
                      : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-300'
                }`}
              >
                <div className="font-bold uppercase tracking-wider text-[10px]">
                  Test Result: {testEmailFeedback.status}
                </div>
                <div>{testEmailFeedback.detail}</div>
              </div>
            )}

            {/* Firebase Google Admin Auth Card */}
            <div className="pt-4 border-t border-neutral-200 dark:border-slate-800 space-y-2.5 text-xs">
              <div className="font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-[#236B48] dark:text-emerald-400" />
                <span>Firebase Cloud Admin Verification</span>
              </div>
              <p className="text-neutral-500 dark:text-slate-400 leading-relaxed">
                Firestore rules enforce strict admin-only access on <code className="px-1 rounded bg-neutral-100 dark:bg-slate-800">/leadRecords</code>. Connect your verified admin Google account to read/update leads directly in Cloud Firestore.
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700">
                <div>
                  <span className="text-[11px] text-neutral-500 dark:text-slate-400 block">Firebase Auth Status</span>
                  <strong className="text-neutral-900 dark:text-white font-mono">
                    {firebaseAdminEmail || 'Not connected in browser'}
                  </strong>
                </div>
                <button
                  type="button"
                  disabled={authActionLoading}
                  onClick={handleConnectGoogleAdmin}
                  className="px-3.5 py-2 rounded-lg bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B] font-bold text-xs hover:opacity-90 disabled:opacity-60"
                >
                  {authActionLoading
                    ? 'Connecting...'
                    : firebaseAdminEmail
                      ? 'Switch Google Admin'
                      : 'Connect Google Admin Auth'}
                </button>
              </div>
            </div>
          </div>

          {/* Free-Tier Quota Monitor Card */}
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 p-6 space-y-5">
            <div>
              <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                Free-Tier Usage &amp; Quota Protection
              </h3>
              <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                Monitors daily Firestore operations and Resend transactional volume. Alerts trigger automatically at 75% usage; paid billing is never silently enabled.
              </p>
            </div>

            {/* Firestore Spark Quotas */}
            <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <strong className="text-neutral-900 dark:text-white">Firebase Firestore (Free Spark Tier)</strong>
                <span className="font-mono text-[10px] text-neutral-500 dark:text-slate-400">
                  Date: {firestoreQuota.date_key}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-neutral-600 dark:text-slate-300">Daily Reads (Paginated On-Demand)</span>
                  <span className="font-mono font-bold text-neutral-900 dark:text-white">
                    {firestoreQuota.reads.toLocaleString()} / {firestoreQuota.daily_read_limit.toLocaleString()} ({firestoreQuota.read_percent}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-neutral-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    style={{ width: `${Math.max(1, firestoreQuota.read_percent)}%` }}
                    className={`h-full rounded-full ${
                      firestoreQuota.read_percent >= 75 ? 'bg-amber-500' : 'bg-[#236B48] dark:bg-emerald-400'
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-neutral-600 dark:text-slate-300">Daily Writes (Valid Leads &amp; Updates Only)</span>
                  <span className="font-mono font-bold text-neutral-900 dark:text-white">
                    {firestoreQuota.writes.toLocaleString()} / {firestoreQuota.daily_write_limit.toLocaleString()} ({firestoreQuota.write_percent}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-neutral-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    style={{ width: `${Math.max(1, firestoreQuota.write_percent)}%` }}
                    className={`h-full rounded-full ${
                      firestoreQuota.write_percent >= 75 ? 'bg-amber-500' : 'bg-[#E9A923]'
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Resend Free Quotas */}
            <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <strong className="text-neutral-900 dark:text-white">Resend Email (Free Tier)</strong>
                <span className="font-mono text-[10px] text-neutral-500 dark:text-slate-400">
                  {resendStatus?.quota?.monthKey || new Date().toISOString().slice(0, 7)}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-neutral-600 dark:text-slate-300">Daily Transactional Emails</span>
                  <span className="font-mono font-bold text-neutral-900 dark:text-white">
                    {resendStatus?.quota?.dailySent ?? 0} / {resendStatus?.quota?.dailyLimit ?? 100} ({resendStatus?.quota?.dailyPercent ?? 0}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-neutral-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    style={{ width: `${Math.max(1, resendStatus?.quota?.dailyPercent ?? 0)}%` }}
                    className={`h-full rounded-full ${
                      (resendStatus?.quota?.dailyPercent ?? 0) >= 75 ? 'bg-amber-500' : 'bg-[#236B48] dark:bg-emerald-400'
                    }`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-neutral-600 dark:text-slate-300">Monthly Transactional Emails</span>
                  <span className="font-mono font-bold text-neutral-900 dark:text-white">
                    {resendStatus?.quota?.monthlySent ?? 0} / {resendStatus?.quota?.monthlyLimit ?? 3000} ({resendStatus?.quota?.monthlyPercent ?? 0}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-neutral-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    style={{ width: `${Math.max(1, resendStatus?.quota?.monthlyPercent ?? 0)}%` }}
                    className={`h-full rounded-full ${
                      (resendStatus?.quota?.monthlyPercent ?? 0) >= 75 ? 'bg-amber-500' : 'bg-[#E9A923]'
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Active Cost-Protection Safeguards */}
            <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/70 text-xs space-y-1.5 text-emerald-950 dark:text-emerald-200">
              <div className="font-bold">Active Free-Tier Safeguards</div>
              <ul className="list-disc pl-4 space-y-1 text-[11px]">
                <li>Zero realtime Firestore listeners on leads or analytics collections.</li>
                <li>Zero Firestore writes on page visits, clicks, or browser refreshes.</li>
                <li>Paginated on-demand Firestore fetches (25 leads/page) with composite indexes.</li>
                <li>10-minute duplicate submission guard + 24-hour duplicate email suppression per lead ID.</li>
                <li>Strict rate limiting (8 submissions / 15 min per IP), honeypot, and spam link filtering.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: WEBSITE VISITORS (RICH FLASH SOLAR VISITOR CARDS)          */}
      {/* ================================================================= */}
      {activeTab === 'local_activity' && (
        <div className="space-y-4">
          {/* Visitors Filter & Retention Toolbar */}
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                  Website Visitors &amp; Session Activity
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                  Showing {filteredVisitorSessions.length} of {localSessions.length} tracked visit{localSessions.length === 1 ? '' : 's'} ({localPageViews.length} page views · 0 Firestore writes used).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={retentionConfig.retention_days}
                  onChange={e => db.setAnalyticsRetentionDays(Number(e.target.value) as 30 | 90 | 180 | 365)}
                  className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100"
                >
                  <option value={30}>Retain 30 Days</option>
                  <option value={90}>Retain 90 Days</option>
                  <option value={180}>Retain 180 Days</option>
                  <option value={365}>Retain 365 Days</option>
                </select>
                <button
                  type="button"
                  onClick={handlePurgeLocalActivity}
                  className="px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-slate-800 hover:bg-[#E9A923] hover:text-[#20252B] font-bold text-neutral-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  Purge Expired
                </button>
                {localSessions.length > 0 &&
                  (confirmClearVisitors ? (
                    <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800">
                      <span className="text-[11px] font-semibold text-red-700 dark:text-red-300">Clear all?</span>
                      <button
                        type="button"
                        onClick={handleClearAllVisitorSessions}
                        className="px-2 py-0.5 rounded bg-red-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearVisitors(false)}
                        className="px-2 py-0.5 rounded bg-neutral-200 dark:bg-slate-700 text-neutral-700 dark:text-slate-200 text-[11px] font-semibold cursor-pointer"
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearVisitors(true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 font-semibold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Clear Log</span>
                    </button>
                  ))}
              </div>
            </div>

            {/* Search & Device Filter Row */}
            <div className="flex flex-col sm:flex-row gap-2.5 text-xs">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={visitorSearchQuery}
                  onChange={e => {
                    setVisitorSearchQuery(e.target.value);
                    setVisitorPage(1);
                  }}
                  placeholder="Search Visitor ID, location, timezone, browser, source, or #section..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {(['all', 'mobile', 'desktop', 'tablet'] as const).map(dev => (
                  <button
                    key={dev}
                    type="button"
                    onClick={() => {
                      setVisitorDeviceFilter(dev);
                      setVisitorPage(1);
                    }}
                    className={`px-3 py-2 rounded-lg font-bold capitalize transition-colors cursor-pointer ${
                      visitorDeviceFilter === dev
                        ? 'bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B]'
                        : 'bg-neutral-100 dark:bg-[#1A2438] text-neutral-600 dark:text-slate-300 hover:bg-neutral-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {dev === 'all' ? 'All Devices' : dev}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Visitor Cards Feed (Screenshot-inspired structure in Flash Solar corporate styling) */}
          {paginatedVisitorSessions.length === 0 ? (
            <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 p-10 text-center space-y-2">
              <Users className="w-8 h-8 text-[#E9A923] mx-auto" />
              <h4 className="font-outfit font-bold text-sm text-[#20252B] dark:text-white">
                {localSessions.length === 0
                  ? 'No website visitor sessions logged yet'
                  : 'No visitor sessions match your search filter'}
              </h4>
              <p className="text-xs text-neutral-500 dark:text-slate-400 max-w-md mx-auto">
                {localSessions.length === 0
                  ? 'Browse any public Flash Solar page to see live visitor telemetry including device, browser, location, timezone, screen size, and sections checked.'
                  : 'Try clearing your search text or switching back to All Devices.'}
              </p>
              {(visitorSearchQuery || visitorDeviceFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setVisitorSearchQuery('');
                    setVisitorDeviceFilter('all');
                    setVisitorPage(1);
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B] text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Visitor Filters</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedVisitorSessions.map(s => {
                const { badgeId, rawCode } = formatVisitorCodes(s.visitor_id);
                const locationLabel = resolveVisitorLocationLabel(s);
                const sourceLabel = formatVisitorSource(s.referrer);
                const deviceOsLabel = formatDeviceOsLabel(s.device_category, s.os);
                const checkedSections = (s.pages_visited && s.pages_visited.length > 0 ? s.pages_visited : ['/']).map(
                  formatCheckedSectionLabel
                );
                const uniqueChecked = Array.from(new Set(checkedSections));
                const DeviceIcon =
                  s.device_category === 'mobile'
                    ? Smartphone
                    : s.device_category === 'tablet'
                      ? Tablet
                      : Monitor;

                return (
                  <div
                    key={s.id}
                    className="bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 hover:border-[#E9A923]/60 p-4 sm:p-5 space-y-3 transition-colors"
                  >
                    {/* Row 1: Visitor ID, Device·OS, Browser Chips + Duration & Delete */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#20252B] text-[#F6C65B] dark:bg-[#E9A923]/15 dark:text-[#F6C65B] border border-[#20252B] dark:border-[#E9A923]/35 text-[11px] font-bold font-mono">
                          <UserCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>Visitor ID: {badgeId}</span>
                        </span>

                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-[#236B48] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 text-[11px] font-bold">
                          <DeviceIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{deviceOsLabel}</span>
                        </span>

                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/50 text-[#0274B3] dark:text-sky-300 border border-sky-200 dark:border-sky-800/70 text-[11px] font-bold">
                          <Globe className="w-3.5 h-3.5 shrink-0" />
                          <span>{s.browser || 'Web Browser'}</span>
                        </span>

                        {s.is_returning && (
                          <span className="text-[11px] font-semibold text-[#B47B09] dark:text-[#F6C65B]">
                            · Returning Visitor
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {s.duration_seconds > 0 && (
                          <span className="text-[11px] font-mono text-neutral-500 dark:text-slate-400 tabular-nums">
                            {formatDuration(s.duration_seconds)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteVisitorSession(s.id)}
                          title="Delete visitor session"
                          aria-label={`Delete visitor ${badgeId}`}
                          className="w-8 h-8 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/40 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white dark:hover:bg-red-600 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Row 2: Telemetry Details (ID, Timestamp, Location, Timezone, Source, Screen, Lang) */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-neutral-600 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 text-[#E9A923] shrink-0" />
                        <span>ID:</span>
                        <strong className="font-mono text-[#20252B] dark:text-white">{rawCode}</strong>
                      </span>

                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        <span>{formatDateTime(s.last_visit_at || s.first_visit_at)}</span>
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#236B48] dark:text-emerald-400 shrink-0" />
                        <span>Location:</span>
                        <strong className="text-[#20252B] dark:text-white">{locationLabel}</strong>
                      </span>

                      {s.timezone && (
                        <span className="inline-flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                          <span>Timezone:</span>
                          <strong className="text-[#20252B] dark:text-white font-mono text-[11px]">{s.timezone}</strong>
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1.5">
                        <Link2 className="w-3.5 h-3.5 text-[#0274B3] dark:text-sky-400 shrink-0" />
                        <span>Source:</span>
                        <strong className="text-[#0274B3] dark:text-sky-400">{sourceLabel}</strong>
                      </span>

                      {s.screen_resolution && (
                        <span className="inline-flex items-center gap-1.5">
                          <Monitor className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                          <span>Screen:</span>
                          <strong className="font-mono text-[#20252B] dark:text-slate-200 tabular-nums">
                            {s.screen_resolution}
                          </strong>
                        </span>
                      )}

                      {s.language && (
                        <span className="inline-flex items-center gap-1.5">
                          <Languages className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                          <span>Lang:</span>
                          <strong className="font-mono text-[#20252B] dark:text-slate-200">{s.language}</strong>
                        </span>
                      )}
                    </div>

                    {/* Row 3: Checked Sections / Pages Viewed */}
                    <div className="pt-2 border-t border-neutral-100 dark:border-slate-800/80 flex flex-wrap items-center gap-2">
                      {uniqueChecked.map(sec => (
                        <span
                          key={`${s.id}-${sec}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700/80 text-[11px] font-semibold text-[#20252B] dark:text-slate-200"
                        >
                          <Eye className="w-3 h-3 text-[#236B48] dark:text-[#E9A923] shrink-0" />
                          <span>Checked {sec}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Footer for Visitor Cards */}
          {totalVisitorPages > 1 && (
            <div className="flex items-center justify-between bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 px-4 py-3 text-xs">
              <span className="text-neutral-500 dark:text-slate-400 tabular-nums">
                Page <strong className="text-[#20252B] dark:text-white">{safeVisitorPage}</strong> of{' '}
                <strong className="text-[#20252B] dark:text-white">{totalVisitorPages}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeVisitorPage <= 1}
                  onClick={() => setVisitorPage(p => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-slate-700 disabled:opacity-40 text-neutral-700 dark:text-slate-200 font-semibold cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={safeVisitorPage >= totalVisitorPages}
                  onClick={() => setVisitorPage(p => Math.min(totalVisitorPages, p + 1))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-slate-700 disabled:opacity-40 text-neutral-700 dark:text-slate-200 font-semibold cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* CUSTOMER DETAILS & LEAD MANAGEMENT MODAL                          */}
      {/* ================================================================= */}
      {selectedLead && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setSelectedLeadId(null)}
        >
          <div
            className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 max-w-2xl w-full shadow-2xl overflow-hidden my-8"
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 bg-[#20252B] dark:bg-[#0B0F17] text-white flex items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#E9A923] text-[#20252B] text-[10px] font-bold uppercase tracking-wider">
                    {selectedLead.enquiry_type === 'quote' ? 'Quote Request' : 'Contact Enquiry'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-white text-[10px] font-bold">
                    {selectedLead.customer_segment}
                  </span>
                  <span className="text-[11px] font-mono text-neutral-400">{selectedLead.id}</span>
                </div>
                <h3 className="font-outfit font-bold text-lg text-white mt-1">
                  {selectedLead.customer_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLeadId(null)}
                aria-label="Close lead details"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-neutral-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-xs">
              {/* Direct Phone / WhatsApp / Email Action Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <a
                  href={buildTelUrl(selectedLead.phone)}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#20252B] hover:bg-black text-white font-bold transition-colors"
                >
                  <Phone className="w-4 h-4 text-[#E9A923]" />
                  <span>Call {selectedLead.phone}</span>
                </a>
                <a
                  href={buildWhatsAppUrl(selectedLead)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#236B48] hover:bg-[#1b5438] text-white font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Customer</span>
                </a>
                <a
                  href={`mailto:${selectedLead.email}?subject=${encodeURIComponent(`Flash Solar Enquiry (${selectedLead.id})`)}`}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-neutral-100 dark:bg-slate-800 hover:bg-[#E9A923] hover:text-[#20252B] text-neutral-800 dark:text-slate-100 font-bold transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>Send Email</span>
                </a>
              </div>

              {/* Customer & Project Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700">
                <div className="flex items-start gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#E9A923] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-[10px] uppercase text-neutral-400">Email</div>
                    <div className="font-semibold text-neutral-900 dark:text-white break-all">{selectedLead.email}</div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#E9A923] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-[10px] uppercase text-neutral-400">Phone / WhatsApp</div>
                    <div className="font-mono font-semibold text-neutral-900 dark:text-white">{selectedLead.phone}</div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#E9A923] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-[10px] uppercase text-neutral-400">City / Location</div>
                    <div className="font-semibold text-neutral-900 dark:text-white">
                      {selectedLead.city || selectedLead.project_location || 'Not provided'}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Building2 className="w-3.5 h-3.5 text-[#E9A923] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-[10px] uppercase text-neutral-400">Company &amp; Source Page</div>
                    <div className="font-semibold text-neutral-900 dark:text-white">
                      {selectedLead.company_name || 'Individual'} · <span className="font-mono text-[#E9A923]">{selectedLead.source_page || '/'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Project Scope & Message */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-neutral-900 dark:text-white">
                    {selectedLead.project_type || 'General Enquiry'}
                    {selectedLead.required_capacity ? ` · ${selectedLead.required_capacity}` : ''}
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    Submitted: {formatDateTime(selectedLead.submitted_at)}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#0D1320] border border-neutral-200 dark:border-slate-800 text-neutral-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {selectedLead.message || 'No additional message provided.'}
                </div>
              </div>

              {/* Resend Email Alert Status */}
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="font-semibold text-neutral-800 dark:text-slate-200">
                    Resend Notification (projects@flashsolar.in)
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-slate-400">
                    {selectedLead.email_notification_detail || 'Status recorded on submission.'}
                  </div>
                </div>
                {renderEmailBadge(selectedLead.email_notification_status)}
              </div>

              {/* Lead Status Selector */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <label className="font-bold text-neutral-900 dark:text-white">Lead Pipeline Status</label>
                <select
                  value={selectedLead.status}
                  onChange={e => handleStatusChange(selectedLead.id, e.target.value as LeadStatus)}
                  className={`px-3 py-2 rounded-xl font-bold border focus:outline-none ${getStatusBadgeClass(selectedLead.status)}`}
                >
                  {LEAD_STATUSES.map(st => (
                    <option key={st} value={st} className="bg-white dark:bg-[#131B2B] text-neutral-900 dark:text-white">
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {/* Internal Manager Notes */}
              <div className="space-y-3 pt-2 border-t border-neutral-200 dark:border-slate-800">
                <div className="flex items-center gap-2 font-bold text-neutral-900 dark:text-white">
                  <MessageSquare className="w-4 h-4 text-[#E9A923]" />
                  <span>Internal Follow-Up Notes ({selectedLead.notes?.length || 0})</span>
                </div>

                <form onSubmit={handleAddNote} className="flex gap-2">
                  <input
                    type="text"
                    value={newNoteText}
                    onChange={e => setNewNoteText(e.target.value)}
                    maxLength={1000}
                    placeholder="Add call summary, site survey date, or proposal follow-up note..."
                    className="flex-1 px-3 py-2 rounded-xl border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!newNoteText.trim()}
                    className="px-4 py-2 rounded-xl bg-[#E9A923] hover:bg-[#F6C65B] disabled:opacity-50 text-[#20252B] font-bold"
                  >
                    Save Note
                  </button>
                </form>

                {selectedLead.notes && selectedLead.notes.length > 0 && (
                  <div className="space-y-2">
                    {selectedLead.notes.map(note => (
                      <div
                        key={note.id}
                        className="p-3 rounded-xl bg-neutral-50 dark:bg-[#0D1320] border border-neutral-200 dark:border-slate-800 space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <strong className="text-neutral-900 dark:text-white">{note.author}</strong>
                          <span className="text-neutral-400">{formatDateTime(note.created_at)}</span>
                        </div>
                        <p className="text-neutral-700 dark:text-slate-300 leading-relaxed">{note.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Status Change Audit History */}
              {selectedLead.status_history && selectedLead.status_history.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-slate-800">
                  <div className="flex items-center gap-2 font-bold text-neutral-900 dark:text-white">
                    <History className="w-4 h-4 text-[#E9A923]" />
                    <span>Status Audit Trail</span>
                  </div>
                  <div className="space-y-1.5">
                    {selectedLead.status_history.map(h => (
                      <div key={h.id} className="flex items-center justify-between text-[11px] text-neutral-600 dark:text-slate-400">
                        <span>
                          <strong>{h.changed_by}</strong> moved status from <strong>{h.old_status}</strong> &rarr; <strong>{h.new_status}</strong>
                        </span>
                        <span className="text-neutral-400">{formatDateTime(h.changed_at)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Danger Zone: Delete Lead */}
              <div className="pt-3 border-t border-neutral-200 dark:border-slate-800 flex items-center justify-between">
                {confirmDeleteLeadId === selectedLead.id ? (
                  <div className="flex items-center gap-2">
                    <span className="text-red-600 dark:text-red-400 font-semibold">
                      Permanently delete this lead?
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteLead(selectedLead.id)}
                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteLeadId(null)}
                      className="px-3 py-1.5 rounded-lg bg-neutral-200 dark:bg-slate-700 text-neutral-800 dark:text-slate-200 font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteLeadId(selectedLead.id)}
                    className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400 hover:underline font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Lead Record</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedLeadId(null)}
                  className="px-4 py-2 rounded-xl bg-[#20252B] dark:bg-slate-800 text-white font-bold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
