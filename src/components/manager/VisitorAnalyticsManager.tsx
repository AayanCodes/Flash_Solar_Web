import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Eye,
  FileText,
  Mail,
  Download,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MessageSquare,
  Send,
  Trash2,
  X,
  Globe,
  Monitor,
  Smartphone,
  Tablet,
  RefreshCw,
  ShieldCheck,
  Activity,
  Phone,
  MapPin,
  Building2,
  History
} from 'lucide-react';
import { db } from '../../services/db';
import { downloadSafeCsv } from '../../services/analytics';
import {
  AnalyticsEventRecord,
  DeviceCategory,
  EmailNotificationStatus,
  LeadEnquiryType,
  LeadRecord,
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

type AnalyticsTab = 'leads' | 'visitors' | 'page_activity' | 'email_retention';
type DateRangeFilter = 'all' | 'today' | '7d' | '30d';

interface SmtpStatusResponse {
  ok: boolean;
  configured: boolean;
  missingVars: string[];
  toEmail: string;
  fromEmailConfigured: boolean;
  hostConfigured: boolean;
  portConfigured: boolean;
}

const LEAD_STATUSES: LeadStatus[] = ['New', 'Contacted', 'In Discussion', 'Converted', 'Closed'];

function isWithinDateRange(isoDate: string | undefined, range: DateRangeFilter): boolean {
  if (range === 'all') return true;
  if (!isoDate) return false;
  const ts = Date.parse(isoDate);
  if (!Number.isFinite(ts)) return false;

  const now = new Date();
  if (range === 'today') {
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return ts >= startOfToday;
  }
  const days = range === '7d' ? 7 : 30;
  return ts >= Date.now() - days * 24 * 60 * 60 * 1000;
}

function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds || 0));
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}m ${rem}s`;
}

function getStatusBadgeClass(status: LeadStatus): string {
  switch (status) {
    case 'New':
      return 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800';
    case 'Contacted':
      return 'bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800';
    case 'In Discussion':
      return 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800';
    case 'Converted':
      return 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
    case 'Closed':
      return 'bg-neutral-100 text-neutral-700 dark:bg-slate-800 dark:text-slate-300 border-neutral-200 dark:border-slate-700';
  }
}

function getEmailBadge(status: EmailNotificationStatus) {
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
      Pending SMTP
    </span>
  );
}

export const VisitorAnalyticsManager: React.FC<VisitorAnalyticsManagerProps> = ({
  managerName,
  managerEmail,
  initialLeadId,
  onToast
}) => {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('leads');
  const [refreshTick, setRefreshTick] = useState(0);

  // Filters: Leads
  const [leadSearch, setLeadSearch] = useState('');
  const [leadTypeFilter, setLeadTypeFilter] = useState<'all' | LeadEnquiryType>('all');
  const [leadStatusFilter, setLeadStatusFilter] = useState<'all' | LeadStatus>('all');
  const [leadDateFilter, setLeadDateFilter] = useState<DateRangeFilter>('all');
  const [leadEmailFilter, setLeadEmailFilter] = useState<'all' | EmailNotificationStatus>('all');

  // Filters: Visitors
  const [visitorSearch, setVisitorSearch] = useState('');
  const [visitorDeviceFilter, setVisitorDeviceFilter] = useState<'all' | DeviceCategory>('all');
  const [visitorTypeFilter, setVisitorTypeFilter] = useState<'all' | 'new' | 'returning'>('all');
  const [visitorDateFilter, setVisitorDateFilter] = useState<DateRangeFilter>('all');

  // Filters: Page Activity
  const [pageSearch, setPageSearch] = useState('');
  const [pageDateFilter, setPageDateFilter] = useState<DateRangeFilter>('all');

  // Lead detail drawer / modal
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(initialLeadId || null);
  const [newNoteText, setNewNoteText] = useState('');
  const [confirmDeleteLeadId, setConfirmDeleteLeadId] = useState<string | null>(null);

  // Server SMTP status & test email
  const [smtpStatus, setSmtpStatus] = useState<SmtpStatusResponse | null>(null);
  const [smtpLoading, setSmtpLoading] = useState(false);
  const [smtpError, setSmtpError] = useState<string | null>(null);
  const [testEmailRunning, setTestEmailRunning] = useState(false);
  const [testEmailFeedback, setTestEmailFeedback] = useState<{
    status: EmailNotificationStatus;
    detail: string;
    recipient?: string;
  } | null>(null);

  useEffect(() => {
    return db.subscribe(() => setRefreshTick(t => t + 1));
  }, []);

  useEffect(() => {
    if (initialLeadId) {
      setActiveTab('leads');
      setSelectedLeadId(initialLeadId);
    }
  }, [initialLeadId]);

  const fetchSmtpStatus = async () => {
    setSmtpLoading(true);
    setSmtpError(null);
    try {
      const res = await fetch('/api/email/status');
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data: SmtpStatusResponse = await res.json();
      setSmtpStatus(data);
    } catch {
      setSmtpError('Server email status endpoint (/api/email/status) is not reachable in this runtime.');
    } finally {
      setSmtpLoading(false);
    }
  };

  useEffect(() => {
    void fetchSmtpStatus();
  }, []);

  // Live data from DB (strictly manager-scoped real data)
  const sessions: VisitorSession[] = useMemo(() => db.getVisitorSessions(), [refreshTick]);
  const pageViews: PageViewRecord[] = useMemo(() => db.getPageViews(), [refreshTick]);
  const events: AnalyticsEventRecord[] = useMemo(() => db.getAnalyticsEvents(), [refreshTick]);
  const leads: LeadRecord[] = useMemo(() => db.getLeadRecords(), [refreshTick]);
  const retentionConfig = useMemo(() => db.getAnalyticsRetentionConfig(), [refreshTick]);

  const selectedLead = useMemo(
    () => (selectedLeadId ? leads.find(l => l.id === selectedLeadId) || null : null),
    [leads, selectedLeadId]
  );

  // KPI computations
  const kpis = useMemo(() => {
    const uniqueVisitors = new Set(sessions.map(s => s.visitor_id)).size;
    const returningSessions = sessions.filter(s => s.is_returning).length;
    const quoteLeads = leads.filter(l => l.enquiry_type === 'quote').length;
    const contactLeads = leads.filter(l => l.enquiry_type === 'contact').length;
    const newLeads = leads.filter(l => l.status === 'New').length;
    const avgEngagement =
      pageViews.length > 0
        ? Math.round(pageViews.reduce((acc, p) => acc + (p.engagement_seconds || 0), 0) / pageViews.length)
        : 0;
    return {
      uniqueVisitors,
      totalSessions: sessions.length,
      returningSessions,
      totalPageViews: pageViews.length,
      avgEngagement,
      quoteLeads,
      contactLeads,
      newLeads
    };
  }, [sessions, pageViews, leads]);

  // Filtered datasets
  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    return leads.filter(lead => {
      if (leadTypeFilter !== 'all' && lead.enquiry_type !== leadTypeFilter) return false;
      if (leadStatusFilter !== 'all' && lead.status !== leadStatusFilter) return false;
      if (leadEmailFilter !== 'all' && lead.email_notification_status !== leadEmailFilter) return false;
      if (!isWithinDateRange(lead.submitted_at, leadDateFilter)) return false;
      if (!q) return true;
      return (
        lead.id.toLowerCase().includes(q) ||
        lead.customer_name.toLowerCase().includes(q) ||
        lead.email.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.company_name.toLowerCase().includes(q) ||
        lead.project_location.toLowerCase().includes(q) ||
        lead.project_type.toLowerCase().includes(q) ||
        lead.message.toLowerCase().includes(q)
      );
    });
  }, [leads, leadSearch, leadTypeFilter, leadStatusFilter, leadEmailFilter, leadDateFilter]);

  const filteredSessions = useMemo(() => {
    const q = visitorSearch.trim().toLowerCase();
    return sessions.filter(s => {
      if (visitorDeviceFilter !== 'all' && s.device_category !== visitorDeviceFilter) return false;
      if (visitorTypeFilter === 'new' && s.is_returning) return false;
      if (visitorTypeFilter === 'returning' && !s.is_returning) return false;
      if (!isWithinDateRange(s.last_visit_at || s.first_visit_at, visitorDateFilter)) return false;
      if (!q) return true;
      return (
        s.visitor_id.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.approx_location.toLowerCase().includes(q) ||
        s.browser.toLowerCase().includes(q) ||
        s.os.toLowerCase().includes(q) ||
        s.referrer.toLowerCase().includes(q) ||
        s.pages_visited.join(' ').toLowerCase().includes(q)
      );
    });
  }, [sessions, visitorSearch, visitorDeviceFilter, visitorTypeFilter, visitorDateFilter]);

  const filteredPageViews = useMemo(() => {
    const q = pageSearch.trim().toLowerCase();
    return pageViews.filter(v => {
      if (!isWithinDateRange(v.entered_at, pageDateFilter)) return false;
      if (!q) return true;
      return (
        v.page_url.toLowerCase().includes(q) ||
        v.page_title.toLowerCase().includes(q) ||
        v.visitor_id.toLowerCase().includes(q) ||
        v.referrer.toLowerCase().includes(q)
      );
    });
  }, [pageViews, pageSearch, pageDateFilter]);

  const topPagesSummary = useMemo(() => {
    const map = new Map<string, { url: string; title: string; views: number; totalSeconds: number }>();
    filteredPageViews.forEach(pv => {
      const prev = map.get(pv.page_url) || { url: pv.page_url, title: pv.page_title, views: 0, totalSeconds: 0 };
      prev.views += 1;
      prev.totalSeconds += pv.engagement_seconds || 0;
      map.set(pv.page_url, prev);
    });
    return Array.from(map.values()).sort((a, b) => b.views - a.views);
  }, [filteredPageViews]);

  // Handlers
  const handleStatusChange = (leadId: string, nextStatus: LeadStatus) => {
    const updated = db.updateLeadStatus(leadId, nextStatus, managerName, managerEmail);
    if (updated && onToast) {
      onToast(`Lead ${leadId} updated to "${nextStatus}".`);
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

  const handleExportLeadsCsv = () => {
    downloadSafeCsv(
      'flash_solar_leads',
      [
        'Lead ID',
        'Enquiry Type',
        'Status',
        'Customer Name',
        'Email',
        'Phone',
        'Company',
        'Project Location',
        'Project Type',
        'Required Capacity',
        'Message',
        'Email Notification Status',
        'Email Notification Detail',
        'Submitted At',
        'Updated At',
        'Notes Count',
        'Anonymous Visitor ID'
      ],
      filteredLeads.map(l => [
        l.id,
        l.enquiry_type === 'quote' ? 'Quote Request' : 'Contact Enquiry',
        l.status,
        l.customer_name,
        l.email,
        l.phone,
        l.company_name,
        l.project_location,
        l.project_type,
        l.required_capacity,
        l.message,
        l.email_notification_status,
        l.email_notification_detail,
        l.submitted_at,
        l.updated_at,
        l.notes?.length || 0,
        l.visitor_id || ''
      ])
    );
    if (onToast) onToast(`Exported ${filteredLeads.length} lead records to CSV (Excel-compatible).`);
  };

  const handleExportVisitorsCsv = () => {
    downloadSafeCsv(
      'flash_solar_visitor_history',
      [
        'Session ID',
        'Anonymous Visitor ID',
        'Visitor Type',
        'First Visit At',
        'Last Visit At',
        'Approximate Location',
        'City',
        'Country',
        'Device',
        'Browser',
        'OS',
        'Referrer',
        'Page Count',
        'Pages Visited',
        'Duration (Seconds)'
      ],
      filteredSessions.map(s => [
        s.id,
        s.visitor_id,
        s.is_returning ? 'Returning' : 'New',
        s.first_visit_at,
        s.last_visit_at,
        s.approx_location,
        s.city,
        s.country,
        s.device_category,
        s.browser,
        s.os,
        s.referrer,
        s.page_count,
        (s.pages_visited || []).join(' | '),
        s.duration_seconds
      ])
    );
    if (onToast) onToast(`Exported ${filteredSessions.length} anonymous visitor sessions to CSV.`);
  };

  const handleExportPageViewsCsv = () => {
    downloadSafeCsv(
      'flash_solar_page_activity',
      [
        'View ID',
        'Session ID',
        'Anonymous Visitor ID',
        'Page URL',
        'Page Title',
        'Entered At',
        'Engagement (Seconds)',
        'Referrer'
      ],
      filteredPageViews.map(v => [
        v.id,
        v.session_id,
        v.visitor_id,
        v.page_url,
        v.page_title,
        v.entered_at,
        v.engagement_seconds,
        v.referrer
      ])
    );
    if (onToast) onToast(`Exported ${filteredPageViews.length} page activity records to CSV.`);
  };

  const handleSendTestEmail = async () => {
    setTestEmailRunning(true);
    setTestEmailFeedback(null);
    try {
      const res = await fetch('/api/email/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-manager-email': managerEmail
        },
        body: JSON.stringify({ managerEmail })
      });
      const data = await res.json().catch(() => null);
      if (data && data.status) {
        setTestEmailFeedback({
          status: data.status,
          detail: data.detail || data.error || 'No response detail returned.',
          recipient: data.recipient
        });
      } else {
        setTestEmailFeedback({
          status: 'failed',
          detail: (data && data.error) || `Server responded with HTTP ${res.status}.`
        });
      }
      await fetchSmtpStatus();
    } catch {
      setTestEmailFeedback({
        status: 'pending_smtp_config',
        detail: 'Server email test route (/api/email/test) is unreachable in the current runtime.'
      });
    } finally {
      setTestEmailRunning(false);
    }
  };

  const handlePurgeAnalytics = () => {
    const res = db.purgeExpiredAnalytics(managerName);
    if (onToast) {
      onToast(
        `Retention purge completed: removed ${res.sessionsRemoved} sessions, ${res.viewsRemoved} page views, and ${res.eventsRemoved} events.`
      );
    }
  };

  const renderDeviceIcon = (device: DeviceCategory) => {
    if (device === 'mobile') return <Smartphone className="w-3.5 h-3.5" />;
    if (device === 'tablet') return <Tablet className="w-3.5 h-3.5" />;
    return <Monitor className="w-3.5 h-3.5" />;
  };

  return (
    <div className="space-y-6">
      {/* Privacy & Architecture Banner */}
      <div className="p-4 rounded-2xl bg-[#20252B] dark:bg-[#131B2B] text-white border border-[#E9A923]/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E9A923]/15 text-[#E9A923] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <h2 className="font-outfit font-bold text-sm sm:text-base text-white">
              Privacy-Conscious Visitor Analytics &amp; Lead Desk
            </h2>
            <p className="text-xs text-neutral-300 leading-relaxed">
              Anonymous website visitors are tracked strictly by session ID and approximate proxy location (never GPS or guessed identities). Personal details are stored only when visitors voluntarily submit Quote or Contact forms.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {smtpStatus ? (
            smtpStatus.configured ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                SMTP Configured ({smtpStatus.toEmail})
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('email_retention')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 hover:bg-amber-500/25 text-xs font-semibold transition-colors"
              >
                <Clock className="w-3.5 h-3.5" />
                SMTP Pending ({smtpStatus.toEmail})
              </button>
            )
          ) : null}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
            Anonymous Visitors
          </span>
          <div className="font-outfit font-extrabold text-2xl text-[#20252B] dark:text-white mt-1 tabular-nums">
            {kpis.uniqueVisitors}
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-slate-400">
            {kpis.totalSessions} sessions · {kpis.returningSessions} returning
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
            Page Views
          </span>
          <div className="font-outfit font-extrabold text-2xl text-[#20252B] dark:text-white mt-1 tabular-nums">
            {kpis.totalPageViews}
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-slate-400">
            Avg engagement: {formatDuration(kpis.avgEngagement)}
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
            Quote Requests
          </span>
          <div className="font-outfit font-extrabold text-2xl text-[#E9A923] mt-1 tabular-nums">
            {kpis.quoteLeads}
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-slate-400">
            Feasibility &amp; EPC quotes
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-2xs">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
            Contact Enquiries
          </span>
          <div className="font-outfit font-extrabold text-2xl text-[#236B48] dark:text-emerald-400 mt-1 tabular-nums">
            {kpis.contactLeads}
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-slate-400">
            Direct desk messages
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-2xs col-span-2 lg:col-span-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
            New Unhandled Leads
          </span>
          <div className="font-outfit font-extrabold text-2xl text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            {kpis.newLeads}
          </div>
          <span className="text-[11px] text-neutral-500 dark:text-slate-400">
            Awaiting manager review
          </span>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 dark:border-slate-800 pb-3">
        {[
          { key: 'leads' as const, label: 'Leads & Enquiries', icon: <FileText className="w-4 h-4" />, count: leads.length },
          { key: 'visitors' as const, label: 'Visitor History', icon: <Users className="w-4 h-4" />, count: sessions.length },
          { key: 'page_activity' as const, label: 'Page Activity & Events', icon: <Activity className="w-4 h-4" />, count: pageViews.length },
          { key: 'email_retention' as const, label: 'Email Delivery & Retention', icon: <Mail className="w-4 h-4" /> }
        ].map(tab => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                isActive
                  ? 'bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B] shadow-xs'
                  : 'bg-white dark:bg-[#131B2B] text-neutral-600 dark:text-slate-300 border border-neutral-200 dark:border-slate-800 hover:border-[#E9A923]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    isActive
                      ? 'bg-white/20 dark:bg-[#20252B]/20'
                      : 'bg-neutral-100 dark:bg-slate-800 text-neutral-600 dark:text-slate-300'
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
      {/* TAB 1: LEADS & ENQUIRIES (QUOTE REQUESTS + CONTACT ENQUIRIES)     */}
      {/* ================================================================= */}
      {activeTab === 'leads' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 shadow-2xs overflow-hidden">
          {/* Toolbar & Filters */}
          <div className="p-4 sm:p-5 border-b border-neutral-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                  Quote Requests &amp; Contact Enquiries
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400">
                  Showing {filteredLeads.length} of {leads.length} verified lead submissions.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportLeadsCsv}
                disabled={filteredLeads.length === 0}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#236B48] hover:bg-[#1b5438] disabled:opacity-50 text-white text-xs font-bold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV / Excel</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
              <div className="relative lg:col-span-2">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={leadSearch}
                  onChange={e => setLeadSearch(e.target.value)}
                  placeholder="Search name, email, phone, company, city..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                />
              </div>

              <select
                value={leadTypeFilter}
                onChange={e => setLeadTypeFilter(e.target.value as 'all' | LeadEnquiryType)}
                className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
              >
                <option value="all">All Enquiry Types</option>
                <option value="quote">Quote Requests</option>
                <option value="contact">Contact Enquiries</option>
              </select>

              <select
                value={leadStatusFilter}
                onChange={e => setLeadStatusFilter(e.target.value as 'all' | LeadStatus)}
                className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
              >
                <option value="all">All Lead Statuses</option>
                {LEAD_STATUSES.map(st => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={leadDateFilter}
                  onChange={e => setLeadDateFilter(e.target.value as DateRangeFilter)}
                  className="px-2.5 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                </select>
                <select
                  value={leadEmailFilter}
                  onChange={e => setLeadEmailFilter(e.target.value as 'all' | EmailNotificationStatus)}
                  className="px-2.5 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                >
                  <option value="all">Email: All</option>
                  <option value="sent">Sent</option>
                  <option value="pending_smtp_config">Pending SMTP</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
            </div>
          </div>

          {/* Leads Table */}
          {filteredLeads.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <FileText className="w-8 h-8 text-neutral-300 dark:text-slate-600 mx-auto" />
              <p className="font-semibold text-sm text-neutral-700 dark:text-slate-300">
                No lead records match your current filter.
              </p>
              <p className="text-xs text-neutral-500 dark:text-slate-400 max-w-md mx-auto">
                Real Quote Requests and Contact Enquiries submitted on the public website will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 dark:bg-[#0D1320] text-neutral-500 dark:text-slate-400 uppercase text-[10px] tracking-wider border-b border-neutral-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-bold">Type &amp; Date</th>
                    <th className="px-4 py-3 font-bold">Customer &amp; Company</th>
                    <th className="px-4 py-3 font-bold">Contact Details</th>
                    <th className="px-4 py-3 font-bold">Project Scope</th>
                    <th className="px-4 py-3 font-bold">Email Alert</th>
                    <th className="px-4 py-3 font-bold">Lead Status</th>
                    <th className="px-4 py-3 font-bold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-slate-800/80">
                  {filteredLeads.map(lead => (
                    <tr
                      key={lead.id}
                      className="hover:bg-neutral-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                            lead.enquiry_type === 'quote'
                              ? 'bg-[#E9A923]/15 text-[#9A6B0A] dark:text-[#F6C65B]'
                              : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                          }`}
                        >
                          {lead.enquiry_type === 'quote' ? 'Quote Request' : 'Contact Enquiry'}
                        </span>
                        <div className="text-[11px] text-neutral-500 dark:text-slate-400 mt-1">
                          {formatDateTime(lead.submitted_at)}
                        </div>
                        <div className="text-[10px] font-mono text-neutral-400 truncate max-w-[140px]">
                          {lead.id}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-bold text-neutral-900 dark:text-white">{lead.customer_name}</div>
                        {lead.company_name && (
                          <div className="text-[11px] text-neutral-600 dark:text-slate-300">
                            {lead.company_name}
                          </div>
                        )}
                        {lead.project_location && (
                          <div className="text-[11px] text-neutral-500 dark:text-slate-400">
                            {lead.project_location}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-mono text-neutral-800 dark:text-slate-200">{lead.phone}</div>
                        <div className="text-[11px] text-neutral-500 dark:text-slate-400">{lead.email}</div>
                      </td>

                      <td className="px-4 py-3 max-w-[220px]">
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
                        {getEmailBadge(lead.email_notification_status)}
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
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedLeadId(lead.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-neutral-100 dark:bg-slate-800 hover:bg-[#E9A923] hover:text-[#20252B] text-neutral-700 dark:text-slate-200 font-semibold transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: VISITOR HISTORY                                            */}
      {/* ================================================================= */}
      {activeTab === 'visitors' && (
        <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 shadow-2xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-neutral-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                  Anonymous Visitor Session History
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400">
                  Showing {filteredSessions.length} of {sessions.length} recorded sessions. No personally identifiable details are inferred for anonymous visitors.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportVisitorsCsv}
                disabled={filteredSessions.length === 0}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#236B48] hover:bg-[#1b5438] disabled:opacity-50 text-white text-xs font-bold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV / Excel</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={visitorSearch}
                  onChange={e => setVisitorSearch(e.target.value)}
                  placeholder="Search visitor ID, location, browser..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                />
              </div>

              <select
                value={visitorDeviceFilter}
                onChange={e => setVisitorDeviceFilter(e.target.value as 'all' | DeviceCategory)}
                className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
              >
                <option value="all">All Devices</option>
                <option value="desktop">Desktop</option>
                <option value="mobile">Mobile</option>
                <option value="tablet">Tablet</option>
              </select>

              <select
                value={visitorTypeFilter}
                onChange={e => setVisitorTypeFilter(e.target.value as 'all' | 'new' | 'returning')}
                className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
              >
                <option value="all">New &amp; Returning</option>
                <option value="new">New Visitors Only</option>
                <option value="returning">Returning Visitors Only</option>
              </select>

              <select
                value={visitorDateFilter}
                onChange={e => setVisitorDateFilter(e.target.value as DateRangeFilter)}
                className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
              >
                <option value="all">All Dates</option>
                <option value="today">Today</option>
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
              </select>
            </div>
          </div>

          {filteredSessions.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Users className="w-8 h-8 text-neutral-300 dark:text-slate-600 mx-auto" />
              <p className="font-semibold text-sm text-neutral-700 dark:text-slate-300">
                No visitor sessions recorded for this filter.
              </p>
              <p className="text-xs text-neutral-500 dark:text-slate-400">
                Public website sessions are recorded automatically when visitors browse the site.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-neutral-50 dark:bg-[#0D1320] text-neutral-500 dark:text-slate-400 uppercase text-[10px] tracking-wider border-b border-neutral-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-bold">Anonymous Visitor</th>
                    <th className="px-4 py-3 font-bold">Last Activity</th>
                    <th className="px-4 py-3 font-bold">Approx. Location</th>
                    <th className="px-4 py-3 font-bold">Device &amp; Browser</th>
                    <th className="px-4 py-3 font-bold">Referrer</th>
                    <th className="px-4 py-3 font-bold">Pages Visited</th>
                    <th className="px-4 py-3 font-bold text-right">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-slate-800/80">
                  {filteredSessions.map(s => (
                    <tr key={s.id} className="hover:bg-neutral-50/80 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="font-mono font-bold text-neutral-900 dark:text-white text-[11px]">
                          {s.visitor_id}
                        </div>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            s.is_returning
                              ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                              : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {s.is_returning ? 'Returning' : 'New Visitor'}
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-neutral-800 dark:text-slate-200">{formatDateTime(s.last_visit_at)}</div>
                        <div className="text-[10px] text-neutral-400">Started: {formatDateTime(s.first_visit_at)}</div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1.5 text-neutral-700 dark:text-slate-300">
                          <Globe className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                          <span>{s.approx_location || 'Approximate location unavailable'}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 font-medium text-neutral-800 dark:text-slate-200 capitalize">
                          {renderDeviceIcon(s.device_category)}
                          <span>{s.device_category}</span>
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-slate-400">
                          {s.browser} · {s.os}
                        </div>
                      </td>

                      <td className="px-4 py-3 max-w-[150px] truncate text-neutral-600 dark:text-slate-300">
                        {s.referrer || 'Direct'}
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-bold text-neutral-800 dark:text-slate-200">{s.page_count} views</div>
                        <div className="text-[11px] font-mono text-neutral-500 dark:text-slate-400 truncate max-w-[200px]">
                          {(s.pages_visited || []).join(', ') || '/'}
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap text-right font-mono text-neutral-800 dark:text-slate-200">
                        {formatDuration(s.duration_seconds)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: PAGE ACTIVITY & CONVERSION EVENTS                          */}
      {/* ================================================================= */}
      {activeTab === 'page_activity' && (
        <div className="space-y-6">
          {/* Top Pages Summary */}
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                  Page Activity Breakdown
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400">
                  Most visited public pages and average time spent per view.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={pageSearch}
                    onChange={e => setPageSearch(e.target.value)}
                    placeholder="Filter page URL or title..."
                    className="pl-9 pr-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                  />
                </div>
                <select
                  value={pageDateFilter}
                  onChange={e => setPageDateFilter(e.target.value as DateRangeFilter)}
                  className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                </select>
                <button
                  type="button"
                  onClick={handleExportPageViewsCsv}
                  disabled={filteredPageViews.length === 0}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#236B48] hover:bg-[#1b5438] disabled:opacity-50 text-white text-xs font-bold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
            </div>

            {topPagesSummary.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-slate-400 py-4 text-center">
                No page activity recorded yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {topPagesSummary.slice(0, 8).map(pg => (
                  <div
                    key={pg.url}
                    className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#0D1320] border border-neutral-200 dark:border-slate-800 space-y-1"
                  >
                    <div className="font-mono text-xs font-bold text-[#20252B] dark:text-[#F6C65B] truncate">
                      {pg.url}
                    </div>
                    <div className="text-[11px] text-neutral-500 dark:text-slate-400 truncate">{pg.title}</div>
                    <div className="flex items-center justify-between pt-1.5 text-xs">
                      <span className="font-bold text-neutral-900 dark:text-white">{pg.views} views</span>
                      <span className="text-neutral-500 dark:text-slate-400 font-mono">
                        avg {formatDuration(pg.totalSeconds / Math.max(1, pg.views))}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Page Views Table + Conversion Events */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 overflow-hidden">
              <div className="p-4 border-b border-neutral-200 dark:border-slate-800">
                <h4 className="font-outfit font-bold text-sm text-[#20252B] dark:text-white">
                  Recent Page View Log ({filteredPageViews.length})
                </h4>
              </div>
              {filteredPageViews.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-500 dark:text-slate-400">
                  No page views recorded for this filter.
                </div>
              ) : (
                <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 dark:bg-[#0D1320] text-neutral-500 dark:text-slate-400 uppercase text-[10px] sticky top-0 border-b border-neutral-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-2.5 font-bold">Page</th>
                        <th className="px-4 py-2.5 font-bold">Visitor ID</th>
                        <th className="px-4 py-2.5 font-bold">Entered At</th>
                        <th className="px-4 py-2.5 font-bold text-right">Engagement</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-slate-800/80">
                      {filteredPageViews.slice(0, 100).map(v => (
                        <tr key={v.id}>
                          <td className="px-4 py-2.5">
                            <div className="font-mono font-semibold text-neutral-900 dark:text-white">{v.page_url}</div>
                            <div className="text-[11px] text-neutral-500 dark:text-slate-400 truncate max-w-[220px]">
                              {v.page_title}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[11px] text-neutral-600 dark:text-slate-300">
                            {v.visitor_id}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap text-neutral-600 dark:text-slate-300">
                            {formatDateTime(v.entered_at)}
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap text-right font-mono text-neutral-800 dark:text-slate-200">
                            {formatDuration(v.engagement_seconds)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 overflow-hidden">
              <div className="p-4 border-b border-neutral-200 dark:border-slate-800">
                <h4 className="font-outfit font-bold text-sm text-[#20252B] dark:text-white">
                  Conversion Funnel Events ({events.length})
                </h4>
              </div>
              {events.length === 0 ? (
                <div className="p-8 text-center text-xs text-neutral-500 dark:text-slate-400">
                  No quote or contact funnel events recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-neutral-100 dark:divide-slate-800/80 max-h-[420px] overflow-y-auto">
                  {events.slice(0, 60).map(evt => (
                    <div key={evt.id} className="p-3.5 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#E9A923]/15 text-[#9A6B0A] dark:text-[#F6C65B]">
                          {evt.event_type}
                        </span>
                        <span className="text-[10px] text-neutral-400">{formatDateTime(evt.timestamp)}</span>
                      </div>
                      <p className="text-neutral-700 dark:text-slate-300">{evt.metadata_summary || evt.page_url}</p>
                      <div className="text-[10px] font-mono text-neutral-400">Visitor: {evt.visitor_id}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: SERVER EMAIL DELIVERY & DATA RETENTION                     */}
      {/* ================================================================= */}
      {activeTab === 'email_retention' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Server SMTP Notification Readiness */}
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                  Server-Side Email Notification Status
                </h3>
                <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                  New Quote Requests and Contact Enquiries dispatch server-side alerts to{' '}
                  <strong className="text-neutral-800 dark:text-slate-200">
                    {smtpStatus?.toEmail || 'projects@flashsolar.in'}
                  </strong>
                  .
                </p>
              </div>
              <button
                type="button"
                onClick={() => void fetchSmtpStatus()}
                disabled={smtpLoading}
                className="p-2 rounded-lg border border-neutral-200 dark:border-slate-700 text-neutral-600 dark:text-slate-300 hover:border-[#E9A923]"
                title="Refresh SMTP status"
              >
                <RefreshCw className={`w-4 h-4 ${smtpLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {smtpError && (
              <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                {smtpError}
              </div>
            )}

            {smtpStatus && (
              <div className="space-y-3 text-xs">
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#0D1320] border border-neutral-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-500 dark:text-slate-400">Delivery Readiness:</span>
                    {smtpStatus.configured ? (
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        Configured (Ready for live test)
                      </span>
                    ) : (
                      <span className="font-bold text-amber-700 dark:text-amber-400">
                        Pending SMTP Credentials
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-500 dark:text-slate-400">Recipient Inbox:</span>
                    <span className="font-mono font-bold text-neutral-900 dark:text-white">{smtpStatus.toEmail}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-500 dark:text-slate-400">SMTP Host / Port / Sender:</span>
                    <span className="font-mono text-neutral-700 dark:text-slate-300">
                      {smtpStatus.hostConfigured ? 'Host ✓' : 'Host ✕'} ·{' '}
                      {smtpStatus.portConfigured ? 'Port ✓' : 'Port ✕'} ·{' '}
                      {smtpStatus.fromEmailConfigured ? 'From ✓' : 'From ✕'}
                    </span>
                  </div>
                </div>

                {smtpStatus.missingVars.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-1.5">
                    <div className="font-bold text-amber-900 dark:text-amber-200">
                      Missing Server Environment Variables:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {smtpStatus.missingVars.map(v => (
                        <code
                          key={v}
                          className="px-2 py-0.5 rounded bg-white dark:bg-[#131B2B] border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300 font-mono text-[11px]"
                        >
                          {v}
                        </code>
                      ))}
                    </div>
                    <p className="text-[11px] text-amber-800 dark:text-amber-300">
                      Configure these server-only environment variables in your hosting environment. Email delivery stays pending until valid provider credentials are set and verified below.
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="pt-1 space-y-3">
              <button
                type="button"
                onClick={() => void handleSendTestEmail()}
                disabled={testEmailRunning}
                className="w-full py-2.5 px-4 rounded-xl bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B] font-bold text-xs uppercase tracking-wider hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2 transition-opacity"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{testEmailRunning ? 'Sending Verification Email...' : 'Send Test Email to projects@flashsolar.in'}</span>
              </button>

              {testEmailFeedback && (
                <div
                  className={`p-3.5 rounded-xl border text-xs ${
                    testEmailFeedback.status === 'sent'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                      : testEmailFeedback.status === 'pending_smtp_config'
                        ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                        : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-800 dark:text-red-300'
                  }`}
                >
                  <div className="font-bold uppercase text-[10px] tracking-wider mb-1">
                    Result: {testEmailFeedback.status}
                  </div>
                  <p>{testEmailFeedback.detail}</p>
                </div>
              )}
            </div>
          </div>

          {/* Retention & Data Hygiene */}
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 p-6 space-y-5">
            <div>
              <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                Analytics Data Retention Controls
              </h3>
              <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                Configure how long anonymous visitor sessions, page views, and conversion events are retained. Customer leads are preserved separately.
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <label className="block font-semibold text-neutral-700 dark:text-slate-300">
                Anonymous Analytics Retention Window
              </label>
              <div className="grid grid-cols-4 gap-2">
                {([30, 90, 180, 365] as const).map(days => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => {
                      db.setAnalyticsRetentionDays(days);
                      if (onToast) onToast(`Analytics retention window set to ${days} days.`);
                    }}
                    className={`py-2 rounded-lg font-bold border transition-colors ${
                      retentionConfig.retention_days === days
                        ? 'bg-[#E9A923] text-[#20252B] border-[#E9A923]'
                        : 'bg-neutral-50 dark:bg-[#0D1320] text-neutral-700 dark:text-slate-300 border-neutral-200 dark:border-slate-700 hover:border-[#E9A923]'
                    }`}
                  >
                    {days} Days
                  </button>
                ))}
              </div>
              {retentionConfig.last_purged_at && (
                <p className="text-[11px] text-neutral-500 dark:text-slate-400 pt-1">
                  Last retention purge: {formatDateTime(retentionConfig.last_purged_at)}
                </p>
              )}
            </div>

            <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#0D1320] border border-neutral-200 dark:border-slate-800 text-xs text-neutral-600 dark:text-slate-300 space-y-1.5">
              <div className="font-bold text-neutral-900 dark:text-white">Privacy Compliance Summary</div>
              <p>• Anonymous visitors are never linked to guessed names or emails.</p>
              <p>• Location uses approximate proxy/CDN headers only — never browser GPS.</p>
              <p>• Firestore rules restrict all reads, updates, and exports of lead &amp; visitor records strictly to verified managers.</p>
            </div>

            <button
              type="button"
              onClick={handlePurgeAnalytics}
              className="w-full py-2.5 px-4 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/70 font-bold text-xs uppercase tracking-wider transition-colors"
            >
              Purge Anonymous Records Older Than {retentionConfig.retention_days} Days
            </button>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* LEAD DETAIL INSPECTION MODAL                                      */}
      {/* ================================================================= */}
      {selectedLead && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedLeadId(null)}
        >
          <div
            className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-neutral-200 dark:border-slate-800"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 bg-[#20252B] dark:bg-[#0B0F17] text-white flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#E9A923] text-[#20252B] text-[10px] font-bold uppercase tracking-wider">
                    {selectedLead.enquiry_type === 'quote' ? 'Quote Request' : 'Contact Enquiry'}
                  </span>
                  <span className="font-mono text-[11px] text-neutral-400">{selectedLead.id}</span>
                </div>
                <h3 className="font-outfit font-bold text-lg text-white mt-1">
                  {selectedLead.customer_name}
                  {selectedLead.company_name ? ` · ${selectedLead.company_name}` : ''}
                </h3>
                <p className="text-xs text-neutral-400">Submitted {formatDateTime(selectedLead.submitted_at)}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLeadId(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-neutral-300 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-xs">
              {/* Contact & Project Info Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#0D1320] border border-neutral-200 dark:border-slate-800 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
                    Contact Details
                  </div>
                  <div className="flex items-center gap-2 text-neutral-900 dark:text-white font-medium">
                    <Mail className="w-3.5 h-3.5 text-[#E9A923]" />
                    <a href={`mailto:${selectedLead.email}`} className="hover:underline">
                      {selectedLead.email}
                    </a>
                  </div>
                  <div className="flex items-center gap-2 text-neutral-900 dark:text-white font-mono">
                    <Phone className="w-3.5 h-3.5 text-[#E9A923]" />
                    <a href={`tel:${selectedLead.phone.replace(/\s+/g, '')}`} className="hover:underline">
                      {selectedLead.phone}
                    </a>
                  </div>
                  {selectedLead.project_location && (
                    <div className="flex items-center gap-2 text-neutral-600 dark:text-slate-300">
                      <MapPin className="w-3.5 h-3.5 text-[#E9A923]" />
                      <span>{selectedLead.project_location}</span>
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#0D1320] border border-neutral-200 dark:border-slate-800 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
                    Project &amp; Email Status
                  </div>
                  <div className="flex items-center gap-2 text-neutral-900 dark:text-white font-medium">
                    <Building2 className="w-3.5 h-3.5 text-[#E9A923]" />
                    <span>{selectedLead.project_type || 'General Enquiry'}</span>
                  </div>
                  {selectedLead.required_capacity && (
                    <div className="text-neutral-700 dark:text-slate-300">
                      Capacity: <strong className="text-[#E9A923]">{selectedLead.required_capacity}</strong>
                    </div>
                  )}
                  <div className="flex items-center gap-2 pt-0.5">
                    <span className="text-neutral-500 dark:text-slate-400">Email Alert:</span>
                    {getEmailBadge(selectedLead.email_notification_status)}
                  </div>
                  {selectedLead.email_notification_detail && (
                    <p className="text-[11px] text-neutral-500 dark:text-slate-400 leading-snug">
                      {selectedLead.email_notification_detail}
                    </p>
                  )}
                </div>
              </div>

              {/* Message */}
              {selectedLead.message && (
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#0D1320] border border-neutral-200 dark:border-slate-800 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
                    Submitted Requirement / Message
                  </div>
                  <p className="text-neutral-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {selectedLead.message}
                  </p>
                </div>
              )}

              {/* Lead Status Control */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-neutral-50 dark:bg-[#0D1320] border border-neutral-200 dark:border-slate-800">
                <div>
                  <div className="font-bold text-neutral-900 dark:text-white">Pipeline Stage</div>
                  <div className="text-[11px] text-neutral-500 dark:text-slate-400">
                    Last updated {formatDateTime(selectedLead.updated_at)}
                  </div>
                </div>
                <select
                  value={selectedLead.status}
                  onChange={e => handleStatusChange(selectedLead.id, e.target.value as LeadStatus)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border focus:outline-none ${getStatusBadgeClass(selectedLead.status)}`}
                >
                  {LEAD_STATUSES.map(st => (
                    <option key={st} value={st} className="bg-white dark:bg-[#131B2B] text-neutral-900 dark:text-white">
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {/* Internal Manager Notes */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 font-bold text-neutral-900 dark:text-white">
                  <MessageSquare className="w-4 h-4 text-[#E9A923]" />
                  <span>Internal Manager Notes ({selectedLead.notes?.length || 0})</span>
                </div>

                <form onSubmit={handleAddNote} className="flex gap-2">
                  <input
                    type="text"
                    maxLength={1000}
                    value={newNoteText}
                    onChange={e => setNewNoteText(e.target.value)}
                    placeholder="Add follow-up call summary, site survey date, or proposal notes..."
                    className="flex-1 px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!newNoteText.trim()}
                    className="px-4 py-2 rounded-lg bg-[#E9A923] hover:bg-[#F6C65B] disabled:opacity-50 text-[#20252B] font-bold"
                  >
                    Add Note
                  </button>
                </form>

                {selectedLead.notes && selectedLead.notes.length > 0 ? (
                  <div className="space-y-2">
                    {selectedLead.notes.map(note => (
                      <div
                        key={note.id}
                        className="p-3 rounded-lg bg-neutral-50 dark:bg-[#0D1320] border border-neutral-200 dark:border-slate-800 space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <strong className="text-neutral-900 dark:text-white">{note.author}</strong>
                          <span className="text-neutral-400">{formatDateTime(note.created_at)}</span>
                        </div>
                        <p className="text-neutral-700 dark:text-slate-300">{note.content}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-neutral-500 dark:text-slate-400">No internal notes recorded yet.</p>
                )}
              </div>

              {/* Status History */}
              {selectedLead.status_history && selectedLead.status_history.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-slate-800">
                  <div className="flex items-center gap-2 font-bold text-neutral-900 dark:text-white">
                    <History className="w-4 h-4 text-[#E9A923]" />
                    <span>Status History</span>
                  </div>
                  <div className="space-y-1.5">
                    {selectedLead.status_history.map(entry => (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between text-[11px] text-neutral-600 dark:text-slate-300"
                      >
                        <span>
                          <strong>{entry.old_status}</strong> → <strong>{entry.new_status}</strong> by {entry.changed_by}
                        </span>
                        <span className="text-neutral-400">{formatDateTime(entry.changed_at)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="pt-3 border-t border-neutral-200 dark:border-slate-800 flex items-center justify-between">
                {confirmDeleteLeadId === selectedLead.id ? (
                  <div className="flex items-center gap-2">
                    <span className="text-red-600 dark:text-red-400 font-semibold">Delete permanently?</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteLead(selectedLead.id)}
                      className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteLeadId(null)}
                      className="px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-slate-300 font-semibold"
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
                    <span>Delete Lead</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedLeadId(null)}
                  className="px-4 py-2 rounded-lg bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 text-neutral-800 dark:text-slate-200 font-bold"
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
