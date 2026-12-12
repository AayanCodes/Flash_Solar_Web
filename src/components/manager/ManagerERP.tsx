import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  CreditCard,
  DollarSign,
  Calendar,
  Clock,
  Briefcase,
  Building,
  Zap,
  FileCheck,
  BarChart3,
  Settings,
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
  Filter,
  Download,
  Printer,
  Trash2,
  Edit2,
  Archive,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Eye,
  EyeOff,
  LogOut,
  Save,
  Shield,
  Menu,
  X,
  Copy,
  Lock,
  Unlock,
  Building2,
  HardHat,
  Globe,
  UserCheck,
  UserPlus,
  Compass,
  FileText,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Receipt
} from 'lucide-react';
import { db, UserSession } from '../../services/db';
import { getFirebaseStatus } from '../../firebase/config';
import {
  EmployeeDetails,
  AttendanceRecord,
  AttendanceCorrectionRequest,
  SalaryStructure,
  PayrollPeriod,
  PayslipRecord,
  SalaryAdvance,
  EmployeeLoan,
  LeaveRequest,
  LeaveBalance,
  Shift,
  OvertimeRecord,
  Department,
  Designation,
  CompanyProject,
  ProjectSiteAssignment,
  CompanyPolicy,
  Announcement,
  ManagerAccount,
  AuditLog,
  JobApplication,
  TermsVersion,
  TermsAcceptanceRecord,
  ApplicationStatus,
  AttendanceEventType
} from '../../types';
import { EnrolmentModal } from './EnrolmentModal';
import { WebsiteManager } from './WebsiteManager';
import { HomepageManager } from './HomepageManager';
import { VisitorAnalyticsManager } from './VisitorAnalyticsManager';
import { EditEmployeeModal } from './EditEmployeeModal';
import { DeleteEmployeeModal } from './DeleteEmployeeModal';
import { AttendanceLocationModal } from './AttendanceLocationModal';
import { ProjectEditorModal } from './ProjectEditorModal';
import { IndiaMapManager } from './IndiaMapManager';
import { InvoiceManagementModule } from './documents/InvoiceManagementModule';
import { OfferLetterManagementModule } from './documents/OfferLetterManagementModule';
import { documentService } from '../../services/documentService';
import { isValidCoordinate } from '../../services/projectGeo';
import { formatCoordinates, buildGoogleMapsDirectionsUrl } from '../../services/geolocation';
import { ThemeToggle } from '../ui/ThemeToggle';
import { ExportButtons } from '../ui/ExportImportToolbar';
import {
  exportMultiSheetExcel,
  exportPayslipToPDF,
  type ExportAuthContext,
  type ReportExportOptions
} from '../../services/exportImport';

interface ManagerERPProps {
  session: UserSession;
  onLogout: () => void;
  onNavigateHome: () => void;
  initialModule?: string;
  initialLeadId?: string;
}

type MainModule = 
  | 'overview'
  | 'employee_mgmt'
  | 'homepage_mgmt'
  | 'india_map_mgmt'
  | 'invoice_mgmt'
  | 'offer_letter_mgmt'
  | 'website_mgmt'
  | 'visitor_analytics'
  | 'recruitment_mgmt'
  | 'project_mgmt'
  | 'company_mgmt'
  | 'reports_mgmt'
  | 'settings_mgmt';

type EmployeeSubTab =
  | '4.1_registration'
  | '4.2_applications'
  | '4.3_all_employees'
  | '4.4_personal'
  | '4.5_education'
  | '4.6_attendance'
  | '4.7_payroll'
  | '4.8_advances'
  | '4.9_leaves'
  | '4.10_shifts'
  | '4.11_experience'
  | '4.12_documents'
  | '4.13_departments'
  | '4.14_projects_sites'
  | '4.15_reports';

export const ManagerERP: React.FC<ManagerERPProps> = ({
  session,
  onLogout,
  onNavigateHome,
  initialModule,
  initialLeadId
}) => {
  const validInitialModule: MainModule =
    initialModule === 'visitor_analytics' ||
    initialModule === 'homepage_mgmt' ||
    initialModule === 'india_map_mgmt' ||
    initialModule === 'invoice_mgmt' ||
    initialModule === 'offer_letter_mgmt' ||
    initialModule === 'website_mgmt' ||
    initialModule === 'recruitment_mgmt' ||
    initialModule === 'project_mgmt' ||
    initialModule === 'company_mgmt' ||
    initialModule === 'reports_mgmt' ||
    initialModule === 'settings_mgmt' ||
    initialModule === 'employee_mgmt'
      ? initialModule
      : 'overview';
  const [activeModule, setActiveModule] = useState<MainModule>(validInitialModule);
  const [employeeSubSection, setEmployeeSubSection] = useState<EmployeeSubTab>('4.3_all_employees');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [employeeMgmtExpanded, setEmployeeMgmtExpanded] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  useEffect(() => {
    const unsubDb = db.subscribe(() => setRefreshKey(k => k + 1));
    const unsubDocs = documentService.subscribe(() => setRefreshKey(k => k + 1));
    return () => {
      unsubDb();
      unsubDocs();
    };
  }, []);

  // Live Database Queries
  const employees = db.getEmployees();
  const applications = db.getJobApplications();
  const attendance = db.getAttendance();
  const correctionRequests = db.getCorrectionRequests();
  const salaryStructures = db.getSalaryStructures();
  const payrollPeriods = db.getPayrollPeriods();
  const payslips = db.getPayslips();
  const advances = db.getAdvances();
  const loans = db.getLoans();
  const leaveRequests = db.getLeaveRequests();
  const leaveBalances = db.getLeaveBalances();
  const holidays = db.getHolidays();
  const shifts = db.getShifts();
  const overtimes = db.getOvertime();
  const departments = db.getDepartments();
  const designations = db.getDesignations();
  const projects = db.getProjects();
  const indiaMapEntries = db.getIndiaMapEntries();
  const publishedIndiaMapCount = indiaMapEntries.filter(e => e.visibility_status === 'Published').length;
  const invoicesCount = documentService.getInvoices().length;
  const offerLettersCount = documentService.getOfferLetters().length;
  const projectAssignments = db.getProjectAssignments();
  const policies = db.getPolicies();
  const announcements = db.getAnnouncements();
  const managers = db.getManagers();
  const auditLogs = db.getAuditLogs();
  const companyInfo = db.getCompanyInfo();
  const termsVersions = db.getTermsVersions();
  const termsAcceptances = db.getTermsAcceptances();
  const firebaseStatus = getFirebaseStatus();

  // Active Manager Role & Permissions
  const managerRole = session.managerDetails?.role || 'super_admin';
  const managerName = session.managerDetails?.full_name || session.user.full_name;

  // Modals & Selections
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeDetails | null>(null);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeDetails | null>(null);
  const [deletingEmployee, setDeletingEmployee] = useState<EmployeeDetails | null>(null);
  const [selectedApplication, setSelectedApplication] = useState<JobApplication | null>(null);
  const [enrollingApp, setEnrollingApp] = useState<JobApplication | null>(null);
  const [schedulingInterviewApp, setSchedulingInterviewApp] = useState<JobApplication | null>(null);
  const [showAddEmployeeModal, setShowAddEmployeeModal] = useState(false);
  const [editingProject, setEditingProject] = useState<CompanyProject | null>(null);
  const [isNewProject, setIsNewProject] = useState(false);
  const [confirmDeleteProjectId, setConfirmDeleteProjectId] = useState<string | null>(null);
  const [showAssignSiteModal, setShowAssignSiteModal] = useState(false);
  const [showNewTermsModal, setShowNewTermsModal] = useState(false);
  const [previewPayslip, setPreviewPayslip] = useState<PayslipRecord | null>(null);
  const [attendanceSearch, setAttendanceSearch] = useState('');
  const [locationModalState, setLocationModalState] = useState<{
    record: AttendanceRecord;
    focusEvent: AttendanceEventType;
  } | null>(null);

  // Pending item collections for notification tracking
  const pendingCorrectionIds = correctionRequests.filter(c => c.status === 'Pending').map(c => c.id);
  const pendingAdvanceIds = advances.filter(a => a.status === 'Pending').map(a => a.id);
  const pendingLeaveIds = leaveRequests.filter(l => l.status === 'Pending').map(l => l.id);
  const pendingApplicationIds = applications
    .filter(a => a.status === 'Submitted' || a.status === 'Under Review')
    .map(a => a.id);
  const leadRecords = db.getLeadRecords();
  const totalLeadsCount = leadRecords.length;
  const newLeadIds = leadRecords.filter(l => l.status === 'New').map(l => l.id);
  const newLeadsCount = newLeadIds.length;
  const followUpLeadsCount = leadRecords.filter(l => l.status === 'Follow-Up').length;
  const convertedLeadsCount = leadRecords.filter(l => l.status === 'Converted').length;

  const pendingCorrectionsCount = pendingCorrectionIds.length;
  const pendingAdvancesCount = pendingAdvanceIds.length;
  const pendingLeavesCount = pendingLeaveIds.length;
  const pendingApplicationsCount = pendingApplicationIds.length;

  // Persistent seen-notification tracking per manager account
  type SeenNotifState = {
    leads: string[];
    applications: string[];
    corrections: string[];
    advances: string[];
    leaves: string[];
  };
  const seenNotifStorageKey = `fstp_v3_mgr_seen_notif_${(session.user.email || 'manager').toLowerCase()}`;
  const [seenNotifs, setSeenNotifs] = useState<SeenNotifState>(() => {
    try {
      const raw = localStorage.getItem(seenNotifStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          leads: Array.isArray(parsed.leads) ? parsed.leads : [],
          applications: Array.isArray(parsed.applications) ? parsed.applications : [],
          corrections: Array.isArray(parsed.corrections) ? parsed.corrections : [],
          advances: Array.isArray(parsed.advances) ? parsed.advances : [],
          leaves: Array.isArray(parsed.leaves) ? parsed.leaves : []
        };
      }
    } catch {
      // Fallback to empty seen state
    }
    return { leads: [], applications: [], corrections: [], advances: [], leaves: [] };
  });

  const markNotifCategorySeen = (category: keyof SeenNotifState, ids: string[]) => {
    if (ids.length === 0) return;
    setSeenNotifs(prev => {
      const existing = prev[category];
      const hasNew = ids.some(id => !existing.includes(id));
      if (!hasNew) return prev;
      const next: SeenNotifState = {
        ...prev,
        [category]: Array.from(new Set([...existing, ...ids]))
      };
      try {
        localStorage.setItem(seenNotifStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const markAllPendingNotifsSeen = () => {
    setSeenNotifs(prev => {
      const next: SeenNotifState = {
        leads: Array.from(new Set([...prev.leads, ...newLeadIds])),
        applications: Array.from(new Set([...prev.applications, ...pendingApplicationIds])),
        corrections: Array.from(new Set([...prev.corrections, ...pendingCorrectionIds])),
        advances: Array.from(new Set([...prev.advances, ...pendingAdvanceIds])),
        leaves: Array.from(new Set([...prev.leaves, ...pendingLeaveIds]))
      };
      try {
        localStorage.setItem(seenNotifStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
    showToast('All current notifications marked as checked.');
  };

  // Auto-clear notifications when the manager opens the corresponding module/sub-tab
  useEffect(() => {
    if (activeModule === 'visitor_analytics') {
      markNotifCategorySeen('leads', newLeadIds);
    } else if (activeModule === 'recruitment_mgmt') {
      markNotifCategorySeen('applications', pendingApplicationIds);
    } else if (activeModule === 'employee_mgmt') {
      if (employeeSubSection === '4.1_registration' || employeeSubSection === '4.2_applications') {
        markNotifCategorySeen('applications', pendingApplicationIds);
      } else if (employeeSubSection === '4.6_attendance') {
        markNotifCategorySeen('corrections', pendingCorrectionIds);
      } else if (employeeSubSection === '4.8_advances') {
        markNotifCategorySeen('advances', pendingAdvanceIds);
      } else if (employeeSubSection === '4.9_leaves') {
        markNotifCategorySeen('leaves', pendingLeaveIds);
      }
    }
  }, [
    activeModule,
    employeeSubSection,
    newLeadIds.join(','),
    pendingApplicationIds.join(','),
    pendingCorrectionIds.join(','),
    pendingAdvanceIds.join(','),
    pendingLeaveIds.join(',')
  ]);

  // Unread counts (only items the manager has not checked yet)
  const unreadNewLeadsCount = newLeadIds.filter(id => !seenNotifs.leads.includes(id)).length;
  const unreadApplicationsCount = pendingApplicationIds.filter(id => !seenNotifs.applications.includes(id)).length;
  const unreadCorrectionsCount = pendingCorrectionIds.filter(id => !seenNotifs.corrections.includes(id)).length;
  const unreadAdvancesCount = pendingAdvanceIds.filter(id => !seenNotifs.advances.includes(id)).length;
  const unreadLeavesCount = pendingLeaveIds.filter(id => !seenNotifs.leaves.includes(id)).length;

  // Selected period for payroll
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(payrollPeriods[0]?.id || 'pay-per-nov2026');
  const currentPeriod = payrollPeriods.find(p => p.id === selectedPeriodId) || payrollPeriods[0];

  // Role-aware Export Authorization Context & Shared ERP Report Builders
  const baseExportAuth: ExportAuthContext = {
    actorName: managerName,
    actorEmail: session.user.email,
    role: managerRole,
    allowed: true
  };

  const buildEmployeeDirectoryReport = (
    list: EmployeeDetails[],
    filterSummary?: string
  ): ReportExportOptions => ({
    filename: 'FlashSolar_Employee_Directory',
    title: 'Master Employee Directory Register',
    subtitle: 'Active & Historical Personnel Roster',
    sheetName: 'Employees',
    filterSummary: filterSummary || 'All Enrolled Employees',
    summaryMetrics: [
      { label: 'Total Staff', value: String(list.length) },
      { label: 'Active', value: String(list.filter(e => e.employment_status === 'Active').length) },
      { label: 'Departments', value: String(new Set(list.map(e => e.department_id)).size) }
    ],
    headers: [
      'Employee ID',
      'Full Name',
      'Email',
      'Phone',
      'Department',
      'Designation',
      'Work Location',
      'Joining Date',
      'Gross Salary (INR)',
      'Status'
    ],
    rows: list.map(e => [
      e.employee_id,
      e.full_name,
      e.email,
      e.phone,
      e.department_id,
      e.designation_id,
      e.work_location,
      e.joining_date,
      e.current_gross_salary ?? 0,
      e.employment_status
    ]),
    auth: {
      ...baseExportAuth,
      allowed: session.managerDetails ? session.managerDetails.can_manage_employees !== false : true
    }
  });

  const buildAttendanceReport = (
    list: AttendanceRecord[],
    filterSummary?: string
  ): ReportExportOptions => {
    const formatTime = (iso?: string, fallback?: string) => {
      if (iso) {
        const ms = Date.parse(iso);
        if (Number.isFinite(ms)) {
          return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }
      }
      return fallback || '—';
    };
    const totalHours = list.reduce((sum, a) => sum + (Number(a.work_hours) || 0), 0);
    return {
      filename: 'FlashSolar_Attendance_Register',
      title: 'Monthly Attendance & GPS Verification Register',
      subtitle: 'Punch-In / Punch-Out Timestamps, Work Hours & Site Coordinates',
      sheetName: 'Attendance',
      filterSummary: filterSummary || 'All Attendance Logs',
      summaryMetrics: [
        { label: 'Logs Exported', value: String(list.length) },
        { label: 'Total Hours', value: `${Math.round(totalHours * 10) / 10} hrs` },
        {
          label: 'GPS Verified',
          value: String(
            list.filter(a => typeof a.punch_in_latitude === 'number' && typeof a.punch_in_longitude === 'number').length
          )
        }
      ],
      headers: [
        'Date',
        'Employee ID',
        'Employee Name',
        'Punch In',
        'Punch Out',
        'Work Hours',
        'Status',
        'In Lat',
        'In Lng',
        'In Acc (m)',
        'Out Lat',
        'Out Lng',
        'Verification',
        'Site Location'
      ],
      rows: list.map(a => [
        a.attendance_date || a.date,
        a.employee_id,
        a.employee_name,
        formatTime(a.punch_in_time, a.check_in),
        formatTime(a.punch_out_time, a.check_out),
        a.work_hours,
        a.attendance_status || a.status,
        a.punch_in_latitude ?? '',
        a.punch_in_longitude ?? '',
        a.punch_in_accuracy ?? '',
        a.punch_out_latitude ?? '',
        a.punch_out_longitude ?? '',
        a.location_verification_status || 'Unverified',
        a.site_location
      ]),
      auth: {
        ...baseExportAuth,
        allowed: session.managerDetails ? session.managerDetails.can_manage_attendance !== false : true
      }
    };
  };

  const buildPayrollReport = (list: PayslipRecord[]): ReportExportOptions => {
    const totalGross = list.reduce((s, p) => s + (p.gross_salary ?? p.gross_earnings ?? 0), 0);
    const totalNet = list.reduce((s, p) => s + (p.net_salary ?? 0), 0);
    const totalPf = list.reduce((s, p) => s + (p.pf_deduction ?? 0), 0);
    return {
      filename: 'FlashSolar_Payroll_Register',
      title: 'Monthly Salary & Payroll Disbursement Register',
      subtitle: currentPeriod?.month_year || 'Consolidated Payroll Cycle',
      sheetName: 'Payroll Register',
      summaryMetrics: [
        { label: 'Payslips', value: String(list.length) },
        { label: 'Total Gross', value: `INR ${totalGross.toLocaleString('en-IN')}` },
        { label: 'Total PF', value: `INR ${totalPf.toLocaleString('en-IN')}` },
        { label: 'Total Net Pay', value: `INR ${totalNet.toLocaleString('en-IN')}` }
      ],
      headers: [
        'Period',
        'Employee ID',
        'Employee Name',
        'Payable Days',
        'Gross Salary (INR)',
        'PF Deduction (INR)',
        'ESI Deduction (INR)',
        'Advance Recovery (INR)',
        'Net Salary (INR)',
        'Status'
      ],
      rows: list.map(p => [
        p.period_name ?? p.month_year,
        p.employee_id,
        p.employee_name,
        p.payable_days,
        p.gross_salary ?? p.gross_earnings,
        p.pf_deduction,
        p.esi_deduction,
        p.advance_recovery,
        p.net_salary,
        p.status
      ]),
      auth: {
        ...baseExportAuth,
        allowed: session.managerDetails ? session.managerDetails.can_manage_payroll !== false : true
      }
    };
  };

  const buildAdvancesReport = (): ReportExportOptions => ({
    filename: 'FlashSolar_Advances_Ledger',
    title: 'Salary Advances & Employee Loan Ledger',
    subtitle: 'Sanctioned Advances, Outstanding Balances & Repayment Status',
    sheetName: 'Advances & Loans',
    summaryMetrics: [
      { label: 'Records', value: String(advances.length) },
      {
        label: 'Total Sanctioned',
        value: `INR ${advances.reduce((s, a) => s + (a.amount || 0), 0).toLocaleString('en-IN')}`
      },
      {
        label: 'Outstanding',
        value: `INR ${advances.reduce((s, a) => s + (a.outstanding_balance || 0), 0).toLocaleString('en-IN')}`
      }
    ],
    headers: ['Employee ID', 'Employee Name', 'Sanctioned Amount (INR)', 'Outstanding Balance (INR)', 'Reason', 'Status'],
    rows: advances.map(a => [
      a.employee_id,
      a.employee_name,
      a.amount,
      a.outstanding_balance,
      a.reason,
      a.status
    ]),
    auth: {
      ...baseExportAuth,
      allowed: session.managerDetails ? session.managerDetails.can_manage_advances !== false : true
    }
  });

  const buildLeavesReport = (): ReportExportOptions => ({
    filename: 'FlashSolar_Leave_Register',
    title: 'Employee Leave Applications & Approval Register',
    subtitle: 'CL / SL / EL Requests & Approval Status',
    sheetName: 'Leave Register',
    summaryMetrics: [
      { label: 'Total Requests', value: String(leaveRequests.length) },
      { label: 'Approved', value: String(leaveRequests.filter(l => l.status === 'Approved').length) },
      { label: 'Pending', value: String(leaveRequests.filter(l => l.status === 'Pending').length) }
    ],
    headers: ['Employee ID', 'Employee Name', 'Leave Type', 'Start Date', 'End Date', 'Days', 'Reason', 'Status'],
    rows: leaveRequests.map(l => [
      l.employee_id,
      l.employee_name,
      l.leave_type,
      l.start_date,
      l.end_date,
      l.days_count,
      l.reason,
      l.status
    ]),
    auth: {
      ...baseExportAuth,
      allowed: session.managerDetails ? session.managerDetails.can_manage_leaves !== false : true
    }
  });

  const buildRecruitmentReport = (): ReportExportOptions => ({
    filename: 'FlashSolar_Recruitment_Pipeline',
    title: 'Talent Recruitment & Candidate Applications Register',
    subtitle: 'Applicant Pipeline Across All Hiring Stages',
    sheetName: 'Recruitment',
    summaryMetrics: [
      { label: 'Applicants', value: String(applications.length) },
      { label: 'Shortlisted/Approved', value: String(applications.filter(a => a.status === 'Shortlisted' || a.status === 'Approved').length) },
      { label: 'Joined', value: String(applications.filter(a => a.status === 'Joined').length) }
    ],
    headers: ['Application #', 'Candidate Name', 'Position', 'Qualification', 'Exp (Yrs)', 'Expected Salary (INR)', 'Phone', 'Email', 'Status'],
    rows: applications.map(a => [
      a.application_number,
      a.full_name,
      a.preferred_position,
      a.qualification,
      a.years_of_experience,
      a.expected_salary,
      a.phone,
      a.email,
      a.status
    ]),
    auth: baseExportAuth
  });

  const buildProjectsReport = (): ReportExportOptions => ({
    filename: 'FlashSolar_EPC_Projects',
    title: 'Industrial Solar EPC Projects Portfolio',
    subtitle: 'Flagship Client Installations, Capacities & Status',
    sheetName: 'EPC Projects',
    summaryMetrics: [
      { label: 'Total Projects', value: String(projects.length) },
      { label: 'Site Allocations', value: String(projectAssignments.length) }
    ],
    headers: ['Project Title', 'Client', 'Location', 'Capacity', 'Inverter Spec', 'Status'],
    rows: projects.map(p => [
      p.title,
      p.client,
      p.location,
      p.capacity,
      p.inverter_spec || 'Tier-1 String Inverter',
      p.status
    ]),
    auth: {
      ...baseExportAuth,
      allowed: session.managerDetails ? session.managerDetails.can_manage_projects !== false : true
    }
  });

  const buildSiteAllocationsReport = (): ReportExportOptions => ({
    filename: 'FlashSolar_Site_Allocations',
    title: 'Industrial Solar Site Staff Allocations',
    subtitle: 'Engineers & Technicians Assigned Across Active Plants',
    sheetName: 'Site Allocations',
    headers: ['Project Site', 'Employee Name', 'Role on Site', 'Status'],
    rows: projectAssignments.map(pa => [pa.project_title, pa.employee_name, pa.role_on_site, pa.status]),
    auth: {
      ...baseExportAuth,
      allowed: session.managerDetails ? session.managerDetails.can_manage_projects !== false : true
    }
  });

  const buildAuditLogReport = (): ReportExportOptions => ({
    filename: 'FlashSolar_Security_Audit_Log',
    title: 'ERP Security & Operations Audit Trail',
    subtitle: 'Permanent Activity Log Across All Manager Modules',
    sheetName: 'Audit Trail',
    headers: ['Timestamp', 'Actor', 'Action', 'Entity', 'Details'],
    rows: auditLogs.map(log => [
      log.timestamp,
      log.actor_name,
      log.action,
      log.entity_type,
      log.details
    ]),
    auth: baseExportAuth
  });

  const handleExportMasterErpWorkbook = async () => {
    const empReport = buildEmployeeDirectoryReport(employees);
    const attReport = buildAttendanceReport(attendance);
    const payReport = buildPayrollReport(payslips);
    const advReport = buildAdvancesReport();
    const leaveReport = buildLeavesReport();
    const projReport = buildProjectsReport();
    const res = await exportMultiSheetExcel({
      filename: 'FlashSolar_Complete_ERP_Master_Workbook',
      auth: baseExportAuth,
      sheets: [
        { sheetName: 'Employees', title: empReport.title, headers: empReport.headers, rows: empReport.rows },
        { sheetName: 'Attendance', title: attReport.title, headers: attReport.headers, rows: attReport.rows },
        { sheetName: 'Payroll', title: payReport.title, headers: payReport.headers, rows: payReport.rows },
        { sheetName: 'Advances', title: advReport.title, headers: advReport.headers, rows: advReport.rows },
        { sheetName: 'Leaves', title: leaveReport.title, headers: leaveReport.headers, rows: leaveReport.rows },
        { sheetName: 'EPC Projects', title: projReport.title, headers: projReport.headers, rows: projReport.rows }
      ]
    });
    if (res.ok) {
      showToast(`Downloaded Complete Multi-Sheet ERP Workbook (${res.filename}).`);
    } else {
      showToast(res.error || 'Unable to generate Master ERP Workbook.');
    }
  };

  // Subsections for Employee Management
  const employeeSubSections: { key: EmployeeSubTab; label: string; icon: any; count?: number }[] = [
    { key: '4.1_registration', label: '4.1 Registration & Enrolment', icon: <UserPlus className="w-3.5 h-3.5" />, count: unreadApplicationsCount },
    { key: '4.2_applications', label: '4.2 Applications & Approval', icon: <UserCheck className="w-3.5 h-3.5" />, count: applications.length },
    { key: '4.3_all_employees', label: '4.3 All Employees', icon: <Users className="w-3.5 h-3.5" />, count: employees.length },
    { key: '4.4_personal', label: '4.4 Personal & Family Details', icon: <Building className="w-3.5 h-3.5" /> },
    { key: '4.5_education', label: '4.5 Education & Past Experience', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { key: '4.6_attendance', label: '4.6 Attendance Management', icon: <CalendarCheck className="w-3.5 h-3.5" />, count: unreadCorrectionsCount },
    { key: '4.7_payroll', label: '4.7 Salary & Payroll', icon: <CreditCard className="w-3.5 h-3.5" /> },
    { key: '4.8_advances', label: '4.8 Advance & Loans', icon: <DollarSign className="w-3.5 h-3.5" />, count: unreadAdvancesCount },
    { key: '4.9_leaves', label: '4.9 Leave Management', icon: <Calendar className="w-3.5 h-3.5" />, count: unreadLeavesCount },
    { key: '4.10_shifts', label: '4.10 Shift & Working Hours', icon: <Clock className="w-3.5 h-3.5" /> },
    { key: '4.11_experience', label: '4.11 Experience & Tenure', icon: <HardHat className="w-3.5 h-3.5" /> },
    { key: '4.12_documents', label: '4.12 Documents & Certificates', icon: <FileCheck className="w-3.5 h-3.5" /> },
    { key: '4.13_departments', label: '4.13 Departments & Designations', icon: <Building2 className="w-3.5 h-3.5" /> },
    { key: '4.14_projects_sites', label: '4.14 Employee Site Allocations', icon: <Zap className="w-3.5 h-3.5" /> },
    { key: '4.15_reports', label: '4.15 Employee Reports', icon: <BarChart3 className="w-3.5 h-3.5" /> }
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B0F17] flex flex-col md:flex-row text-neutral-800 dark:text-slate-100 font-sans selection:bg-[#E9A923]/30 transition-colors">
      
      {/* SIDEBAR NAVIGATION */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-72 bg-[#20252B] dark:bg-[#0D1320] text-neutral-300 transform transition-transform duration-200 ease-in-out md:static md:translate-x-0 flex flex-col justify-between border-r border-neutral-800 dark:border-slate-800 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div>
          {/* Brand Wordmark */}
          <div className="p-5 border-b border-neutral-800 dark:border-slate-800 flex items-center justify-between">
            <button onClick={onNavigateHome} className="flex items-center gap-3 text-left">
              <div className="w-9 h-9 rounded-lg bg-[#E9A923] text-[#20252B] flex items-center justify-center font-bold shadow-xs">
                FS
              </div>
              <div>
                <span className="font-outfit font-bold text-base text-white block leading-tight">
                  FLASH SOLAR
                </span>
                <span className="text-[10px] text-[#F6C65B] uppercase tracking-wider block">
                  Enterprise ERP Suite
                </span>
              </div>
            </button>
            <button onClick={() => setSidebarOpen(false)} className="md:hidden text-neutral-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Manager Role Card */}
          <div className="p-3.5 mx-4 mt-4 bg-neutral-800/80 dark:bg-slate-800/80 rounded-xl border border-neutral-700/60 dark:border-slate-700/60 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#E9A923]">
                {managerRole.replace('_', ' ')}
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
            </div>
            <div className="font-bold text-white text-sm mt-0.5 truncate">{managerName}</div>
            <div className="text-[11px] text-neutral-400 truncate mt-0.5">Corporate Operations Lead</div>
          </div>

          {/* Main Navigation Items (Parts 3, 4, 5, 6, 7, 8) */}
          <nav className="p-3 space-y-1.5 max-h-[calc(100vh-270px)] overflow-y-auto text-xs font-medium">
            
            {/* 1. Dashboard */}
            <button
              onClick={() => { setActiveModule('overview'); setSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                activeModule === 'overview'
                  ? 'bg-[#E9A923] text-[#20252B] font-bold shadow-xs'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <LayoutDashboard className={`w-4 h-4 ${activeModule === 'overview' ? 'text-[#20252B]' : 'text-[#E9A923]'}`} />
                <span>1. Dashboard</span>
              </div>
            </button>

            {/* HIGHLIGHTED FEATURED MODULE: Lead Management & Analytics */}
            <button
              onClick={() => { setActiveModule('visitor_analytics'); setSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all border ${
                activeModule === 'visitor_analytics'
                  ? 'bg-[#E9A923] border-[#F6C65B] text-[#20252B] font-extrabold shadow-md ring-2 ring-[#E9A923]/40'
                  : 'bg-gradient-to-r from-[#E9A923]/20 via-[#E9A923]/12 to-transparent border-[#E9A923]/60 text-[#F6C65B] font-bold hover:from-[#E9A923]/30 hover:border-[#F6C65B] shadow-xs'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                  activeModule === 'visitor_analytics' ? 'bg-[#20252B] text-[#E9A923]' : 'bg-[#E9A923] text-[#20252B]'
                }`}>
                  <BarChart3 className="w-3.5 h-3.5" />
                </div>
                <span className="truncate">Lead Management &amp; Analytics</span>
              </div>
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                activeModule === 'visitor_analytics'
                  ? 'bg-[#20252B] text-[#F6C65B]'
                  : unreadNewLeadsCount > 0
                    ? 'bg-[#E9A923] text-[#20252B]'
                    : 'bg-white/15 text-[#F6C65B]'
              }`}>
                {unreadNewLeadsCount > 0 ? `${unreadNewLeadsCount} New` : totalLeadsCount}
              </span>
            </button>

            {/* 2. EMPLOYEE MANAGEMENT (ONE MAIN SECTION - Expandable Subsections 4.1 to 4.15) */}
            <div className="pt-1">
              <button
                onClick={() => {
                  setActiveModule('employee_mgmt');
                  setEmployeeMgmtExpanded(!employeeMgmtExpanded);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg font-bold text-xs uppercase tracking-wider transition-colors ${
                  activeModule === 'employee_mgmt'
                    ? 'bg-neutral-800 text-[#F6C65B]'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800/40'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <Users className="w-4 h-4 text-[#E9A923]" />
                  <span className="truncate">2. Employee Management</span>
                </div>
                {employeeMgmtExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>

              {employeeMgmtExpanded && (
                <div className="mt-1 space-y-0.5 pl-2 border-l border-neutral-700/60 ml-3">
                  {employeeSubSections.map((sub) => {
                    const isSubActive = activeModule === 'employee_mgmt' && employeeSubSection === sub.key;
                    return (
                      <button
                        key={sub.key}
                        onClick={() => {
                          setActiveModule('employee_mgmt');
                          setEmployeeSubSection(sub.key);
                          setSidebarOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                          isSubActive
                            ? 'bg-[#E9A923] text-[#20252B] font-bold'
                            : 'text-neutral-400 hover:text-white hover:bg-neutral-800/50'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className={isSubActive ? 'text-[#20252B]' : 'text-neutral-400'}>{sub.icon}</span>
                          <span className="truncate text-[11px]">{sub.label}</span>
                        </div>
                        {sub.count !== undefined && sub.count > 0 && (
                          <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full ${
                            isSubActive ? 'bg-[#20252B] text-white' : 'bg-amber-500 text-black'
                          }`}>
                            {sub.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2.5 Homepage Management Control Center */}
            <button
              onClick={() => { setActiveModule('homepage_mgmt'); setSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                activeModule === 'homepage_mgmt'
                  ? 'bg-[#E9A923] text-[#20252B] font-bold shadow-xs'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4 text-[#E9A923]" />
                <span>Homepage Management</span>
              </div>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-300">Home</span>
            </button>

            {/* Independent India Map Manager */}
            <button
              onClick={() => { setActiveModule('india_map_mgmt'); setSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                activeModule === 'india_map_mgmt'
                  ? 'bg-[#E9A923] text-[#20252B] font-bold shadow-xs'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <MapPin className={`w-4 h-4 shrink-0 ${activeModule === 'india_map_mgmt' ? 'text-[#20252B]' : 'text-emerald-400'}`} />
                <span className="truncate">India Map Manager</span>
              </div>
              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded shrink-0 ${
                activeModule === 'india_map_mgmt'
                  ? 'bg-[#20252B] text-[#F6C65B]'
                  : 'bg-neutral-800 text-emerald-300'
              }`}>
                {publishedIndiaMapCount}/{indiaMapEntries.length}
              </span>
            </button>

            {/* Module 1: Invoice Management */}
            <button
              onClick={() => { setActiveModule('invoice_mgmt'); setSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                activeModule === 'invoice_mgmt'
                  ? 'bg-[#E9A923] text-[#20252B] font-bold shadow-xs'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <Receipt className={`w-4 h-4 shrink-0 ${activeModule === 'invoice_mgmt' ? 'text-[#20252B]' : 'text-emerald-400'}`} />
                <span className="truncate">Invoice Management</span>
              </div>
              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded shrink-0 ${
                activeModule === 'invoice_mgmt'
                  ? 'bg-[#20252B] text-[#F6C65B]'
                  : 'bg-neutral-800 text-neutral-300'
              }`}>
                {invoicesCount}
              </span>
            </button>

            {/* Module 2: Offer Letter Management */}
            <button
              onClick={() => { setActiveModule('offer_letter_mgmt'); setSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                activeModule === 'offer_letter_mgmt'
                  ? 'bg-[#E9A923] text-[#20252B] font-bold shadow-xs'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <FileCheck className={`w-4 h-4 shrink-0 ${activeModule === 'offer_letter_mgmt' ? 'text-[#20252B]' : 'text-emerald-400'}`} />
                <span className="truncate">Offer Letter Management</span>
              </div>
              <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded shrink-0 ${
                activeModule === 'offer_letter_mgmt'
                  ? 'bg-[#20252B] text-[#F6C65B]'
                  : 'bg-neutral-800 text-neutral-300'
              }`}>
                {offerLettersCount}
              </span>
            </button>

            {/* 3. Website Management */}
            <button
              onClick={() => { setActiveModule('website_mgmt'); setSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                activeModule === 'website_mgmt'
                  ? 'bg-[#E9A923] text-[#20252B] font-bold shadow-xs'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-[#E9A923]" />
                <span>3. Website Management</span>
              </div>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-300">CMS</span>
            </button>

            {/* 4. Recruitment & Enrolment */}
            <button
              onClick={() => { setActiveModule('recruitment_mgmt'); setSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                activeModule === 'recruitment_mgmt'
                  ? 'bg-[#E9A923] text-[#20252B] font-bold shadow-xs'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-4 h-4 text-[#E9A923]" />
                <span>4. Recruitment Pipeline</span>
              </div>
              {unreadApplicationsCount > 0 && (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500 text-black animate-pulse">
                  {unreadApplicationsCount}
                </span>
              )}
            </button>

            {/* 5. Project Management */}
            <button
              onClick={() => { setActiveModule('project_mgmt'); setSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                activeModule === 'project_mgmt'
                  ? 'bg-[#E9A923] text-[#20252B] font-bold shadow-xs'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-[#E9A923]" />
                <span>5. Project Management</span>
              </div>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-300">{projects.length}</span>
            </button>

            {/* 6. Company Management */}
            <button
              onClick={() => { setActiveModule('company_mgmt'); setSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                activeModule === 'company_mgmt'
                  ? 'bg-[#E9A923] text-[#20252B] font-bold shadow-xs'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Building className="w-4 h-4 text-[#E9A923]" />
                <span>6. Company Management</span>
              </div>
            </button>

            {/* 7. Reports & Analytics */}
            <button
              onClick={() => { setActiveModule('reports_mgmt'); setSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                activeModule === 'reports_mgmt'
                  ? 'bg-[#E9A923] text-[#20252B] font-bold shadow-xs'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <BarChart3 className="w-4 h-4 text-[#E9A923]" />
                <span>7. Reports & Analytics</span>
              </div>
            </button>

            {/* 8. Settings & Security */}
            <button
              onClick={() => { setActiveModule('settings_mgmt'); setSidebarOpen(false); }}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors ${
                activeModule === 'settings_mgmt'
                  ? 'bg-[#E9A923] text-[#20252B] font-bold shadow-xs'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Settings className="w-4 h-4 text-[#E9A923]" />
                <span>8. Settings & Security</span>
              </div>
            </button>

          </nav>
        </div>

        {/* Sidebar Bottom Controls */}
        <div className="p-4 border-t border-neutral-800 dark:border-slate-800 space-y-2">
          <button
            onClick={onNavigateHome}
            className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold text-neutral-300 hover:text-white bg-neutral-800 dark:bg-slate-800 hover:bg-neutral-700 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-[#E9A923]" />
            <span>View Public Website</span>
          </button>

          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold text-neutral-400 hover:text-red-400 hover:bg-red-950/40 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out ERP</span>
          </button>
        </div>
      </aside>

      {/* MAIN VIEWPORT */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        {/* Top Header Bar */}
        <header className="bg-white dark:bg-[#131B2B] border-b border-neutral-200 dark:border-slate-800 px-6 py-3.5 flex items-center justify-between sticky top-0 z-30 shadow-2xs transition-colors">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-1.5 md:hidden text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white rounded-md"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400">
                Flash Solar Technology Projects Private Limited (OPC)
              </span>
              <h1 className="font-outfit font-extrabold text-xl text-[#20252B] dark:text-slate-50 leading-none">
                {activeModule === 'overview' && 'Executive Operations Dashboard'}
                {activeModule === 'employee_mgmt' && `Employee Management · ${employeeSubSections.find(s => s.key === employeeSubSection)?.label}`}
                {activeModule === 'homepage_mgmt' && 'Homepage Management Control Center'}
                {activeModule === 'india_map_mgmt' && 'India Map Manager · Homepage Presence Control'}
                {activeModule === 'invoice_mgmt' && 'Invoice Management · Corporate Billing & Tax Invoices'}
                {activeModule === 'offer_letter_mgmt' && 'Offer Letter Management · Confidential HR Documents'}
                {activeModule === 'website_mgmt' && 'Website Management & CMS Engine'}
                {activeModule === 'visitor_analytics' && 'Lead Management & Analytics'}
                {activeModule === 'recruitment_mgmt' && 'Talent Recruitment & Enrolment Pipeline'}
                {activeModule === 'project_mgmt' && 'Turnkey Solar EPC Project Management'}
                {activeModule === 'company_mgmt' && 'Company Governance & Statutory Policies'}
                {activeModule === 'reports_mgmt' && 'Management Reports & Statutory Registers'}
                {activeModule === 'settings_mgmt' && 'System Settings, Permissions & Audit Trail'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveModule('visitor_analytics')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                activeModule === 'visitor_analytics'
                  ? 'bg-[#20252B] dark:bg-[#E9A923] text-[#F6C65B] dark:text-[#20252B] border-[#E9A923] shadow-xs'
                  : 'bg-[#E9A923] hover:bg-[#F6C65B] text-[#20252B] border-[#E9A923] shadow-sm'
              }`}
              title="Open Lead Management & Analytics"
            >
              <BarChart3 className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Lead Management &amp; Analytics</span>
              <span className="sm:hidden">Leads</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeModule === 'visitor_analytics'
                  ? 'bg-[#E9A923] text-[#20252B] dark:bg-[#20252B] dark:text-[#F6C65B]'
                  : 'bg-[#20252B] text-white'
              }`}>
                {unreadNewLeadsCount > 0 ? `${unreadNewLeadsCount} New` : totalLeadsCount}
              </span>
            </button>
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-[#FFF9EB] dark:bg-[#E9A923]/10 border border-[#E9A923]/40 rounded-lg text-xs font-semibold text-[#20252B] dark:text-[#F6C65B]">
              <span className="w-2 h-2 rounded-full bg-[#236B48] dark:bg-emerald-400" />
              <span>Solar EPC Production Mode</span>
            </div>
            <ThemeToggle />
          </div>
        </header>

        {/* Content Body */}
        <main className="p-4 sm:p-6 lg:p-8 space-y-6">

          {/* ======================================================== */}
          {/* 1. EXECUTIVE DASHBOARD OVERVIEW */}
          {/* ======================================================== */}
          {activeModule === 'overview' && (
            <div className="space-y-6">
              {/* Highlighted Spotlight Card: Lead Management & Analytics */}
              <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-[#20252B] via-[#262E38] to-[#1A2438] text-white border-2 border-[#E9A923]/70 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-[#E9A923]/20 border border-[#E9A923]/50 text-[#F6C65B] text-[10px] font-extrabold uppercase tracking-wider">
                      Featured CRM Module
                    </span>
                    {unreadNewLeadsCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-bold">
                        {unreadNewLeadsCount} New Enquir{unreadNewLeadsCount === 1 ? 'y' : 'ies'} Waiting
                      </span>
                    )}
                  </div>
                  <h2 className="font-outfit font-extrabold text-lg sm:text-xl text-white">
                    Lead Management &amp; Analytics
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
                      <div className="font-outfit font-extrabold text-lg text-white leading-none">{totalLeadsCount}</div>
                      <div className="text-[10px] text-neutral-400 mt-1">Total</div>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-[#E9A923]/15 border border-[#E9A923]/40">
                      <div className="font-outfit font-extrabold text-lg text-[#F6C65B] leading-none">{followUpLeadsCount}</div>
                      <div className="text-[10px] text-[#F6C65B]/80 mt-1">Follow-Up</div>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30">
                      <div className="font-outfit font-extrabold text-lg text-emerald-300 leading-none">{convertedLeadsCount}</div>
                      <div className="text-[10px] text-emerald-200/80 mt-1">Converted</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveModule('visitor_analytics')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#E9A923] hover:bg-[#F6C65B] text-[#20252B] font-extrabold text-xs uppercase tracking-wider shadow-md transition-all cursor-pointer"
                  >
                    <span>Open Leads &amp; Analytics</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Stat Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-5 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm">
                  <span className="text-[11px] font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wider block">Total Active Staff</span>
                  <span className="font-outfit font-extrabold text-3xl text-[#20252B] dark:text-slate-50 mt-1 block tabular-nums">{employees.length}</span>
                  <span className="text-[10px] text-[#236B48] dark:text-emerald-400 font-semibold">100% Verified Personnel</span>
                </div>

                <div className="p-5 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm">
                  <span className="text-[11px] font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wider block">Pending Applications</span>
                  <span className="font-outfit font-extrabold text-3xl text-amber-700 dark:text-amber-400 mt-1 block tabular-nums">{pendingApplicationsCount}</span>
                  <span className="text-[10px] text-neutral-500 dark:text-slate-400">Ready for review & enrolment</span>
                </div>

                <div className="p-5 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm">
                  <span className="text-[11px] font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wider block">Flagship Solar Sites</span>
                  <span className="font-outfit font-extrabold text-3xl text-[#20252B] dark:text-slate-50 mt-1 block tabular-nums">{projects.length}</span>
                  <span className="text-[10px] text-neutral-500 dark:text-slate-400">16.5+ MWp Turnkey EPC</span>
                </div>

                <div className="p-5 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm">
                  <span className="text-[11px] font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wider block">Safe Man-Hours</span>
                  <span className="font-outfit font-extrabold text-3xl text-[#236B48] dark:text-emerald-400 mt-1 block tabular-nums">1.25M+</span>
                  <span className="text-[10px] text-neutral-500 dark:text-slate-400">Zero rooftop accident record</span>
                </div>
              </div>

              {/* Action Banner for Unread Pending Tasks */}
              {(unreadApplicationsCount > 0 || unreadCorrectionsCount > 0 || unreadAdvancesCount > 0 || unreadLeavesCount > 0) && (
                <div className="p-5 bg-[#FFF9EB] dark:bg-[#E9A923]/10 border border-[#E9A923]/50 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#E9A923] text-[#20252B] flex items-center justify-center font-bold shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-outfit font-bold text-sm text-[#20252B] dark:text-slate-50">
                        Pending Operational Approvals & Actions
                      </h4>
                      <p className="text-xs text-neutral-600 dark:text-slate-300 mt-0.5">
                        {[
                          unreadApplicationsCount > 0 ? `${unreadApplicationsCount} New Application${unreadApplicationsCount === 1 ? '' : 's'} awaiting review` : null,
                          unreadCorrectionsCount > 0 ? `${unreadCorrectionsCount} Attendance Correction${unreadCorrectionsCount === 1 ? '' : 's'}` : null,
                          unreadAdvancesCount > 0 ? `${unreadAdvancesCount} Advance Request${unreadAdvancesCount === 1 ? '' : 's'}` : null,
                          unreadLeavesCount > 0 ? `${unreadLeavesCount} Leave Request${unreadLeavesCount === 1 ? '' : 's'}` : null
                        ].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {unreadApplicationsCount > 0 && (
                      <button
                        type="button"
                        onClick={() => { setActiveModule('employee_mgmt'); setEmployeeSubSection('4.1_registration'); }}
                        className="px-3.5 py-2 text-xs font-bold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm cursor-pointer"
                      >
                        Review New Applicants
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={markAllPendingNotifsSeen}
                      className="px-3 py-2 text-xs font-semibold text-neutral-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-neutral-100 dark:hover:bg-slate-700 border border-neutral-300 dark:border-slate-700 rounded-lg cursor-pointer"
                    >
                      Mark Checked
                    </button>
                  </div>
                </div>
              )}

              {/* 2-Column: Active Projects & Recent Audits */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-[#131B2B] p-6 rounded-2xl border border-neutral-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-slate-50">Active Solar Project Sites</h3>
                    <button onClick={() => setActiveModule('project_mgmt')} className="text-xs font-semibold text-[#E9A923] hover:underline">View All ({projects.length})</button>
                  </div>
                  <div className="space-y-2.5">
                    {projects.slice(0, 4).map((p) => (
                      <div key={p.id} className="p-3 rounded-lg bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700/70 text-xs flex justify-between items-center">
                        <div>
                          <strong className="text-neutral-900 dark:text-slate-100 block">{p.title}</strong>
                          <span className="text-neutral-500 dark:text-slate-400 text-[11px]">{p.client} · {p.location}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300">{p.capacity}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#131B2B] p-6 rounded-2xl border border-neutral-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-slate-50">System Audit Trail</h3>
                    <span className="text-xs text-neutral-400 dark:text-slate-500 font-mono">Immutable</span>
                  </div>
                  <div className="space-y-2.5">
                    {auditLogs.slice(0, 4).map((log) => (
                      <div key={log.id} className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg text-xs space-y-0.5">
                        <div className="flex justify-between font-semibold text-neutral-900 dark:text-slate-100">
                          <span>{log.action}</span>
                          <span className="text-[10px] text-neutral-400 dark:text-slate-500 font-normal">{new Date(log.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <p className="text-[11px] text-neutral-600 dark:text-slate-400">{log.details}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* 2. EMPLOYEE MANAGEMENT (Expandable Subsections 4.1 - 4.15) */}
          {/* ======================================================== */}
          {activeModule === 'employee_mgmt' && (
            <div className="space-y-6">

              {/* Subsection 4.1: Employee Registration & Enrolment */}
              {employeeSubSection === '4.1_registration' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-slate-800">
                    <div>
                      <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                        4.1 Newly Registered Applicants & Talent Enrolment
                      </h3>
                      <p className="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
                        Inspect candidates who submitted applications via the public registration form. Review details and initiate the official Enrolment workflow.
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-neutral-50 dark:bg-[#1A2438] border-b border-neutral-200 dark:border-slate-800 text-neutral-500 dark:text-slate-400 uppercase font-semibold">
                        <tr>
                          <th className="px-4 py-3">App #</th>
                          <th className="px-4 py-3">Candidate & Father</th>
                          <th className="px-4 py-3">Contact</th>
                          <th className="px-4 py-3">Preferred Position</th>
                          <th className="px-4 py-3">Experience</th>
                          <th className="px-4 py-3">Expected Salary</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 dark:divide-slate-800">
                        {applications.map((app) => (
                          <tr key={app.id} className="hover:bg-neutral-50 dark:hover:bg-slate-800/50 transition-colors">
                            <td className="px-4 py-3 font-mono font-bold text-[#20252B] dark:text-slate-100">{app.application_number}</td>
                            <td className="px-4 py-3 font-semibold text-neutral-900 dark:text-slate-100">
                              {app.full_name}
                              <span className="block text-[11px] text-neutral-500 dark:text-slate-400 font-normal">S/O {app.father_name}</span>
                            </td>
                            <td className="px-4 py-3 text-neutral-700 dark:text-slate-300">
                              <div>{app.phone}</div>
                              <div className="text-neutral-500 dark:text-slate-400 text-[11px]">{app.email}</div>
                            </td>
                            <td className="px-4 py-3 font-semibold text-neutral-800 dark:text-slate-200">{app.preferred_position}</td>
                            <td className="px-4 py-3 text-neutral-600 dark:text-slate-300">{app.years_of_experience} Yrs</td>
                            <td className="px-4 py-3 font-semibold text-neutral-800 dark:text-slate-200">₹{app.expected_salary.toLocaleString()}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                app.status === 'Approved' ? 'bg-green-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300' :
                                app.status === 'Joined' ? 'bg-neutral-200 dark:bg-slate-800 text-neutral-800 dark:text-slate-300' :
                                app.status === 'Interview Scheduled' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300' :
                                'bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-300'
                              }`}>
                                {app.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right space-x-2">
                              <button
                                onClick={() => setSelectedApplication(app)}
                                className="text-xs font-semibold text-[#E9A923] hover:underline"
                              >
                                Review
                              </button>
                              {app.status !== 'Joined' && (
                                <button
                                  onClick={() => setEnrollingApp(app)}
                                  className="text-xs font-bold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] px-2.5 py-1 rounded"
                                >
                                  Enrol
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Subsection 4.2: Employee Applications & Approval */}
              {employeeSubSection === '4.2_applications' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-slate-800">
                    <div>
                      <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                        4.2 Employee Applications & Approval Pipeline
                      </h3>
                      <p className="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
                        Lifecycle stages: Submitted &rarr; Under Review &rarr; Shortlisted &rarr; Interview Scheduled &rarr; Approved &rarr; Joined.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {applications.map((app) => (
                      <div key={app.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/70 space-y-3 text-xs shadow-2xs flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-mono text-xs font-bold text-[#20252B] dark:text-[#F6C65B] bg-[#FFF9EB] dark:bg-[#E9A923]/15 px-2 py-0.5 rounded border border-[#E9A923]/30">
                              {app.application_number}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              app.status === 'Approved' ? 'bg-green-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300' :
                              app.status === 'Joined' ? 'bg-neutral-100 dark:bg-slate-800 text-neutral-800 dark:text-slate-300' :
                              app.status === 'Interview Scheduled' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300' :
                              'bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-300'
                            }`}>
                              {app.status}
                            </span>
                          </div>

                          <h4 className="font-outfit font-bold text-sm text-[#20252B] dark:text-slate-50">{app.full_name}</h4>
                          <div className="text-neutral-500 dark:text-slate-400 text-[11px] mt-0.5">Position: <strong className="text-neutral-800 dark:text-slate-200">{app.preferred_position}</strong></div>
                          <div className="text-neutral-500 dark:text-slate-400 text-[11px]">Experience: {app.years_of_experience} Years · Expected: ₹{app.expected_salary.toLocaleString()}</div>
                          
                          {app.internal_remarks && (
                            <div className="mt-2 p-2 bg-neutral-50 dark:bg-[#131B2B] rounded text-[11px] text-neutral-600 dark:text-slate-300 border border-neutral-200/60 dark:border-slate-700">
                              <em>"{app.internal_remarks}"</em>
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-neutral-100 dark:border-slate-700/70 flex items-center justify-between gap-2">
                          <button
                            onClick={() => setSelectedApplication(app)}
                            className="text-xs font-semibold text-neutral-700 dark:text-slate-300 hover:text-black dark:hover:text-white"
                          >
                            Dossier & Remarks
                          </button>

                          {app.status === 'Joined' ? (
                            <span className="text-[10px] font-bold text-neutral-500 dark:text-slate-400 font-mono">Enrolled: {app.enrolled_employee_id}</span>
                          ) : (
                            <button
                              onClick={() => setEnrollingApp(app)}
                              className="text-xs font-bold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] px-3 py-1.5 rounded-lg shadow-2xs"
                            >
                              Enrol Staff
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Subsection 4.3: All Employees Directory */}
              {employeeSubSection === '4.3_all_employees' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-slate-800">
                    <div>
                      <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                        4.3 All Enrolled Employees Directory
                      </h3>
                      <p className="text-xs text-neutral-600 dark:text-slate-400 mt-0.5">
                        Active staff roster with verified IDs, assigned departments, designations, joining dates, and employment statuses.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <input
                        type="text"
                        placeholder="Search ID, Name, Dept..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="px-3.5 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 w-48 sm:w-56 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500"
                      />
                      <ExportButtons
                        report={buildEmployeeDirectoryReport(
                          employees.filter(
                            e =>
                              e.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                              e.employee_id.toLowerCase().includes(searchTerm.toLowerCase())
                          ),
                          searchTerm.trim() ? `Search: "${searchTerm.trim()}"` : 'All Enrolled Employees'
                        )}
                        onToast={showToast}
                        size="sm"
                      />
                      <button
                        onClick={() => setShowAddEmployeeModal(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Direct Add Staff</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-neutral-50 dark:bg-[#1A2438] border-b border-neutral-200 dark:border-slate-800 text-neutral-500 dark:text-slate-400 uppercase font-semibold">
                        <tr>
                          <th className="px-4 py-3">Employee ID</th>
                          <th className="px-4 py-3">Name & Contact</th>
                          <th className="px-4 py-3">Department</th>
                          <th className="px-4 py-3">Designation</th>
                          <th className="px-4 py-3">Location</th>
                          <th className="px-4 py-3">Joining Date</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 dark:divide-slate-800">
                        {employees
                          .filter(e => e.full_name.toLowerCase().includes(searchTerm.toLowerCase()) || e.employee_id.toLowerCase().includes(searchTerm.toLowerCase()))
                          .map((emp) => (
                            <tr key={emp.id} className="hover:bg-neutral-50 dark:hover:bg-slate-800/50 transition-colors">
                              <td className="px-4 py-3 font-mono font-bold text-[#20252B] dark:text-slate-100">{emp.employee_id}</td>
                              <td className="px-4 py-3 font-semibold text-neutral-900 dark:text-slate-100">
                                {emp.full_name}
                                <span className="block text-[11px] text-neutral-500 dark:text-slate-400 font-normal">{emp.phone} · {emp.email}</span>
                              </td>
                              <td className="px-4 py-3 text-neutral-700 dark:text-slate-300">{emp.department_id}</td>
                              <td className="px-4 py-3 text-neutral-700 dark:text-slate-300">{emp.designation_id}</td>
                              <td className="px-4 py-3 text-neutral-600 dark:text-slate-300">{emp.work_location}</td>
                              <td className="px-4 py-3 text-neutral-500 dark:text-slate-400">{emp.joining_date}</td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  emp.employment_status === 'Active' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' : 'bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-slate-300'
                                }`}>
                                  {emp.employment_status}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="inline-flex items-center gap-1.5 justify-end">
                                  <button
                                    onClick={() => setEditingEmployee(emp)}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-900 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 dark:hover:bg-amber-900/60 px-2.5 py-1 rounded-md transition-colors"
                                    title="Edit employee details"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>

                                  <button
                                    onClick={() => setSelectedEmployee(emp)}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-neutral-700 dark:text-slate-200 bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 px-2.5 py-1 rounded-md transition-colors"
                                    title="View full dossier"
                                  >
                                    <Eye className="w-3 h-3" />
                                    <span>View</span>
                                  </button>

                                  <button
                                    onClick={() => setDeletingEmployee(emp)}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 px-2 py-1 rounded-md transition-colors"
                                    title="Delete or Archive employee"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Subsection 4.4: Personal & Family Details */}
              {employeeSubSection === '4.4_personal' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
                    <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                      4.4 Personal Information, Emergency Contacts & Family Details
                    </h3>
                    <p className="text-xs text-neutral-600 dark:text-slate-400">
                      Emergency contact records, blood groups, residential addresses, and statutory Aadhaar/PAN registrations.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {employees.map(emp => (
                      <div key={emp.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-[#1A2438]/70 space-y-3 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-[#20252B] dark:text-slate-100 bg-white dark:bg-[#131B2B] px-2 py-0.5 rounded border border-neutral-200 dark:border-slate-700">
                            {emp.employee_id}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-neutral-900 dark:text-slate-100">{emp.full_name}</span>
                            <button
                              onClick={() => setEditingEmployee(emp)}
                              className="p-1 text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-amber-200 bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 dark:hover:bg-amber-900/60 rounded transition-colors"
                              title="Edit personal details"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => setDeletingEmployee(emp)}
                              className="p-1 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 rounded transition-colors"
                              title="Delete employee"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-neutral-600 dark:text-slate-300">
                          <div>Father: <strong className="text-neutral-900 dark:text-slate-100">{emp.father_name}</strong></div>
                          <div>DOB: <strong className="text-neutral-900 dark:text-slate-100">{emp.dob}</strong></div>
                          <div>Phone: <strong className="text-neutral-900 dark:text-slate-100">{emp.phone}</strong></div>
                          <div>Emergency: <strong className="text-neutral-900 dark:text-slate-100">{emp.emergency_contact_name} ({emp.emergency_contact_phone})</strong></div>
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-slate-400 pt-1 border-t border-neutral-200 dark:border-slate-700">
                          Current Address: {emp.current_address}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Subsection 4.5: Education & Previous Experience */}
              {employeeSubSection === '4.5_education' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
                    <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                      4.5 Academic Qualifications & Previous Work Experience
                    </h3>
                    <p className="text-xs text-neutral-600 dark:text-slate-400">
                      Previous company tenures kept completely distinct and separate from Flash Solar Technology Projects service records.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {employees.map(emp => (
                      <div key={emp.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 space-y-2 text-xs">
                        <div className="flex justify-between items-center">
                          <h4 className="font-bold text-neutral-900 dark:text-slate-100">{emp.full_name} ({emp.employee_id})</h4>
                          <span className="text-neutral-500 dark:text-slate-400">Past Experience: <strong className="text-neutral-900 dark:text-slate-100">{emp.past_experience_years} Years</strong></span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-neutral-600 dark:text-slate-300">
                          <div className="p-2.5 rounded bg-neutral-50 dark:bg-[#131B2B] border border-neutral-100 dark:border-slate-700/70">
                            <span className="font-semibold text-neutral-800 dark:text-slate-200 block mb-1">Academic Degree / Institution:</span>
                            {emp.education_details.map((edu, idx) => (
                              <div key={idx}>{edu.degree} · {edu.institution} ({edu.passing_year})</div>
                            ))}
                          </div>
                          <div className="p-2.5 rounded bg-neutral-50 dark:bg-[#131B2B] border border-neutral-100 dark:border-slate-700/70">
                            <span className="font-semibold text-neutral-800 dark:text-slate-200 block mb-1">Previous Employer / Role:</span>
                            <div>{emp.previous_company || 'Previous Solar EPC Enterprise'}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Subsection 4.6: Attendance Management */}
              {employeeSubSection === '4.6_attendance' && (() => {
                const q = attendanceSearch.trim().toLowerCase();
                const filteredAttendance = q
                  ? attendance.filter(
                      (a) =>
                        a.employee_name.toLowerCase().includes(q) ||
                        a.employee_id.toLowerCase().includes(q) ||
                        (a.attendance_date || a.date || '').toLowerCase().includes(q) ||
                        (a.site_location || '').toLowerCase().includes(q)
                    )
                  : attendance;

                const activeSessionsCount = attendance.filter((a) => a.attendance_status === 'ACTIVE').length;
                const gpsVerifiedCount = attendance.filter(
                  (a) => typeof a.punch_in_latitude === 'number' && typeof a.punch_in_longitude === 'number'
                ).length;

                const formatAttTime = (iso?: string, fallback?: string) => {
                  if (iso) {
                    const ms = Date.parse(iso);
                    if (Number.isFinite(ms)) {
                      return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    }
                  }
                  return fallback || '—';
                };

                return (
                  <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-5 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-slate-800">
                      <div>
                        <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                          4.6 Attendance Management &amp; GPS Location Verification
                        </h3>
                        <p className="text-xs text-neutral-600 dark:text-slate-400">
                          Monitor employee punch-in/out times, total working hours, GPS coordinates, accuracy metrics, and interactive site map pins.
                        </p>
                      </div>
                      <ExportButtons
                        report={buildAttendanceReport(
                          filteredAttendance,
                          q ? `Search: "${attendanceSearch.trim()}"` : 'All Attendance Logs'
                        )}
                        onToast={showToast}
                        size="sm"
                      />
                    </div>

                    {/* Summary Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700/70">
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-neutral-500 dark:text-slate-400 block">
                          Total Logs
                        </span>
                        <strong className="font-outfit font-extrabold text-xl text-[#20252B] dark:text-slate-50 mt-0.5 block">
                          {attendance.length}
                        </strong>
                      </div>
                      <div className="p-3.5 rounded-xl bg-[#FFF9EB] dark:bg-[#E9A923]/10 border border-[#E9A923]/40">
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-amber-900 dark:text-amber-300 block">
                          Active Work Sessions
                        </span>
                        <strong className="font-outfit font-extrabold text-xl text-[#20252B] dark:text-[#F6C65B] mt-0.5 block">
                          {activeSessionsCount}
                        </strong>
                      </div>
                      <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-[#236B48] dark:text-emerald-300 block">
                          GPS Verified Punches
                        </span>
                        <strong className="font-outfit font-extrabold text-xl text-[#236B48] dark:text-emerald-400 mt-0.5 block">
                          {gpsVerifiedCount}
                        </strong>
                      </div>
                      <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-700/70">
                        <span className="text-[10px] uppercase tracking-wider font-semibold text-neutral-500 dark:text-slate-400 block">
                          Pending Corrections
                        </span>
                        <strong className="font-outfit font-extrabold text-xl text-neutral-900 dark:text-slate-50 mt-0.5 block">
                          {pendingCorrectionsCount}
                        </strong>
                      </div>
                    </div>

                    {/* Search Filter */}
                    <div className="relative">
                      <Search className="w-4 h-4 text-neutral-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={attendanceSearch}
                        onChange={(e) => setAttendanceSearch(e.target.value)}
                        placeholder="Search by employee name, ID (e.g. FSTP-EMP-101), date (YYYY-MM-DD), or site..."
                        className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 border border-neutral-200 dark:border-slate-700 focus:outline-none focus:border-[#E9A923]"
                      />
                    </div>

                    {/* Correction Requests Queue */}
                    {correctionRequests.filter(c => c.status === 'Pending').length > 0 && (
                      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-3 text-xs">
                        <span className="font-bold text-amber-900 dark:text-amber-300 block">Pending Attendance Correction Requests:</span>
                        <div className="space-y-2">
                          {correctionRequests.filter(c => c.status === 'Pending').map(cr => (
                            <div key={cr.id} className="p-3 bg-white dark:bg-[#131B2B] rounded-lg border border-amber-200 dark:border-amber-800/50 flex justify-between items-center gap-3">
                              <div>
                                <strong className="text-neutral-900 dark:text-slate-100">{cr.employee_name} ({cr.date})</strong>
                                <p className="text-neutral-600 dark:text-slate-300 text-[11px] mt-0.5">Reason: {cr.reason}</p>
                              </div>
                              <div className="flex gap-2 shrink-0">
                                <button
                                  onClick={() => db.reviewCorrection(cr.id, 'Approved', 'Approved by Manager', managerName)}
                                  className="px-3 py-1 text-xs font-bold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => db.reviewCorrection(cr.id, 'Rejected', 'Reason insufficient', managerName)}
                                  className="px-3 py-1 text-xs text-neutral-600 dark:text-slate-300 bg-neutral-100 dark:bg-slate-800 rounded hover:bg-neutral-200 dark:hover:bg-slate-700"
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Attendance Log Table */}
                    <div className="overflow-x-auto border border-neutral-200 dark:border-slate-800 rounded-xl">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-neutral-50 dark:bg-[#1A2438] border-b border-neutral-200 dark:border-slate-800 text-neutral-500 dark:text-slate-400 uppercase font-semibold">
                          <tr>
                            <th className="px-4 py-3">Employee &amp; ID</th>
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3">Punch In / Out</th>
                            <th className="px-4 py-3">Working Hours</th>
                            <th className="px-4 py-3">Punch-In GPS</th>
                            <th className="px-4 py-3">Punch-Out GPS</th>
                            <th className="px-4 py-3">Accuracy &amp; Verification</th>
                            <th className="px-4 py-3 text-right">Map Locations</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100 dark:divide-slate-800">
                          {filteredAttendance.slice(0, 50).map((a) => {
                            const hasInGps =
                              typeof a.punch_in_latitude === 'number' &&
                              typeof a.punch_in_longitude === 'number';
                            const hasOutGps =
                              typeof a.punch_out_latitude === 'number' &&
                              typeof a.punch_out_longitude === 'number';
                            const verificationStatus =
                              a.location_verification_status ||
                              (hasInGps ? 'Verified GPS' : 'Unverified');

                            return (
                              <tr key={a.id} className="hover:bg-neutral-50/80 dark:hover:bg-slate-800/50 align-top">
                                <td className="px-4 py-3">
                                  <div className="font-semibold text-neutral-900 dark:text-slate-100">{a.employee_name}</div>
                                  <div className="font-mono text-[11px] text-neutral-500 dark:text-slate-400">{a.employee_id}</div>
                                  <div className="text-[10px] text-neutral-400 dark:text-slate-500 mt-0.5 truncate max-w-[180px]">
                                    {a.site_location}
                                  </div>
                                </td>
                                <td className="px-4 py-3 font-mono whitespace-nowrap text-neutral-800 dark:text-slate-200">
                                  {a.attendance_date || a.date}
                                </td>
                                <td className="px-4 py-3 font-mono whitespace-nowrap">
                                  <div>
                                    <span className="text-[10px] text-neutral-400 dark:text-slate-500">IN: </span>
                                    <span className="text-neutral-900 dark:text-slate-100 font-semibold">
                                      {formatAttTime(a.punch_in_time, a.check_in)}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-[10px] text-neutral-400 dark:text-slate-500">OUT: </span>
                                    <span className="text-neutral-700 dark:text-slate-300">
                                      {a.punch_out_time || a.check_out
                                        ? formatAttTime(a.punch_out_time, a.check_out)
                                        : '—'}
                                    </span>
                                  </div>
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <div className="font-bold tabular-nums text-neutral-900 dark:text-slate-100">{a.work_hours} hrs</div>
                                  <span
                                    className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                      a.attendance_status === 'COMPLETED' || a.status === 'Present'
                                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300'
                                        : a.attendance_status === 'ACTIVE'
                                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300'
                                          : 'bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-slate-300'
                                    }`}
                                  >
                                    {a.attendance_status || a.status}
                                  </span>
                                </td>
                                <td className="px-4 py-3 font-mono text-[11px] text-neutral-700 dark:text-slate-300 whitespace-nowrap">
                                  {hasInGps ? (
                                    <a
                                      href={buildGoogleMapsDirectionsUrl(
                                        a.punch_in_latitude as number,
                                        a.punch_in_longitude as number
                                      )}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[#236B48] dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                                    >
                                      <span>{formatCoordinates(a.punch_in_latitude, a.punch_in_longitude)}</span>
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </a>
                                  ) : (
                                    <span className="text-neutral-400 dark:text-slate-500">No GPS</span>
                                  )}
                                </td>
                                <td className="px-4 py-3 font-mono text-[11px] text-neutral-700 dark:text-slate-300 whitespace-nowrap">
                                  {hasOutGps ? (
                                    <a
                                      href={buildGoogleMapsDirectionsUrl(
                                        a.punch_out_latitude as number,
                                        a.punch_out_longitude as number
                                      )}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-amber-900 dark:text-amber-400 hover:underline inline-flex items-center gap-1"
                                    >
                                      <span>{formatCoordinates(a.punch_out_latitude, a.punch_out_longitude)}</span>
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </a>
                                  ) : (
                                    <span className="text-neutral-400 dark:text-slate-500">
                                      {a.attendance_status === 'ACTIVE' ? 'Pending Punch Out' : 'No GPS'}
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                                      verificationStatus === 'High Accuracy GPS' || verificationStatus === 'Verified GPS'
                                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300'
                                        : verificationStatus === 'Low Accuracy GPS'
                                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300'
                                          : 'bg-neutral-100 dark:bg-slate-800 text-neutral-600 dark:text-slate-400'
                                    }`}
                                  >
                                    {verificationStatus}
                                  </span>
                                  <div className="text-[10px] text-neutral-500 dark:text-slate-400 font-mono mt-1">
                                    In: {typeof a.punch_in_accuracy === 'number' ? `±${a.punch_in_accuracy}m` : '—'}
                                    {typeof a.punch_out_accuracy === 'number' ? ` · Out: ±${a.punch_out_accuracy}m` : ''}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-right whitespace-nowrap">
                                  <div className="inline-flex flex-col sm:flex-row gap-1.5 justify-end">
                                    <button
                                      type="button"
                                      disabled={!hasInGps}
                                      onClick={() =>
                                        setLocationModalState({ record: a, focusEvent: 'PUNCH_IN' })
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#236B48] text-white hover:bg-[#1B5338] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                                    >
                                      <MapPin className="w-3 h-3" />
                                      <span>View Punch In Location</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!hasOutGps}
                                      onClick={() =>
                                        setLocationModalState({ record: a, focusEvent: 'PUNCH_OUT' })
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#E9A923] text-[#20252B] hover:bg-[#F6C65B] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                                    >
                                      <MapPin className="w-3 h-3" />
                                      <span>View Punch Out Location</span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      {filteredAttendance.length === 0 && (
                        <div className="p-6 text-center text-xs text-neutral-500 dark:text-slate-400">
                          No attendance logs match your search filter.
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Subsection 4.7: Salary & Payroll */}
              {employeeSubSection === '4.7_payroll' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-slate-800">
                    <div>
                      <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                        4.7 Monthly Salary & Payroll Processing Engine
                      </h3>
                      <p className="text-xs text-neutral-600 dark:text-slate-400">
                        Attendance-based payable days, earnings breakdown, statutory PF/ESI deductions, advance recovery, and payslip generation.
                      </p>
                    </div>
                    <ExportButtons
                      report={buildPayrollReport(payslips)}
                      onToast={showToast}
                      size="sm"
                    />
                  </div>

                  <div className="space-y-3">
                    {payslips.map(ps => (
                      <div key={ps.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                        <div>
                          <div className="font-bold text-sm text-[#20252B] dark:text-slate-50">{ps.employee_name} ({ps.employee_id})</div>
                          <div className="text-neutral-500 dark:text-slate-400 mt-0.5">
                            Period: {ps.period_name ?? ps.month_year} · Gross: <strong className="text-neutral-900 dark:text-slate-100">₹{(ps.gross_salary ?? ps.gross_earnings).toLocaleString()}</strong> · Payable Days: <strong className="text-neutral-900 dark:text-slate-100">{ps.payable_days}</strong>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="text-right mr-1.5">
                            <span className="text-[10px] text-neutral-400 dark:text-slate-500 block uppercase">Net Payable</span>
                            <span className="font-bold text-sm text-[#236B48] dark:text-emerald-400">₹{ps.net_salary.toLocaleString()}</span>
                          </div>
                          <button
                            onClick={() => setPreviewPayslip(ps)}
                            className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-slate-700 bg-neutral-50 dark:bg-[#131B2B] text-neutral-800 dark:text-slate-200 hover:border-[#E9A923] font-semibold"
                          >
                            View Payslip
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const res = exportPayslipToPDF(ps, {
                                ...baseExportAuth,
                                allowed: session.managerDetails ? session.managerDetails.can_manage_payroll !== false : true
                              });
                              showToast(
                                res.ok
                                  ? `Downloaded official PDF payslip (${res.filename}).`
                                  : res.error || 'Unable to generate payslip PDF.'
                              );
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B] hover:opacity-90 font-bold"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>PDF</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Subsection 4.8: Advance & Loans */}
              {employeeSubSection === '4.8_advances' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="pb-4 border-b border-neutral-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                        4.8 Salary Advances & Employee Loan Ledger
                      </h3>
                      <p className="text-xs text-neutral-600 dark:text-slate-400">
                        Recovered directly through payroll cycles with programmatic safeguards against double deduction.
                      </p>
                    </div>
                    <ExportButtons report={buildAdvancesReport()} onToast={showToast} size="sm" />
                  </div>

                  <div className="space-y-3">
                    {advances.map(adv => (
                      <div key={adv.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex justify-between items-center text-xs">
                        <div>
                          <strong className="text-neutral-900 dark:text-slate-100 block">{adv.employee_name} ({adv.employee_id})</strong>
                          <span className="text-neutral-500 dark:text-slate-400 text-[11px]">Sanctioned: ₹{adv.amount.toLocaleString()} · Outstanding: ₹{adv.outstanding_balance.toLocaleString()}</span>
                          <p className="text-neutral-600 dark:text-slate-300 text-[11px] mt-0.5">Reason: {adv.reason}</p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          adv.status === 'Active' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300' : 'bg-green-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300'
                        }`}>
                          {adv.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Subsection 4.9: Leave Management */}
              {employeeSubSection === '4.9_leaves' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="pb-4 border-b border-neutral-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                        4.9 Leave Applications, Balances & Approvals
                      </h3>
                      <p className="text-xs text-neutral-600 dark:text-slate-400">
                        Casual Leave (CL), Sick Leave (SL), and Earned Leave (EL) balances and holiday schedules.
                      </p>
                    </div>
                    <ExportButtons report={buildLeavesReport()} onToast={showToast} size="sm" />
                  </div>

                  <div className="space-y-3">
                    {leaveRequests.map(lr => (
                      <div key={lr.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex justify-between items-center text-xs">
                        <div>
                          <strong className="text-neutral-900 dark:text-slate-100 block">{lr.employee_name} ({lr.employee_id})</strong>
                          <span className="text-neutral-500 dark:text-slate-400 text-[11px]">{lr.leave_type} · {lr.start_date} to {lr.end_date} ({lr.days_count} Days)</span>
                          <p className="text-neutral-600 dark:text-slate-300 text-[11px] mt-0.5">Reason: {lr.reason}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            lr.status === 'Approved' ? 'bg-green-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300'
                          }`}>
                            {lr.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Subsection 4.10: Shift & Working Hours */}
              {employeeSubSection === '4.10_shifts' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
                    <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                      4.10 Shifts, Working Hours & Overtime Records
                    </h3>
                    <p className="text-xs text-neutral-600 dark:text-slate-400">
                      Different operating shifts for Corporate HQ (09:30 - 18:00) vs Industrial Solar Sites (08:30 - 17:30).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {shifts.map(sh => (
                      <div key={sh.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-[#1A2438]/70 space-y-2 text-xs">
                        <div className="flex justify-between items-center">
                          <strong className="text-neutral-900 dark:text-slate-100 font-outfit text-sm">{sh.name}</strong>
                          <span className="font-mono text-[#E9A923] bg-white dark:bg-[#131B2B] px-2 py-0.5 rounded border border-neutral-200 dark:border-slate-700">{sh.code || sh.name.slice(0, 4).toUpperCase()}</span>
                        </div>
                        <div className="text-neutral-600 dark:text-slate-300">Timings: {sh.start_time} to {sh.end_time}</div>
                        <div className="text-neutral-500 dark:text-slate-400 text-[11px]">Break: {sh.break_duration_minutes ?? sh.break_minutes} Minutes · Days: {(sh.working_days || ['Mon - Sat']).join(', ')}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Subsection 4.11: Experience & Tenure */}
              {employeeSubSection === '4.11_experience' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
                    <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                      4.11 Company Experience & Employment History
                    </h3>
                    <p className="text-xs text-neutral-600 dark:text-slate-400">
                      Calculated automatically using joining date. Promotions, transfers, and salary revisions recorded in permanent history.
                    </p>
                  </div>

                  <div className="space-y-4">
                    {employees.map(emp => {
                      const joining = new Date(emp.joining_date);
                      const now = new Date();
                      const diffMonths = (now.getFullYear() - joining.getFullYear()) * 12 + (now.getMonth() - joining.getMonth());
                      const years = Math.floor(diffMonths / 12);
                      const months = diffMonths % 12;
                      return (
                        <div key={emp.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 space-y-2 text-xs">
                          <div className="flex justify-between items-center">
                            <span className="font-bold text-neutral-900 dark:text-slate-100">{emp.full_name} ({emp.employee_id})</span>
                            <span className="font-bold text-[#236B48] dark:text-emerald-300 bg-green-50 dark:bg-emerald-950/60 px-2.5 py-1 rounded border border-green-200 dark:border-emerald-800/60">
                              Tenure: {years} Years, {months} Months
                            </span>
                          </div>
                          <div className="text-neutral-500 dark:text-slate-400 text-[11px]">Joined Flash Solar: {emp.joining_date}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Subsection 4.12: Documents & Certificates */}
              {employeeSubSection === '4.12_documents' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
                    <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                      4.12 Employee Documents & Verified Credentials
                    </h3>
                    <p className="text-xs text-neutral-600 dark:text-slate-400">
                      ID Proofs, Degree Certificates, Resumes, and Appointment Letters.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {employees.map(emp => (
                      <div key={emp.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50/50 dark:bg-[#1A2438]/70 space-y-2">
                        <strong className="text-neutral-900 dark:text-slate-100 block">{emp.full_name} ({emp.employee_id})</strong>
                        <div className="text-neutral-600 dark:text-slate-300 text-[11px]">
                          Documents on file: {emp.documents.length > 0 ? emp.documents.map(d => d.name).join(', ') : 'Verified upon Joining'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Subsection 4.13: Department & Designation */}
              {employeeSubSection === '4.13_departments' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
                    <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                      4.13 Departments, Designations & Staff Allocations
                    </h3>
                    <p className="text-xs text-neutral-600 dark:text-slate-400">
                      Manage dynamic organizational divisions and engineering hierarchy.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {departments.map(dept => (
                      <div key={dept.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 space-y-2 text-xs">
                        <div className="flex justify-between items-center">
                          <strong className="font-outfit font-bold text-sm text-neutral-900 dark:text-slate-100">{dept.name}</strong>
                          <span className="font-mono text-[#E9A923] bg-[#FFF9EB] dark:bg-[#E9A923]/15 px-2 py-0.5 rounded border border-[#E9A923]/30">{dept.code}</span>
                        </div>
                        <p className="text-neutral-600 dark:text-slate-300 text-[11px]">{dept.description}</p>
                        <div className="pt-2 border-t border-neutral-100 dark:border-slate-700/70 flex justify-between text-neutral-500 dark:text-slate-400">
                          <span>Head: <strong className="text-neutral-900 dark:text-slate-100">{dept.head_name}</strong></span>
                          <span>Staff: <strong className="text-neutral-900 dark:text-slate-100">{dept.employee_count}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Subsection 4.14: Employee Projects & Site Allocation */}
              {employeeSubSection === '4.14_projects_sites' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="pb-4 border-b border-neutral-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                        4.14 Industrial Solar Project Site Allocations
                      </h3>
                      <p className="text-xs text-neutral-600 dark:text-slate-400">
                        Assignments of engineers and site technicians across the 7 flagship industrial solar plants.
                      </p>
                    </div>
                    <ExportButtons report={buildSiteAllocationsReport()} onToast={showToast} size="sm" />
                  </div>

                  <div className="space-y-3">
                    {projectAssignments.map(pa => (
                      <div key={pa.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex justify-between items-center text-xs">
                        <div>
                          <strong className="text-neutral-900 dark:text-slate-100 block">{pa.project_title}</strong>
                          <span className="text-neutral-500 dark:text-slate-400 text-[11px]">{pa.employee_name} · Role: {pa.role_on_site}</span>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300">
                          {pa.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Subsection 4.15: Employee Reports */}
              {employeeSubSection === '4.15_reports' && (
                <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
                  <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
                    <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                      4.15 Downloadable Employee Reports & Registers
                    </h3>
                    <p className="text-xs text-neutral-600 dark:text-slate-400">
                      Export complete HR registers as formatted Microsoft Excel (.xlsx) workbooks or branded multi-page PDF (.pdf) reports.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                    <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col justify-between gap-3">
                      <div>
                        <strong className="font-bold text-neutral-900 dark:text-slate-100 block">Master Employee Directory</strong>
                        <p className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1">All personnel profiles, contact details, designations, and joining dates.</p>
                      </div>
                      <ExportButtons report={buildEmployeeDirectoryReport(employees)} onToast={showToast} size="xs" fullWidth />
                    </div>

                    <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col justify-between gap-3">
                      <div>
                        <strong className="font-bold text-neutral-900 dark:text-slate-100 block">Monthly Attendance Register</strong>
                        <p className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1">Day-by-day attendance punches, work hours, GPS coordinates, and site duty logs.</p>
                      </div>
                      <ExportButtons report={buildAttendanceReport(attendance)} onToast={showToast} size="xs" fullWidth />
                    </div>

                    <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col justify-between gap-3">
                      <div>
                        <strong className="font-bold text-neutral-900 dark:text-slate-100 block">Payroll & Salary Register</strong>
                        <p className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1">Gross earnings, PF/ESI deductions, advance repayments, and net pay.</p>
                      </div>
                      <ExportButtons report={buildPayrollReport(payslips)} onToast={showToast} size="xs" fullWidth />
                    </div>

                    <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col justify-between gap-3">
                      <div>
                        <strong className="font-bold text-neutral-900 dark:text-slate-100 block">Salary Advances & Loans</strong>
                        <p className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1">Sanctioned advances, outstanding recovery balances, and active statuses.</p>
                      </div>
                      <ExportButtons report={buildAdvancesReport()} onToast={showToast} size="xs" fullWidth />
                    </div>

                    <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col justify-between gap-3">
                      <div>
                        <strong className="font-bold text-neutral-900 dark:text-slate-100 block">Leave Applications Register</strong>
                        <p className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1">Casual, sick, and earned leave requests with dates and approval status.</p>
                      </div>
                      <ExportButtons report={buildLeavesReport()} onToast={showToast} size="xs" fullWidth />
                    </div>

                    <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col justify-between gap-3">
                      <div>
                        <strong className="font-bold text-neutral-900 dark:text-slate-100 block">Site Staff Allocations</strong>
                        <p className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1">Engineers and technicians allocated across active industrial solar plants.</p>
                      </div>
                      <ExportButtons report={buildSiteAllocationsReport()} onToast={showToast} size="xs" fullWidth />
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* ======================================================== */}
          {/* 2.5 HOMEPAGE MANAGEMENT CONTROL CENTER */}
          {/* ======================================================== */}
          {activeModule === 'homepage_mgmt' && (
            <HomepageManager
              managerName={managerName}
              onPreviewLive={onNavigateHome}
            />
          )}

          {/* ======================================================== */}
          {/* INDEPENDENT INDIA MAP MANAGER                            */}
          {/* ======================================================== */}
          {activeModule === 'india_map_mgmt' && (
            <IndiaMapManager
              entries={indiaMapEntries}
              existingProjects={projects}
              managerName={managerName}
              onToast={showToast}
            />
          )}

          {/* ======================================================== */}
          {/* MODULE 1: INVOICE MANAGEMENT                             */}
          {/* ======================================================== */}
          {activeModule === 'invoice_mgmt' && (
            <InvoiceManagementModule
              managerName={managerName}
              managerEmail={session.user.email}
              managerRole={managerRole}
              onToast={showToast}
            />
          )}

          {/* ======================================================== */}
          {/* MODULE 2: OFFER LETTER MANAGEMENT                        */}
          {/* ======================================================== */}
          {activeModule === 'offer_letter_mgmt' && (
            <OfferLetterManagementModule
              managerName={managerName}
              managerEmail={session.user.email}
              managerRole={managerRole}
              employees={employees}
              applications={applications}
              departments={departments}
              designations={designations}
              onToast={showToast}
            />
          )}

          {/* ======================================================== */}
          {/* 3. WEBSITE MANAGEMENT (15 SUBSECTIONS) */}
          {/* ======================================================== */}
          {activeModule === 'website_mgmt' && (
            <WebsiteManager
              managerName={managerName}
              onPreviewLive={onNavigateHome}
            />
          )}

          {/* ======================================================== */}
          {/* VISITOR ANALYTICS & LEAD MANAGEMENT                      */}
          {/* ======================================================== */}
          {activeModule === 'visitor_analytics' && (
            <VisitorAnalyticsManager
              managerName={managerName}
              managerEmail={session.user.email}
              initialLeadId={initialLeadId}
              onToast={showToast}
            />
          )}

          {/* ======================================================== */}
          {/* 4. RECRUITMENT & ENROLMENT MAIN SECTION */}
          {/* ======================================================== */}
          {activeModule === 'recruitment_mgmt' && (
            <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="pb-4 border-b border-neutral-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                    Talent Recruitment Pipeline & Candidate Applications
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-slate-400">
                    Manage applicant stages from submission to interview scheduling and final staff enrolment.
                  </p>
                </div>
                <ExportButtons report={buildRecruitmentReport()} onToast={showToast} size="sm" />
              </div>

              {/* Stage Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs">
                {['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Approved', 'Joined'].map(stage => {
                  const count = applications.filter(a => a.status === stage).length;
                  return (
                    <div key={stage} className="p-3 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-[#1A2438] text-center">
                      <div className="font-mono font-bold text-xl text-[#20252B] dark:text-slate-50">{count}</div>
                      <div className="text-[10px] text-neutral-500 dark:text-slate-400 uppercase mt-0.5">{stage}</div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3">
                {applications.map(app => (
                  <div key={app.id} className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#E9A923]">{app.application_number}</span>
                        <h4 className="font-outfit font-bold text-sm text-[#20252B] dark:text-slate-50">{app.full_name}</h4>
                      </div>
                      <div className="text-neutral-500 dark:text-slate-400 mt-0.5">
                        Position: <strong className="text-neutral-800 dark:text-slate-200">{app.preferred_position}</strong> · Qualification: {app.qualification} · Exp: {app.years_of_experience} Yrs
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        app.status === 'Approved' ? 'bg-green-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300' :
                        app.status === 'Joined' ? 'bg-neutral-100 dark:bg-slate-800 text-neutral-800 dark:text-slate-300' :
                        app.status === 'Interview Scheduled' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300' :
                        'bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-300'
                      }`}>
                        {app.status}
                      </span>

                      <button
                        onClick={() => setSelectedApplication(app)}
                        className="text-xs font-semibold text-[#E9A923] hover:underline"
                      >
                        Review
                      </button>

                      {app.status !== 'Joined' && (
                        <button
                          onClick={() => setEnrollingApp(app)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B]"
                        >
                          Enrol
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* 5. PROJECT MANAGEMENT */}
          {/* ======================================================== */}
          {activeModule === 'project_mgmt' && (
            <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="pb-4 border-b border-neutral-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                    Industrial Solar EPC Project Management
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-slate-400">
                    Manage industrial solar EPC projects, capacities, inverter architectures, and site allocations for the Projects portfolio.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewProject(true);
                      setEditingProject({
                        id: `proj_${Date.now()}`,
                        title: '',
                        client: '',
                        capacity: '',
                        location: '',
                        city: '',
                        state: '',
                        country: 'India',
                        latitude: undefined,
                        longitude: undefined,
                        is_published: true,
                        type: 'Industrial Rooftop',
                        status: 'Commissioned',
                        completion_year: String(new Date().getFullYear()),
                        image_url: '/assets/images/project_factory_rooftop_array_1794194811641.jpg',
                        description: '',
                        inverter_spec: 'Tier-1 String Inverter'
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#E9A923]" />
                    Add New Project
                  </button>
                  <ExportButtons report={buildProjectsReport()} onToast={showToast} size="sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {projects.map(p => {
                  const isPublished = p.is_published !== false;
                  const hasCoords = isValidCoordinate(p.latitude, p.longitude);
                  const cityState = [p.city, p.state].filter(Boolean).join(', ') || p.location;

                  return (
                    <div
                      key={p.id}
                      className={`p-4 rounded-xl border bg-white dark:bg-[#1A2438]/60 space-y-3 text-xs flex flex-col justify-between transition-colors ${
                        isPublished
                          ? 'border-neutral-200 dark:border-slate-800'
                          : 'border-dashed border-amber-300 dark:border-amber-700/60 bg-amber-50/20 dark:bg-amber-950/10'
                      }`}
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-outfit font-bold text-base text-[#20252B] dark:text-slate-50 truncate">
                                {p.title}
                              </h4>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                                  isPublished
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                                }`}
                              >
                                {isPublished ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                                {isPublished ? 'Published' : 'Draft / Hidden'}
                              </span>
                            </div>
                            <span className="text-neutral-500 dark:text-slate-400 text-[11px] block mt-0.5">
                              Client: {p.client} · {cityState}
                            </span>
                            {hasCoords ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-700 dark:text-emerald-400 mt-1">
                                <MapPin className="w-3 h-3" />
                                {p.latitude!.toFixed(4)}°N, {p.longitude!.toFixed(4)}°E
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] text-amber-600 dark:text-amber-400 mt-1">
                                <AlertTriangle className="w-3 h-3" />
                                Missing map coordinates
                              </span>
                            )}
                          </div>
                          <span className="font-bold text-xs text-[#E9A923] bg-[#FFF9EB] dark:bg-[#E9A923]/15 px-2 py-0.5 rounded border border-[#E9A923]/30 shrink-0">
                            {p.capacity}
                          </span>
                        </div>
                        <p className="text-neutral-600 dark:text-slate-300 mt-2 line-clamp-2">{p.description}</p>
                      </div>

                      <div className="pt-2.5 border-t border-neutral-100 dark:border-slate-800 flex flex-wrap justify-between items-center gap-2 text-[11px]">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#236B48] dark:text-emerald-400">{p.status}</span>
                          <span className="text-neutral-400">·</span>
                          <span className="text-neutral-500 dark:text-slate-400">{p.type}</span>
                        </div>

                        {confirmDeleteProjectId === p.id ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[11px] font-semibold text-red-600 dark:text-red-400">Delete?</span>
                            <button
                              type="button"
                              onClick={() => {
                                db.deleteProject(p.id);
                                setConfirmDeleteProjectId(null);
                                showToast(`Deleted "${p.title}" from Projects.`);
                              }}
                              className="px-2 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProjectId(null)}
                              className="px-2 py-1 rounded border border-neutral-300 dark:border-slate-700 text-neutral-600 dark:text-slate-300 text-[11px] font-medium cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                db.updateProject({ ...p, is_published: !isPublished });
                                showToast(
                                  !isPublished
                                    ? `"${p.title}" published to Projects page.`
                                    : `"${p.title}" moved to Draft.`
                                );
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-neutral-200 dark:border-slate-700 text-neutral-700 dark:text-slate-200 hover:bg-neutral-50 dark:hover:bg-slate-800 font-medium cursor-pointer"
                              title={isPublished ? 'Unpublish (Hide from map)' : 'Publish to map'}
                            >
                              {isPublished ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              {isPublished ? 'Unpublish' : 'Publish'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIsNewProject(false);
                                setEditingProject({ ...p });
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-neutral-200 dark:border-slate-700 text-neutral-700 dark:text-slate-200 hover:bg-neutral-50 dark:hover:bg-slate-800 font-medium cursor-pointer"
                            >
                              <Edit2 className="w-3 h-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProjectId(p.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 font-medium cursor-pointer"
                              title="Delete project"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {editingProject && (
                <ProjectEditorModal
                  project={editingProject}
                  isNew={isNewProject}
                  onToast={showToast}
                  onSave={(savedProject) => {
                    db.updateProject(savedProject);
                    setEditingProject(null);
                    showToast(
                      isNewProject
                        ? `Created "${savedProject.title}"${savedProject.is_published !== false ? ' in Projects.' : ' (saved as Draft).'}`
                        : `Updated "${savedProject.title}" in Projects.`
                    );
                  }}
                  onCancel={() => setEditingProject(null)}
                />
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* 6. COMPANY MANAGEMENT */}
          {/* ======================================================== */}
          {activeModule === 'company_mgmt' && (
            <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="pb-4 border-b border-neutral-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                    Company Management & Statutory Regulations
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-slate-400">
                    Company profile, terms & conditions editor with versioning, policies, and manager accounts.
                  </p>
                </div>
              </div>

              {/* Terms & Conditions Section */}
              <div className="p-5 rounded-xl border border-[#E9A923]/40 bg-[#FFF9EB]/30 dark:bg-[#E9A923]/10 space-y-4 text-xs">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                  <div>
                    <h4 className="font-outfit font-bold text-base text-[#20252B] dark:text-slate-50">
                      Statutory Employment Regulations & Terms (v2.0)
                    </h4>
                    <span className="text-neutral-500 dark:text-slate-400 text-[11px]">All new registered applicants must accept the active published terms.</span>
                  </div>
                  <button
                    onClick={() => setShowNewTermsModal(true)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] shrink-0"
                  >
                    Edit & Publish New Terms Version
                  </button>
                </div>

                <div className="text-neutral-600 dark:text-slate-300 text-xs">
                  Recorded Acceptances: <strong className="text-neutral-900 dark:text-slate-100">{termsAcceptances.length} Personnel / Applicants</strong>
                </div>
              </div>

              {/* Policies & Announcements */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-[#1A2438] space-y-2 text-xs">
                  <h4 className="font-bold text-neutral-900 dark:text-slate-100">Safety & HSE Policies</h4>
                  <ul className="space-y-1 text-neutral-600 dark:text-slate-300">
                    {policies.map(pol => (
                      <li key={pol.id}>• {pol.title} (v{pol.version})</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-[#1A2438] space-y-2 text-xs">
                  <h4 className="font-bold text-neutral-900 dark:text-slate-100">Company Announcements</h4>
                  <ul className="space-y-1 text-neutral-600 dark:text-slate-300">
                    {announcements.map(ann => (
                      <li key={ann.id}>• {ann.title}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* 7. REPORTS & ANALYTICS */}
          {/* ======================================================== */}
          {activeModule === 'reports_mgmt' && (
            <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="pb-4 border-b border-neutral-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                    Corporate Reports & Compliance Registers
                  </h3>
                  <p className="text-xs text-neutral-600 dark:text-slate-400">
                    Generate and download verified Microsoft Excel (.xlsx) and branded PDF (.pdf) reports across personnel, attendance, payroll, advances, projects, and audit trails.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleExportMasterErpWorkbook()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#236B48] hover:bg-[#1b5438] text-white text-xs font-bold shadow-2xs transition-colors shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export All-in-One ERP Excel (.xlsx)</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col justify-between gap-3">
                  <div>
                    <strong className="font-bold text-neutral-900 dark:text-slate-100 block">1. Employee Directory Register</strong>
                    <span className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1 block">Full personnel roster with contact details, departments, and salaries</span>
                  </div>
                  <ExportButtons report={buildEmployeeDirectoryReport(employees)} onToast={showToast} size="xs" fullWidth />
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col justify-between gap-3">
                  <div>
                    <strong className="font-bold text-neutral-900 dark:text-slate-100 block">2. Monthly Attendance Log</strong>
                    <span className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1 block">Daily GPS punch-in, punch-out, work hours, and site verification</span>
                  </div>
                  <ExportButtons report={buildAttendanceReport(attendance)} onToast={showToast} size="xs" fullWidth />
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col justify-between gap-3">
                  <div>
                    <strong className="font-bold text-neutral-900 dark:text-slate-100 block">3. Salary Disbursement Sheet</strong>
                    <span className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1 block">Gross earnings, PF/ESI statutory deductions, and net payable</span>
                  </div>
                  <ExportButtons report={buildPayrollReport(payslips)} onToast={showToast} size="xs" fullWidth />
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col justify-between gap-3">
                  <div>
                    <strong className="font-bold text-neutral-900 dark:text-slate-100 block">4. Advances &amp; Loan Ledger</strong>
                    <span className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1 block">Sanctioned staff advances and outstanding recovery balances</span>
                  </div>
                  <ExportButtons report={buildAdvancesReport()} onToast={showToast} size="xs" fullWidth />
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col justify-between gap-3">
                  <div>
                    <strong className="font-bold text-neutral-900 dark:text-slate-100 block">5. Recruitment &amp; Solar Projects</strong>
                    <span className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1 block">Active EPC projects portfolio &amp; installed capacities</span>
                  </div>
                  <ExportButtons report={buildProjectsReport()} onToast={showToast} size="xs" fullWidth />
                </div>

                <div className="p-4 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#1A2438]/60 flex flex-col justify-between gap-3">
                  <div>
                    <strong className="font-bold text-neutral-900 dark:text-slate-100 block">6. Security &amp; ERP Audit Trail</strong>
                    <span className="text-neutral-500 dark:text-slate-400 text-[11px] mt-1 block">Timestamped record of administrative ERP operations</span>
                  </div>
                  <ExportButtons report={buildAuditLogReport()} onToast={showToast} size="xs" fullWidth />
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* 8. SETTINGS & SECURITY */}
          {/* ======================================================== */}
          {activeModule === 'settings_mgmt' && (
            <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
              <div className="pb-4 border-b border-neutral-100 dark:border-slate-800">
                <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                  System Settings, Role-Based Access & Security Audit
                </h3>
                <p className="text-xs text-neutral-600 dark:text-slate-400">
                  Role-based access control (Super Admin, HR Manager, Accounts Manager, Project Manager) and permanent activity audit logs.
                </p>
              </div>

              <div className="space-y-4 text-xs">
                <div className="p-4 bg-neutral-50 dark:bg-[#1A2438] rounded-xl border border-neutral-200 dark:border-slate-800 space-y-2">
                  <div className="flex justify-between items-center font-bold text-neutral-900 dark:text-slate-100">
                    <span>Database Engine & Storage Connection</span>
                    <span className="px-2 py-0.5 rounded text-[10px] bg-green-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300">Connected</span>
                  </div>
                  <p className="text-neutral-600 dark:text-slate-400 text-[11px]">
                    Schema: 21 PostgreSQL tables with Row-Level Security (RLS) active.
                  </p>
                </div>

                <div className="p-4 bg-white dark:bg-[#1A2438]/60 rounded-xl border border-neutral-200 dark:border-slate-800 space-y-3">
                  <h4 className="font-bold text-neutral-900 dark:text-slate-100">Managerial Accounts ({managers.length})</h4>
                  <div className="space-y-2">
                    {managers.map(m => (
                      <div key={m.id} className="p-2.5 rounded bg-neutral-50 dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 flex justify-between items-center text-xs">
                        <div className="text-neutral-700 dark:text-slate-300">
                          <strong className="text-neutral-900 dark:text-slate-100">{m.full_name}</strong> ({m.email})
                          <span className="text-neutral-500 dark:text-slate-400 block text-[11px]">{m.designation} · Role: {m.role}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* ======================================================== */}
      {/* MODAL: Enrolment Confirmation Workflow */}
      {/* ======================================================== */}
      {enrollingApp && (
        <EnrolmentModal
          application={enrollingApp}
          isOpen={true}
          onClose={() => setEnrollingApp(null)}
          onSuccess={(empId) => {
            showToast(`Candidate ${enrollingApp.full_name} has officially been enrolled as Employee ID ${empId}!`);
            setEnrollingApp(null);
            setActiveModule('employee_mgmt');
            setEmployeeSubSection('4.3_all_employees');
          }}
          departments={departments}
          designations={designations}
          salaryStructures={salaryStructures}
          managerName={managerName}
        />
      )}

      {/* ======================================================== */}
      {/* MODAL: Application Review & Remarks */}
      {/* ======================================================== */}
      {selectedApplication && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-xl w-full p-6 sm:p-8 space-y-5 border border-neutral-200 dark:border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-neutral-100 dark:border-slate-800">
              <div>
                <span className="text-[11px] font-mono text-[#E9A923] font-bold">{selectedApplication.application_number}</span>
                <h3 className="font-outfit font-bold text-lg text-neutral-900 dark:text-slate-50">{selectedApplication.full_name}</h3>
              </div>
              <button onClick={() => setSelectedApplication(null)} className="text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-neutral-700 dark:text-slate-300">
              <div className="p-2.5 bg-neutral-50 dark:bg-[#1A2438] rounded border border-transparent dark:border-slate-800">Position: <strong className="text-neutral-900 dark:text-slate-100">{selectedApplication.preferred_position}</strong></div>
              <div className="p-2.5 bg-neutral-50 dark:bg-[#1A2438] rounded border border-transparent dark:border-slate-800">Experience: <strong className="text-neutral-900 dark:text-slate-100">{selectedApplication.years_of_experience} Years</strong></div>
              <div className="p-2.5 bg-neutral-50 dark:bg-[#1A2438] rounded border border-transparent dark:border-slate-800">Mobile: <strong className="text-neutral-900 dark:text-slate-100">{selectedApplication.phone}</strong></div>
              <div className="p-2.5 bg-neutral-50 dark:bg-[#1A2438] rounded border border-transparent dark:border-slate-800">Expected: <strong className="text-neutral-900 dark:text-slate-100">₹{selectedApplication.expected_salary.toLocaleString()}</strong></div>
            </div>

            <div className="text-xs space-y-1">
              <span className="font-semibold text-neutral-800 dark:text-slate-200">Technical Skills:</span>
              <p className="text-neutral-600 dark:text-slate-300 bg-neutral-50 dark:bg-[#1A2438] p-2.5 rounded border border-neutral-100 dark:border-slate-800">{selectedApplication.technical_skills}</p>
            </div>

            {/* Status Change Selector */}
            <div className="text-xs space-y-1">
              <label className="font-semibold text-neutral-800 dark:text-slate-200">Update Application Status:</label>
              <div className="flex flex-wrap gap-2 pt-1">
                {(['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Approved', 'Rejected'] as ApplicationStatus[]).map(st => (
                  <button
                    key={st}
                    onClick={() => {
                      db.updateApplicationStatus(selectedApplication.id, st, `Status updated by ${managerName}`, managerName);
                      setSelectedApplication({ ...selectedApplication, status: st });
                    }}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all ${
                      selectedApplication.status === st ? 'bg-[#E9A923] text-[#20252B] font-bold' : 'bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 text-neutral-700 dark:text-slate-300'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-neutral-100 dark:border-slate-800 flex justify-between items-center">
              <button
                onClick={() => setSelectedApplication(null)}
                className="px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white"
              >
                Close
              </button>

              {selectedApplication.status !== 'Joined' && (
                <button
                  onClick={() => {
                    const appToEnrol = selectedApplication;
                    setSelectedApplication(null);
                    setEnrollingApp(appToEnrol);
                  }}
                  className="px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm"
                >
                  Enrol into All Employees &rarr;
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: Employee Dossier Modal */}
      {/* ======================================================== */}
      {selectedEmployee && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-4 border border-neutral-200 dark:border-slate-800 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-neutral-100 dark:border-slate-800">
              <div>
                <span className="font-mono text-xs font-bold text-[#20252B] dark:text-[#E9A923] bg-[#FFF9EB] dark:bg-[#E9A923]/15 px-2 py-0.5 rounded border border-[#E9A923]/30">
                  {selectedEmployee.employee_id}
                </span>
                <h3 className="font-outfit font-bold text-xl text-neutral-900 dark:text-slate-50 mt-1">{selectedEmployee.full_name}</h3>
              </div>
              <button onClick={() => setSelectedEmployee(null)} className="text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs text-neutral-700 dark:text-slate-300">
              <div className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-transparent dark:border-slate-800">Department: <strong className="text-neutral-900 dark:text-slate-100">{selectedEmployee.department_id}</strong></div>
              <div className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-transparent dark:border-slate-800">Designation: <strong className="text-neutral-900 dark:text-slate-100">{selectedEmployee.designation_id}</strong></div>
              <div className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-transparent dark:border-slate-800">Status: <strong className="text-neutral-900 dark:text-slate-100">{selectedEmployee.employment_status}</strong></div>
              <div className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-transparent dark:border-slate-800">Joining Date: <strong className="text-neutral-900 dark:text-slate-100">{selectedEmployee.joining_date}</strong></div>
              <div className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-transparent dark:border-slate-800">Location: <strong className="text-neutral-900 dark:text-slate-100">{selectedEmployee.work_location}</strong></div>
              <div className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-transparent dark:border-slate-800">Gross Salary: <strong className="text-neutral-900 dark:text-slate-100">₹{selectedEmployee.current_gross_salary?.toLocaleString()}</strong></div>
            </div>

            <div className="text-xs space-y-1">
              <span className="font-semibold text-neutral-800 dark:text-slate-200">Permanent Address:</span>
              <p className="text-neutral-600 dark:text-slate-300 bg-neutral-50 dark:bg-[#1A2438] p-2.5 rounded border border-transparent dark:border-slate-800">{selectedEmployee.permanent_address}</p>
            </div>

            <div className="pt-3 border-t border-neutral-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const emp = selectedEmployee;
                    setSelectedEmployee(null);
                    setEditingEmployee(emp);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-900 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200 dark:hover:bg-amber-950 rounded-lg transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  <span>Edit Profile</span>
                </button>

                <button
                  onClick={() => {
                    const emp = selectedEmployee;
                    setSelectedEmployee(null);
                    setDeletingEmployee(emp);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-950/80 rounded-lg transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete Record</span>
                </button>
              </div>

              <button
                onClick={() => setSelectedEmployee(null)}
                className="px-4 py-1.5 text-xs font-semibold text-neutral-600 dark:text-slate-300 bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 rounded-lg"
              >
                Close Dossier
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: Direct Add Employee Modal */}
      {/* ======================================================== */}
      {showAddEmployeeModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto border border-neutral-200 dark:border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-neutral-100 dark:border-slate-800">
              <h3 className="font-outfit font-bold text-lg text-neutral-900 dark:text-slate-50">Add New Company Employee</h3>
              <button onClick={() => setShowAddEmployeeModal(false)} className="text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const name = (form.elements.namedItem('name') as HTMLInputElement).value;
              const email = (form.elements.namedItem('email') as HTMLInputElement).value;
              const phone = (form.elements.namedItem('phone') as HTMLInputElement).value;
              const father = (form.elements.namedItem('father') as HTMLInputElement).value;
              const dob = (form.elements.namedItem('dob') as HTMLInputElement).value;
              const dept = (form.elements.namedItem('dept') as HTMLSelectElement).value;
              const desig = (form.elements.namedItem('desig') as HTMLInputElement).value;
              const location = (form.elements.namedItem('location') as HTMLSelectElement).value;

              db.addEmployee({
                user_id: `usr-${Date.now()}`,
                full_name: name,
                email: email.toLowerCase(),
                phone,
                emergency_contact_name: `${name} (Emergency Relative)`,
                emergency_contact_phone: phone,
                father_name: father,
                dob,
                gender: 'Male',
                marital_status: 'Single',
                current_address: 'Staff Quarters, Faridabad',
                permanent_address: 'Verified Document',
                family_details: [],
                education_details: [{ degree: 'Engineering Degree / Diploma', institution: 'State Board', passing_year: 2018, score_percentage: '75%' }],
                previous_experience: [],
                past_experience_years: 2,
                joining_date: new Date().toISOString().split('T')[0],
                probation_period_months: 6,
                department_id: dept,
                designation_id: desig,
                reporting_manager: managerName,
                employment_status: 'Active',
                work_location: location,
                documents: [],
                history: [{ id: `h-${Date.now()}`, date: new Date().toISOString().split('T')[0], type: 'Joining', description: `Joined Flash Solar as ${desig}.`, approved_by: managerName }],
                salary_structure_id: salaryStructures[0].id,
                current_gross_salary: 40000
              });

              setShowAddEmployeeModal(false);
              showToast('New employee enrolled into Flash Solar HRMS.');
            }} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Full Name</label>
                <input name="name" required placeholder="e.g. Alok Verma" className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E9A923]" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Email</label>
                  <input name="email" type="email" required placeholder="alok@flashsolar.in" className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E9A923]" />
                </div>
                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Phone</label>
                  <input name="phone" required placeholder="+91 98765 00000" className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E9A923]" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Father's Name</label>
                  <input name="father" required placeholder="Father Name" className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E9A923]" />
                </div>
                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Date of Birth</label>
                  <input name="dob" type="date" defaultValue="1995-01-01" required className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E9A923]" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Department</label>
                  <select name="dept" className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E9A923]">
                    {departments.map(d => <option key={d.id} value={d.name}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Designation</label>
                  <input name="desig" defaultValue="Solar Site Engineer" className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E9A923]" />
                </div>
              </div>
              <div>
                <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Primary Work Location</label>
                <select name="location" className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E9A923]">
                  <option value="Corporate HQ - Sector 58 Faridabad">Corporate HQ - Sector 58 Faridabad</option>
                  <option value="Cavendish Industries 6 MW Site - Laksar">Cavendish Industries 6 MW Site - Laksar</option>
                  <option value="Honda Cars 1808 kWp Site - Tapukara">Honda Cars 1808 kWp Site - Tapukara</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddEmployeeModal(false)} className="px-3 py-1.5 text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-1.5 bg-[#E9A923] hover:bg-[#F6C65B] font-bold text-[#20252B] rounded-lg">Enroll Employee</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: Publish New Terms & Conditions Version */}
      {/* ======================================================== */}
      {showNewTermsModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-xl w-full p-6 space-y-4 border border-neutral-200 dark:border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-neutral-100 dark:border-slate-800">
              <h3 className="font-outfit font-bold text-lg text-neutral-900 dark:text-slate-50">Publish New Terms & Conditions Version</h3>
              <button onClick={() => setShowNewTermsModal(false)} className="text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const title = (form.elements.namedItem('title') as HTMLInputElement).value;
              const content = (form.elements.namedItem('content') as HTMLTextAreaElement).value;
              db.publishNewTermsVersion(title, content, managerName);
              setShowNewTermsModal(false);
              showToast('New version of statutory terms & conditions published!');
            }} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Title</label>
                <input name="title" defaultValue="Statutory Employment Regulations & High Altitude Safety Code" required className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#E9A923]" />
              </div>
              <div>
                <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">Content (Markdown Supported)</label>
                <textarea
                  name="content"
                  rows={8}
                  defaultValue={db.getLatestTerms().content}
                  required
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#E9A923]"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowNewTermsModal(false)} className="px-3 py-1.5 text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white font-semibold">Cancel</button>
                <button type="submit" className="px-4 py-1.5 bg-[#E9A923] hover:bg-[#F6C65B] font-bold text-[#20252B] rounded-lg">Publish Version</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: Payslip Viewer */}
      {/* ======================================================== */}
      {previewPayslip && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-lg w-full p-6 space-y-4 border border-neutral-200 dark:border-slate-800 shadow-2xl">
            <div className="flex justify-between items-center pb-3 border-b border-neutral-100 dark:border-slate-800">
              <h3 className="font-outfit font-bold text-base text-neutral-900 dark:text-slate-50">Payslip · {previewPayslip.period_name ?? previewPayslip.month_year}</h3>
              <button onClick={() => setPreviewPayslip(null)} className="text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <div className="space-y-2 text-xs text-neutral-700 dark:text-slate-300">
              <div className="flex justify-between">
                <span>Employee:</span>
                <strong className="text-neutral-900 dark:text-slate-100">{previewPayslip.employee_name} ({previewPayslip.employee_id})</strong>
              </div>
              <div className="flex justify-between">
                <span>Gross Salary:</span>
                <strong className="text-neutral-900 dark:text-slate-100">₹{(previewPayslip.gross_salary ?? previewPayslip.gross_earnings).toLocaleString()}</strong>
              </div>
              <div className="flex justify-between">
                <span>PF Deduction:</span>
                <span className="text-red-600 dark:text-red-400">-₹{previewPayslip.pf_deduction.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Advance Recovery:</span>
                <span className="text-red-600 dark:text-red-400">-₹{previewPayslip.advance_recovery.toLocaleString()}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-neutral-200 dark:border-slate-800 font-bold text-sm">
                <span className="text-neutral-900 dark:text-slate-100">Net Pay:</span>
                <span className="text-[#236B48] dark:text-emerald-400">₹{previewPayslip.net_salary.toLocaleString()}</span>
              </div>
            </div>
            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const res = exportPayslipToPDF(previewPayslip, {
                    ...baseExportAuth,
                    allowed: session.managerDetails ? session.managerDetails.can_manage_payroll !== false : true
                  });
                  showToast(
                    res.ok
                      ? `Downloaded official PDF payslip (${res.filename}).`
                      : res.error || 'Unable to generate payslip PDF.'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#E9A923] hover:bg-[#F6C65B] text-[#20252B] rounded-lg text-xs font-bold cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Download Official PDF</span>
              </button>
              <button onClick={() => setPreviewPayslip(null)} className="px-4 py-1.5 bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 text-neutral-800 dark:text-slate-200 rounded-lg text-xs font-semibold">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: Edit & Update Employee Details Modal */}
      {/* ======================================================== */}
      {editingEmployee && (
        <EditEmployeeModal
          employee={editingEmployee}
          isOpen={true}
          onClose={() => setEditingEmployee(null)}
          onSave={(updatedData) => {
            const updated = db.updateEmployee(editingEmployee.id, updatedData);
            if (updated) {
              showToast(`Employee ${editingEmployee.employee_id} (${updated.full_name}) updated successfully!`);
            }
            setEditingEmployee(null);
          }}
          departments={departments}
          designations={designations}
        />
      )}

      {/* ======================================================== */}
      {/* MODAL: Delete & Archive Employee Confirmation Modal */}
      {/* ======================================================== */}
      {deletingEmployee && (
        <DeleteEmployeeModal
          employee={deletingEmployee}
          isOpen={true}
          onClose={() => setDeletingEmployee(null)}
          onArchive={(id) => {
            const empName = deletingEmployee.full_name;
            const empId = deletingEmployee.employee_id;
            db.archiveEmployee(id, 'Manager archival action');
            showToast(`Employee ${empId} (${empName}) has been archived.`);
            setDeletingEmployee(null);
          }}
          onDelete={(id) => {
            const empName = deletingEmployee.full_name;
            const empId = deletingEmployee.employee_id;
            db.deleteEmployee(id);
            showToast(`Employee ${empId} (${empName}) permanently deleted.`);
            setDeletingEmployee(null);
          }}
        />
      )}

      {/* ======================================================== */}
      {/* MODAL: Google Maps Attendance Location Viewer            */}
      {/* ======================================================== */}
      <AttendanceLocationModal
        isOpen={Boolean(locationModalState)}
        onClose={() => setLocationModalState(null)}
        record={locationModalState?.record || null}
        focusEvent={locationModalState?.focusEvent || 'PUNCH_IN'}
      />

      {/* Toast Notification Banner */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 bg-[#20252B] text-white rounded-xl shadow-2xl border border-[#E9A923] animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-[#E9A923] shrink-0" />
          <span className="text-xs font-medium">{toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="ml-2 text-neutral-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

    </div>
  );
};
