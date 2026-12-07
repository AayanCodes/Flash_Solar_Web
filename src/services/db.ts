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
  initialTermsAcceptances,
  initialWebsiteLeads,
  initialWebsiteVisitorLogs
} from './seedData';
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
  WebsiteLead,
  WebsiteVisitorLog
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
  WEBSITE_LEADS: 'fstp_v2_website_leads',
  WEBSITE_VISITORS: 'fstp_v2_website_visitors',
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
  SESSION: 'fstp_v2_session'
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

function saveStored<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Error saving ${key} to storage:`, e);
  }
}

export interface UserSession {
  user: Profile;
  managerDetails?: ManagerAccount;
  employeeDetails?: EmployeeDetails;
  applicationDetails?: JobApplication;
  isPendingApplicant?: boolean;
}

import { firebaseService } from '../firebase/firebaseService';
import { testFirebaseConnection } from '../firebase/config';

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

let attendanceUnsubscribe: (() => void) | null = null;
let subscribedScopeKey = '';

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
      saveStored(STORAGE_KEYS.EMPLOYEES, items);
      notifyListeners();
    }
  });

  // Scope attendance listener strictly to the authenticated session
  syncAttendanceSubscription(loadStored<UserSession | null>(STORAGE_KEYS.SESSION, null));

  firebaseService.subscribeCollection<CompanyProject>('projects', (items) => {
    if (items && items.length > 0) {
      saveStored(STORAGE_KEYS.PROJECTS, items);
      notifyListeners();
    }
  });

  firebaseService.subscribeCollection<JobApplication>('jobApplications', (items) => {
    if (items && items.length > 0) {
      saveStored(STORAGE_KEYS.APPLICATIONS, items);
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
    notifyListeners();
  },

  logout() {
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

    const newEmp: EmployeeDetails = {
      ...empData,
      id: newId,
      employee_id: newEmployeeId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    list.unshift(newEmp);
    saveStored(STORAGE_KEYS.EMPLOYEES, list);
    firebaseService.setDocument('employees', newEmp);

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
      list[idx] = { ...list[idx], ...updates, updated_at: new Date().toISOString() };
      saveStored(STORAGE_KEYS.EMPLOYEES, list);
      firebaseService.setDocument('employees', list[idx]);

      // Sync active session if this employee is logged in
      const session = this.getSession();
      if (session && session.employeeDetails?.id === list[idx].id) {
        session.employeeDetails = list[idx];
        session.user.full_name = list[idx].full_name;
        this.setSession(session);
      }

      this.logAction('Manager', 'admin@flashsolar.in', 'EMPLOYEE_UPDATED', 'EmployeeDetails', id, `Updated profile records for ${list[idx].employee_id}.`);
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
    const list = this.getEmployees().filter(e => e.id !== id && e.employee_id !== id);
    saveStored(STORAGE_KEYS.EMPLOYEES, list);
    firebaseService.deleteDocument('employees', id);
    this.logAction('Manager', 'admin@flashsolar.in', 'EMPLOYEE_DELETED', 'EmployeeDetails', id, `Permanently removed employee record ${id}.`);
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
      firebaseService.updateDocument('attendance', list[idx].id, {
        ...safeUpdates,
        is_corrected: true,
        correction_reason: reason
      }).catch((err) => {
        console.warn('Attendance correction remote sync skipped:', err?.message);
      });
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

      if (status === 'Approved') {
        // Also update the actual attendance record
        const attList = this.getAttendance();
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

      if (status === 'Approved') {
        const balances = this.getLeaveBalances();
        const bal = balances.find(b => b.employee_id === list[idx].employee_id);
        if (bal) {
          if (list[idx].leave_type === 'Casual Leave') bal.casual_leave_taken += list[idx].days_count;
          else if (list[idx].leave_type === 'Sick Leave') bal.sick_leave_taken += list[idx].days_count;
          else if (list[idx].leave_type === 'Earned Leave') bal.earned_leave_taken += list[idx].days_count;
          else bal.unpaid_leave_taken += list[idx].days_count;
          saveStored(STORAGE_KEYS.LEAVE_BALANCES, balances);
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
    return loadStored<CompanyProject[]>(STORAGE_KEYS.PROJECTS, initialProjects);
  },

  updateProject(project: CompanyProject): void {
    const list = this.getProjects();
    const idx = list.findIndex(p => p.id === project.id);
    if (idx >= 0) list[idx] = project;
    else list.push(project);
    saveStored(STORAGE_KEYS.PROJECTS, list);
    firebaseService.setDocument('projects', project);
    notifyListeners();
  },

  deleteProject(id: string): void {
    const list = this.getProjects().filter(p => p.id !== id);
    saveStored(STORAGE_KEYS.PROJECTS, list);
    firebaseService.deleteDocument('projects', id);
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
    return loadStored<TermsVersion>(STORAGE_KEYS.TERMS, initialTerms);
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
    return list.map(e => e.id === 'exec-shamsher' ? { ...e, image_url: '/owner_image.png' } : e);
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

    const designations = this.getDesignations();
    const desigObj = designations.find(d => d.id === params.designationId);
    const desigTitle = desigObj?.title || app.preferred_position || 'Solar Engineer';

    const newEmp: EmployeeDetails = {
      id: `emp-${Date.now()}`,
      user_id: `usr-${Date.now()}`,
      employee_id: nextEmpId,
      full_name: app.full_name,
      email: app.email.toLowerCase(),
      password: params.password || app.password || 'FlashSolar@123',
      father_name: app.father_name,
      dob: app.dob,
      gender: app.gender,
      marital_status: 'Single',
      phone: app.phone,
      emergency_contact_name: `${app.father_name} (Father)`,
      emergency_contact_phone: app.phone,
      current_address: app.current_address,
      permanent_address: app.permanent_address,
      family_details: app.father_name ? [{ name: app.father_name, relation: 'Father', contact: app.phone }] : [],
      education_details: [{ degree: app.qualification, institution: 'Accredited Board / University', passing_year: 2020, score_percentage: 'First Class' }],
      previous_experience: app.previous_company ? [{
        company_name: app.previous_company,
        designation: app.preferred_position,
        start_date: '2022-01-01',
        end_date: '2025-12-31',
        duration_months: Math.round(app.years_of_experience * 12),
        key_responsibilities: app.technical_skills
      }] : [],
      previous_company: app.previous_company,
      past_experience_years: app.years_of_experience,
      joining_date: params.joiningDate,
      probation_period_months: 6,
      department_id: params.departmentId,
      designation_id: params.designationId,
      reporting_manager: params.reportingManager,
      employment_status: params.employmentStatus || 'Active',
      work_location: params.workLocation || 'Corporate HQ - Faridabad',
      documents: app.resume_url ? [{
        id: `doc-${Date.now()}`,
        name: app.resume_filename || 'Candidate_Resume.pdf',
        category: 'Resume',
        upload_date: new Date().toISOString().split('T')[0],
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
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    employees.push(newEmp);
    saveStored(STORAGE_KEYS.EMPLOYEES, employees);

    // Update application to Joined
    app.status = 'Joined';
    app.enrolled_employee_id = nextEmpId;
    app.updated_at = new Date().toISOString();
    saveStored(STORAGE_KEYS.APPLICATIONS, apps);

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
  getWebsiteContent(): WebsiteContent {
    return loadStored<WebsiteContent>(STORAGE_KEYS.WEBSITE_CONTENT, initialWebsiteContent);
  },

  getWebsiteDraft(): WebsiteContent {
    return loadStored<WebsiteContent>(STORAGE_KEYS.WEBSITE_DRAFT, this.getWebsiteContent());
  },

  updateWebsiteDraft(updater: (draft: WebsiteContent) => WebsiteContent): void {
    const currentDraft = this.getWebsiteDraft();
    const updated = updater({ ...currentDraft });
    updated.is_draft_modified = true;
    saveStored(STORAGE_KEYS.WEBSITE_DRAFT, updated);
    notifyListeners();
  },

  publishWebsiteChanges(publisherName: string): { success: boolean; publishedAt: string } {
    const draft = this.getWebsiteDraft();
    const publishedAt = new Date().toISOString();
    draft.last_published_at = publishedAt;
    draft.is_draft_modified = false;

    saveStored(STORAGE_KEYS.WEBSITE_CONTENT, draft);
    saveStored(STORAGE_KEYS.WEBSITE_DRAFT, draft);

    this.logAction(publisherName, 'admin@flashsolar.in', 'WEBSITE_PUBLISHED', 'WebsiteContent', 'corporate_web', `Published live website updates. All public visitor sessions synchronized.`);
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
    return loadStored<WebsiteMediaItem[]>(STORAGE_KEYS.WEBSITE_MEDIA, initialWebsiteMedia);
  },

  addWebsiteMedia(item: Omit<WebsiteMediaItem, 'id' | 'uploaded_at'>): WebsiteMediaItem {
    const list = this.getWebsiteMedia();
    const newItem: WebsiteMediaItem = {
      ...item,
      id: `med-${Date.now()}`,
      uploaded_at: new Date().toISOString().split('T')[0]
    };
    list.unshift(newItem);
    saveStored(STORAGE_KEYS.WEBSITE_MEDIA, list);
    this.logAction('Website Manager', 'admin@flashsolar.in', 'MEDIA_UPLOADED', 'WebsiteMedia', newItem.id, `Uploaded media asset: ${newItem.name}`);
    notifyListeners();
    return newItem;
  },

  deleteWebsiteMedia(id: string): boolean {
    const list = this.getWebsiteMedia();
    const filtered = list.filter(m => m.id !== id);
    if (filtered.length !== list.length) {
      saveStored(STORAGE_KEYS.WEBSITE_MEDIA, filtered);
      notifyListeners();
      return true;
    }
    return false;
  },

  // --- 17. TERMS & CONDITIONS MANAGEMENT ---
  getTermsVersions(): TermsVersion[] {
    return loadStored<TermsVersion[]>(STORAGE_KEYS.TERMS_VERSIONS, [initialTerms]);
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

  getWebsiteLeads(): WebsiteLead[] {
    return loadStored<WebsiteLead[]>(STORAGE_KEYS.WEBSITE_LEADS, initialWebsiteLeads);
  },

  addWebsiteLead(leadData: Omit<WebsiteLead, 'id' | 'submittedAt'>): WebsiteLead {
    const leads = this.getWebsiteLeads();
    const newLead: WebsiteLead = {
      ...leadData,
      id: `lead-${Date.now()}`,
      submittedAt: new Date().toISOString()
    };
    leads.unshift(newLead);
    saveStored(STORAGE_KEYS.WEBSITE_LEADS, leads);
    this.logAction('Website Visitor', leadData.email, 'QUOTATION_REQUESTED', 'WebsiteLead', newLead.id, `New quotation & feasibility request received from ${leadData.companyName} (${leadData.city}) for ~${leadData.estimatedCapacityKWp} kWp.`);
    notifyListeners();
    return newLead;
  },

  updateWebsiteLeadStatus(id: string, status: WebsiteLead['status']): boolean {
    const leads = this.getWebsiteLeads();
    const lead = leads.find(l => l.id === id);
    if (!lead) return false;
    lead.status = status;
    saveStored(STORAGE_KEYS.WEBSITE_LEADS, leads);
    notifyListeners();
    return true;
  },

  getWebsiteVisitorLogs(): WebsiteVisitorLog[] {
    return loadStored<WebsiteVisitorLog[]>(STORAGE_KEYS.WEBSITE_VISITORS, initialWebsiteVisitorLogs);
  },

  logVisitorActivity(activity: Omit<WebsiteVisitorLog, 'id' | 'timestamp'>): void {
    const logs = this.getWebsiteVisitorLogs();
    const newLog: WebsiteVisitorLog = {
      ...activity,
      id: `vlog-${Date.now()}`,
      timestamp: new Date().toISOString()
    };
    logs.unshift(newLog);
    if (logs.length > 200) logs.pop();
    saveStored(STORAGE_KEYS.WEBSITE_VISITORS, logs);
    notifyListeners();
  }
};
