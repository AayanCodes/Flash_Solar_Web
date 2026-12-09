import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  User,
  CalendarCheck,
  CreditCard,
  FileText,
  DollarSign,
  Landmark,
  Calendar,
  Clock,
  Briefcase,
  FileCheck,
  Bell,
  LifeBuoy,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Plus,
  Printer,
  ChevronRight,
  MapPin,
  Shield,
  Building,
  Phone,
  Mail,
  HardHat,
  ArrowRight,
  X,
  Navigation,
  Loader2,
  ShieldCheck,
  ExternalLink,
  Edit2,
  Save
} from 'lucide-react';
import { db, getLocalDateString, UserSession } from '../../services/db';
import {
  captureGpsLocation,
  formatCoordinates,
  buildGoogleMapsPinUrl,
  GeolocationCaptureError
} from '../../services/geolocation';
import { 
  EmployeeDetails, 
  AttendanceRecord, 
  PayslipRecord, 
  SalaryAdvance, 
  EmployeeLoan, 
  LeaveRequest, 
  Shift,
  Announcement 
} from '../../types';
import { ThemeToggle } from '../ui/ThemeToggle';
import { ExportButtons } from '../ui/ExportImportToolbar';
import { exportPayslipToPDF, type ExportAuthContext } from '../../services/exportImport';

interface EmployeeDashboardProps {
  session: UserSession;
  onLogout: () => void;
  onNavigateHome: () => void;
}

type EmployeeTab =
  | 'dashboard'
  | 'profile'
  | 'attendance'
  | 'salary'
  | 'payslips'
  | 'advances'
  | 'loans'
  | 'leave'
  | 'shift'
  | 'experience'
  | 'documents'
  | 'announcements'
  | 'support';

export const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({
  session,
  onLogout,
  onNavigateHome
}) => {
  const [activeTab, setActiveTab] = useState<EmployeeTab>('dashboard');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    return db.subscribe(() => setRefreshKey(k => k + 1));
  }, []);

  const matchedEmployee = db.getEmployees().find(e => 
    e.user_id === session.user.id || 
    e.email.toLowerCase() === session.user.email.toLowerCase() ||
    e.employee_id === session.employeeDetails?.employee_id
  );
  const employee = matchedEmployee || session.employeeDetails || db.getEmployees()[0];

  const attendanceList = db.getAttendance().filter(a => a.employee_id === employee.employee_id);
  const payslips = db.getPayslipsByEmployee(employee.employee_id);
  const advances = db.getAdvances().filter(a => a.employee_id === employee.employee_id);
  const loans = db.getLoans().filter(l => l.employee_id === employee.employee_id);
  const leaveBalance = db.getLeaveBalance(employee.employee_id);
  const leaveRequests = db.getLeaveRequests().filter(l => l.employee_id === employee.employee_id);
  const shifts = db.getShifts();
  const announcements = db.getAnnouncements();
  const salaryStructure = db.getSalaryStructures().find(s => s.id === employee.salary_structure_id) || db.getSalaryStructures()[0];

  // Track seen company notices so the badge clears once the employee checks them
  const seenNoticesStorageKey = `fstp_v3_emp_seen_notices_${employee.employee_id}`;
  const [seenNoticeIds, setSeenNoticeIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(seenNoticesStorageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(seenNoticesStorageKey);
      setSeenNoticeIds(raw ? JSON.parse(raw) : []);
    } catch {
      setSeenNoticeIds([]);
    }
  }, [seenNoticesStorageKey]);

  useEffect(() => {
    if (activeTab !== 'announcements' || announcements.length === 0) return;
    const allIds = announcements.map(a => a.id);
    const hasUnseen = allIds.some(id => !seenNoticeIds.includes(id));
    if (!hasUnseen) return;
    const merged = Array.from(new Set([...seenNoticeIds, ...allIds]));
    setSeenNoticeIds(merged);
    try {
      localStorage.setItem(seenNoticesStorageKey, JSON.stringify(merged));
    } catch {
      // Ignore storage quota errors
    }
  }, [activeTab, announcements, seenNoticeIds, seenNoticesStorageKey]);

  const unreadAnnouncementsCount = announcements.filter(a => !seenNoticeIds.includes(a.id)).length;

  // Profile self-service edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    phone: employee.phone || '',
    blood_group: employee.blood_group || '',
    marital_status: employee.marital_status || 'Single',
    emergency_contact_name: employee.emergency_contact_name || '',
    emergency_contact_phone: employee.emergency_contact_phone || '',
    current_address: employee.current_address || '',
    permanent_address: employee.permanent_address || ''
  });

  useEffect(() => {
    if (!isEditingProfile) {
      setProfileForm({
        phone: employee.phone || '',
        blood_group: employee.blood_group || '',
        marital_status: employee.marital_status || 'Single',
        emergency_contact_name: employee.emergency_contact_name || '',
        emergency_contact_phone: employee.emergency_contact_phone || '',
        current_address: employee.current_address || '',
        permanent_address: employee.permanent_address || ''
      });
    }
  }, [
    isEditingProfile,
    employee.id,
    employee.phone,
    employee.blood_group,
    employee.marital_status,
    employee.emergency_contact_name,
    employee.emergency_contact_phone,
    employee.current_address,
    employee.permanent_address
  ]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = db.updateEmployee(employee.id, {
      phone: profileForm.phone.trim(),
      blood_group: profileForm.blood_group.trim(),
      marital_status: profileForm.marital_status as EmployeeDetails['marital_status'],
      emergency_contact_name: profileForm.emergency_contact_name.trim(),
      emergency_contact_phone: profileForm.emergency_contact_phone.trim(),
      current_address: profileForm.current_address.trim(),
      permanent_address: profileForm.permanent_address.trim()
    });
    if (updated) {
      setIsEditingProfile(false);
      showToast('Profile details saved & synced to cloud successfully!');
    } else {
      showToast('Unable to save profile details. Please contact HR.');
    }
  };

  // Selected Payslip for Printing Modal
  const [selectedPayslip, setSelectedPayslip] = useState<PayslipRecord | null>(null);

  // Modal States
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showAttendanceCorrectionModal, setShowAttendanceCorrectionModal] = useState(false);
  const [checkInSuccess, setCheckInSuccess] = useState<string | null>(null);
  const [punchLoading, setPunchLoading] = useState<'PUNCH_IN' | 'PUNCH_OUT' | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const employeeExportAuth: ExportAuthContext = {
    actorName: employee.full_name,
    actorEmail: employee.email,
    role: 'Employee',
    allowed: true,
    scopedEmployeeId: employee.employee_id
  };

  // GPS-Enforced Punch In / Punch Out State
  const todayStr = getLocalDateString();
  const todayAttendance = db.getTodayAttendanceForEmployee(employee.employee_id, todayStr);
  const isSessionActive = Boolean(
    todayAttendance &&
    todayAttendance.attendance_status !== 'COMPLETED' &&
    !todayAttendance.punch_out_time &&
    !todayAttendance.check_out
  );
  const isSessionCompleted = Boolean(
    todayAttendance &&
    (todayAttendance.attendance_status === 'COMPLETED' ||
      Boolean(todayAttendance.punch_out_time) ||
      Boolean(todayAttendance.check_out))
  );

  useEffect(() => {
    if (!isSessionActive) return;
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [isSessionActive]);

  const liveWorkHours = (() => {
    if (!todayAttendance) return 0;
    if (isSessionCompleted) return todayAttendance.work_hours ?? 0;
    if (todayAttendance.punch_in_time) {
      const startMs = Date.parse(todayAttendance.punch_in_time);
      if (Number.isFinite(startMs)) {
        return Math.max(0, Math.round(((nowMs - startMs) / 3600000) * 100) / 100);
      }
    }
    return todayAttendance.work_hours ?? 0;
  })();

  const formatClockTime = (iso?: string, fallback?: string): string => {
    if (iso) {
      const parsed = Date.parse(iso);
      if (Number.isFinite(parsed)) {
        return new Date(parsed).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
    }
    return fallback || '—';
  };

  const handlePunchIn = async () => {
    if (punchLoading) return;
    setGpsError(null);
    if (todayAttendance) {
      setGpsError(
        isSessionCompleted
          ? `Today's attendance session (${todayAttendance.attendance_date || todayAttendance.date}) is already completed.`
          : `You already have an active work session started at ${formatClockTime(todayAttendance.punch_in_time, todayAttendance.check_in)}.`
      );
      return;
    }

    setPunchLoading('PUNCH_IN');
    try {
      const gps = await captureGpsLocation('PUNCH_IN');
      const result = await db.punchInWithGps(employee, gps);
      if (!result.success) {
        setGpsError(result.error || 'Unable to save Punch In record.');
        return;
      }
      const msg = `Punched In with verified GPS (${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)} · ±${gps.accuracy}m).`;
      setCheckInSuccess(msg);
      showToast('Punch In recorded with verified GPS.');
      setTimeout(() => setCheckInSuccess(null), 5000);
    } catch (err) {
      const message =
        err instanceof GeolocationCaptureError
          ? err.message
          : 'GPS location capture failed. No attendance record was created.';
      setGpsError(message);
      setActiveTab('attendance');
    } finally {
      setPunchLoading(null);
    }
  };

  const handlePunchOut = async () => {
    if (punchLoading) return;
    setGpsError(null);
    if (!isSessionActive) {
      setGpsError('Cannot Punch Out without an active Punch In session.');
      return;
    }

    setPunchLoading('PUNCH_OUT');
    try {
      const gps = await captureGpsLocation('PUNCH_OUT');
      const result = await db.punchOutWithGps(employee, gps);
      if (!result.success) {
        setGpsError(result.error || 'Unable to complete Punch Out.');
        return;
      }
      const hours = result.record?.work_hours ?? 0;
      const msg = `Punched Out (${hours} hrs logged) with GPS (${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)} · ±${gps.accuracy}m).`;
      setCheckInSuccess(msg);
      showToast(`Work session completed (${hours} hrs).`);
      setTimeout(() => setCheckInSuccess(null), 5000);
    } catch (err) {
      const message =
        err instanceof GeolocationCaptureError
          ? err.message
          : 'GPS location capture failed. Work session remains open; please enable GPS and retry Punch Out.';
      setGpsError(message);
      setActiveTab('attendance');
    } finally {
      setPunchLoading(null);
    }
  };

  const navItems = [
    { id: 'dashboard', label: '1. My Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'profile', label: '2. My Profile', icon: <User className="w-4 h-4" /> },
    { id: 'attendance', label: '3. My Attendance', icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'salary', label: '4. My Salary', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'payslips', label: '5. My Payslips', icon: <FileText className="w-4 h-4" />, badge: payslips.length },
    { id: 'advances', label: '6. My Advance Requests', icon: <DollarSign className="w-4 h-4" /> },
    { id: 'loans', label: '7. My Loans', icon: <Landmark className="w-4 h-4" /> },
    { id: 'leave', label: '8. My Leave', icon: <Calendar className="w-4 h-4" /> },
    { id: 'shift', label: '9. My Shift', icon: <Clock className="w-4 h-4" /> },
    { id: 'experience', label: '10. My Work Experience', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'documents', label: '11. My Documents', icon: <FileCheck className="w-4 h-4" /> },
    { id: 'announcements', label: '12. Company Notices', icon: <Bell className="w-4 h-4" />, badge: unreadAnnouncementsCount > 0 ? unreadAnnouncementsCount : undefined },
    { id: 'support', label: '13. Help & Support', icon: <LifeBuoy className="w-4 h-4" /> }
  ];

  // Calculate Flash Solar Tenure
  const calculateTenure = () => {
    const joining = new Date(employee.joining_date);
    const now = new Date();
    const diffMonths = (now.getFullYear() - joining.getFullYear()) * 12 + (now.getMonth() - joining.getMonth());
    const years = Math.floor(diffMonths / 12);
    const months = diffMonths % 12;
    return `${years} Years, ${months} Months`;
  };

  // Check if candidate is a registered applicant still pending enrolment
  const matchingApp = (!matchedEmployee && (session.isPendingApplicant || !session.employeeDetails))
    ? (session.applicationDetails ? db.getJobApplicationById(session.applicationDetails.id) || session.applicationDetails : db.getJobApplications().find(a => a.email.toLowerCase() === session.user.email.toLowerCase()))
    : null;

  if (!matchedEmployee && matchingApp && matchingApp.status !== 'Joined' && (!session.employeeDetails || session.isPendingApplicant)) {
    const steps: { key: string; label: string; desc: string }[] = [
      { key: 'Submitted', label: '1. Submitted', desc: 'Application received & logged' },
      { key: 'Under Review', label: '2. Under Review', desc: 'Credentials & technical verification' },
      { key: 'Shortlisted', label: '3. Shortlisted', desc: 'Screened by Engineering Lead' },
      { key: 'Interview Scheduled', label: '4. Interview', desc: 'Technical & site capability round' },
      { key: 'Approved', label: '5. Approved', desc: 'Enrolment & appointment letter' }
    ];

    const getStepState = (stepKey: string) => {
      const order = ['Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Approved', 'Joined'];
      const currentIndex = order.indexOf(matchingApp.status);
      const stepIndex = order.indexOf(stepKey);
      if (matchingApp.status === 'Rejected') return 'rejected';
      if (currentIndex > stepIndex) return 'completed';
      if (currentIndex === stepIndex) return 'current';
      return 'upcoming';
    };

    return (
      <div className="min-h-screen bg-[#FFF9EB]/30 dark:bg-[#0B0F17] flex flex-col font-sans text-neutral-800 dark:text-slate-100 transition-colors">
        {/* Top Tracking Header */}
        <header className="bg-[#20252B] dark:bg-[#0D1320] text-white border-b border-neutral-800 dark:border-slate-800 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={onNavigateHome} className="flex items-center gap-2.5 text-left cursor-pointer">
              <div className="w-9 h-9 rounded-lg bg-[#E9A923] text-[#20252B] flex items-center justify-center font-bold">
                FS
              </div>
              <div>
                <span className="font-outfit font-bold text-base text-white block leading-tight">
                  FLASH SOLAR
                </span>
                <span className="text-[10px] text-[#F6C65B] uppercase tracking-wider block">
                  Candidate Application Tracking Portal
                </span>
              </div>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle variant="dark-surface" />
            <button
              onClick={onNavigateHome}
              className="px-3 py-1.5 text-xs text-neutral-300 hover:text-white cursor-pointer"
            >
              Public Website
            </button>
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-neutral-200 bg-neutral-800 hover:bg-neutral-700 rounded-lg border border-neutral-700 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Tracking Main Container */}
        <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-8 space-y-6">
          {/* Welcome & Status Banner */}
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#236B48] dark:text-emerald-400 mb-2">
                <span className="w-2 h-2 rounded-full bg-[#236B48] dark:bg-emerald-400" />
                <span>Application Enrolment Pipeline</span>
                <span>·</span>
                <span className="font-mono text-neutral-700 dark:text-slate-200 font-bold">{matchingApp.application_number}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold font-outfit text-[#20252B] dark:text-slate-50">
                Welcome, {matchingApp.full_name}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-slate-400 mt-1">
                Preferred Position: <strong className="text-neutral-900 dark:text-slate-100">{matchingApp.preferred_position}</strong> · Applied: {new Date(matchingApp.created_at).toLocaleDateString()}
              </p>
            </div>

            <div className="shrink-0 flex flex-col items-start md:items-end">
              <span className="text-[11px] font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wider">Current Pipeline Status</span>
              <span className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider mt-1 ${
                matchingApp.status === 'Interview Scheduled' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800/60' :
                matchingApp.status === 'Approved' ? 'bg-green-100 dark:bg-emerald-950/60 text-green-900 dark:text-emerald-300 border border-green-300 dark:border-emerald-800/60' :
                matchingApp.status === 'Rejected' ? 'bg-red-100 dark:bg-red-950/60 text-red-900 dark:text-red-300 border border-red-300 dark:border-red-900/60' :
                'bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60'
              }`}>
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{matchingApp.status}</span>
              </span>
            </div>
          </div>

          {/* Pipeline Progress Stepper */}
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-6">
            <h3 className="font-outfit font-bold text-base text-[#20252B] dark:text-slate-50">
              Application Milestones & Review Lifecycle
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {steps.map((st) => {
                const state = getStepState(st.key);
                return (
                  <div
                    key={st.key}
                    className={`p-4 rounded-xl border flex flex-col justify-between transition-all ${
                      state === 'completed'
                        ? 'bg-green-50/50 dark:bg-emerald-950/30 border-green-200 dark:border-emerald-800/60 text-neutral-800 dark:text-slate-200'
                        : state === 'current'
                        ? 'bg-[#FFF9EB] dark:bg-[#E9A923]/10 border-[#E9A923] text-neutral-900 dark:text-slate-50 ring-2 ring-[#E9A923]/30'
                        : 'bg-neutral-50 dark:bg-[#1A2438] border-neutral-200 dark:border-slate-800 text-neutral-400 dark:text-slate-500 opacity-70'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-outfit font-bold text-xs">
                          {st.label}
                        </span>
                        {state === 'completed' && <CheckCircle2 className="w-4 h-4 text-[#236B48] dark:text-emerald-400" />}
                        {state === 'current' && <Clock className="w-4 h-4 text-[#E9A923] animate-pulse" />}
                      </div>
                      <p className="text-[11px] leading-relaxed text-neutral-600 dark:text-slate-400">
                        {st.desc}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-neutral-200/60 dark:border-slate-700/60 text-[10px] font-semibold uppercase tracking-wider">
                      {state === 'completed' ? <span className="text-[#236B48] dark:text-emerald-400">Cleared</span> :
                       state === 'current' ? <span className="text-[#E9A923]">In Progress</span> :
                       <span>Pending</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interview Details if Scheduled */}
          {matchingApp.interview_date && (
            <div className="bg-[#FFF9EB] dark:bg-[#E9A923]/10 rounded-2xl p-6 sm:p-8 border border-[#E9A923]/50 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#E9A923] text-[#20252B] flex items-center justify-center font-bold">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#236B48] dark:text-emerald-400">
                    Confirmed Technical Interview Schedule
                  </div>
                  <h4 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                    Flash Solar Technical Evaluation Round
                  </h4>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="p-3 bg-white dark:bg-[#131B2B] rounded-lg border border-neutral-200 dark:border-slate-800 text-xs">
                  <div className="text-neutral-500 dark:text-slate-400 font-medium">Scheduled Date</div>
                  <div className="font-bold text-neutral-900 dark:text-slate-100 mt-0.5">{matchingApp.interview_date}</div>
                </div>
                <div className="p-3 bg-white dark:bg-[#131B2B] rounded-lg border border-neutral-200 dark:border-slate-800 text-xs">
                  <div className="text-neutral-500 dark:text-slate-400 font-medium">Reporting Time</div>
                  <div className="font-bold text-neutral-900 dark:text-slate-100 mt-0.5">{matchingApp.interview_time || '11:00 AM IST'}</div>
                </div>
                <div className="p-3 bg-white dark:bg-[#131B2B] rounded-lg border border-neutral-200 dark:border-slate-800 text-xs">
                  <div className="text-neutral-500 dark:text-slate-400 font-medium">Interview Venue</div>
                  <div className="font-bold text-neutral-900 dark:text-slate-100 mt-0.5 truncate">{matchingApp.interview_venue || 'Gurugram Corporate Office'}</div>
                </div>
              </div>

              {matchingApp.internal_remarks && (
                <div className="p-3 bg-white dark:bg-[#131B2B] rounded-lg border border-neutral-200 dark:border-slate-800 text-xs text-neutral-700 dark:text-slate-300">
                  <span className="font-semibold text-neutral-900 dark:text-slate-100">Interviewer Instructions: </span>
                  {matchingApp.internal_remarks}
                </div>
              )}
            </div>
          )}

          {/* Candidate Dossier Overview */}
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-slate-800 shadow-sm space-y-4">
            <h4 className="font-outfit font-bold text-base text-[#20252B] dark:text-slate-50">
              Registered Applicant Dossier Details
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              <div className="p-3 rounded-lg bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800">
                <span className="text-neutral-500 dark:text-slate-400 block">Father's Name</span>
                <strong className="text-neutral-900 dark:text-slate-100">{matchingApp.father_name}</strong>
              </div>
              <div className="p-3 rounded-lg bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800">
                <span className="text-neutral-500 dark:text-slate-400 block">Educational Qualification</span>
                <strong className="text-neutral-900 dark:text-slate-100 truncate block">{matchingApp.qualification}</strong>
              </div>
              <div className="p-3 rounded-lg bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800">
                <span className="text-neutral-500 dark:text-slate-400 block">Work Experience</span>
                <strong className="text-neutral-900 dark:text-slate-100">{matchingApp.years_of_experience} Years</strong>
              </div>
              <div className="p-3 rounded-lg bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800">
                <span className="text-neutral-500 dark:text-slate-400 block">Mobile Number</span>
                <strong className="text-neutral-900 dark:text-slate-100">{matchingApp.phone}</strong>
              </div>
              <div className="p-3 rounded-lg bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800">
                <span className="text-neutral-500 dark:text-slate-400 block">Registered Email</span>
                <strong className="text-neutral-900 dark:text-slate-100">{matchingApp.email}</strong>
              </div>
              <div className="p-3 rounded-lg bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800">
                <span className="text-neutral-500 dark:text-slate-400 block">Expected Gross Salary</span>
                <strong className="text-neutral-900 dark:text-slate-100">₹{matchingApp.expected_salary.toLocaleString()} / mo</strong>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800 text-xs">
              <span className="text-neutral-500 dark:text-slate-400 block mb-1">Residential Address</span>
              <span className="text-neutral-800 dark:text-slate-200">{matchingApp.current_address}</span>
            </div>

            <div className="pt-2 flex items-center justify-between text-xs text-neutral-500 dark:text-slate-400 border-t border-neutral-100 dark:border-slate-800">
              <span className="flex items-center gap-1.5 text-[#236B48] dark:text-emerald-400">
                <Shield className="w-4 h-4" />
                <span>Statutory Regulations & Site Safety Standards v2.0 Accepted</span>
              </span>
              <span>Need help? Contact <strong className="text-neutral-800 dark:text-slate-200">careers@flashsolar.in</strong></span>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B0F17] flex flex-col md:flex-row text-neutral-800 dark:text-slate-100 font-sans transition-colors">
      
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 lg:w-72 bg-[#20252B] dark:bg-[#0D1320] text-neutral-300 flex flex-col justify-between border-r border-neutral-800 dark:border-slate-800 shrink-0">
        <div>
          {/* Brand Wordmark */}
          <div className="p-6 border-b border-neutral-800 dark:border-slate-800 flex items-center justify-between">
            <button onClick={onNavigateHome} className="flex items-center gap-3 text-left cursor-pointer">
              <div className="w-9 h-9 rounded-lg bg-[#E9A923] text-[#20252B] flex items-center justify-center font-bold">
                FS
              </div>
              <div>
                <span className="font-outfit font-bold text-base text-white block leading-tight">
                  FLASH SOLAR
                </span>
                <span className="text-[10px] text-[#F6C65B] uppercase tracking-wider block">
                  Employee Self-Service
                </span>
              </div>
            </button>
          </div>

          {/* Employee Badge */}
          <div className="p-4 mx-4 mt-4 bg-neutral-800/80 dark:bg-[#131B2B] rounded-xl border border-neutral-700/60 dark:border-slate-800 text-xs">
            <div className="text-[11px] text-[#E9A923] font-semibold uppercase tracking-wider">
              {employee.employee_id}
            </div>
            <div className="font-bold text-white text-sm mt-0.5 truncate">
              {employee.full_name}
            </div>
            <div className="text-[11px] text-neutral-400 truncate mt-0.5">
              {employee.designation_id}
            </div>
            <div className="mt-2 pt-2 border-t border-neutral-700 dark:border-slate-800 flex items-center justify-between text-[10px] text-emerald-400">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {employee.employment_status}
              </span>
              <span className="text-neutral-400">{employee.work_location}</span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-1 max-h-[calc(100vh-280px)] overflow-y-auto text-xs font-medium">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as EmployeeTab)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#E9A923] text-[#20252B] font-bold shadow-sm'
                      : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3 truncate">
                    <span className={isActive ? 'text-[#20252B]' : 'text-[#E9A923]'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </div>

                  {item.badge !== undefined && (
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isActive ? 'bg-[#20252B] text-white' : 'bg-neutral-800 dark:bg-slate-800 text-neutral-300'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-neutral-800 dark:border-slate-800 space-y-2">
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-neutral-300 hover:text-white bg-neutral-800 dark:bg-slate-800/80 hover:bg-red-950/80 rounded-lg transition-colors border border-neutral-700 dark:border-slate-700 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out Portal</span>
          </button>
        </div>
      </aside>

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        {/* Header Bar */}
        <header className="bg-white dark:bg-[#131B2B] border-b border-neutral-200 dark:border-slate-800 px-6 py-4 sticky top-0 z-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-slate-400">
            <span>Employee Portal</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-neutral-900 dark:text-slate-100 capitalize">
              {activeTab}
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <ThemeToggle />

            <button
              onClick={onNavigateHome}
              className="text-xs font-semibold text-neutral-600 dark:text-slate-300 hover:text-[#20252B] dark:hover:text-white px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-slate-700 hover:bg-neutral-50 dark:hover:bg-slate-800 transition-colors hidden sm:block cursor-pointer"
            >
              Public Website
            </button>

            {/* Quick GPS Punch Action */}
            {!todayAttendance ? (
              <button
                onClick={handlePunchIn}
                disabled={punchLoading !== null}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] disabled:opacity-60 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                {punchLoading === 'PUNCH_IN' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Navigation className="w-3.5 h-3.5" />
                )}
                <span>{punchLoading === 'PUNCH_IN' ? 'Acquiring GPS...' : 'Punch In (GPS)'}</span>
              </button>
            ) : isSessionActive ? (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 rounded-lg">
                  <span className="w-2 h-2 rounded-full bg-[#236B48] dark:bg-emerald-400 animate-pulse" />
                  <span>Active since {formatClockTime(todayAttendance.punch_in_time, todayAttendance.check_in)}</span>
                </span>
                <button
                  onClick={handlePunchOut}
                  disabled={punchLoading !== null}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#20252B] dark:bg-slate-800 hover:bg-neutral-800 dark:hover:bg-slate-700 disabled:opacity-60 rounded-lg shadow-sm transition-colors cursor-pointer"
                >
                  {punchLoading === 'PUNCH_OUT' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E9A923]" />
                  ) : (
                    <LogOut className="w-3.5 h-3.5 text-[#E9A923]" />
                  )}
                  <span>{punchLoading === 'PUNCH_OUT' ? 'Capturing GPS...' : 'Punch Out (GPS)'}</span>
                </button>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 rounded-lg">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#236B48] dark:text-emerald-400" />
                <span>Completed ({todayAttendance.work_hours}h)</span>
              </span>
            )}
          </div>
        </header>

        {/* Viewport Content */}
        <main className="p-4 sm:p-8 space-y-6 sm:space-y-8 flex-1">
          
          {checkInSuccess && (
            <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-200 text-xs rounded-xl flex items-center gap-2.5 shadow-sm">
              <CheckCircle2 className="w-4 h-4 text-[#236B48] dark:text-emerald-400 shrink-0" />
              <span className="font-medium">{checkInSuccess}</span>
            </div>
          )}

          {gpsError && activeTab !== 'attendance' && (
            <div className="p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-900/60 text-red-900 dark:text-red-200 text-xs rounded-xl flex items-start justify-between gap-3 shadow-sm">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold">GPS Location Required for Attendance</strong>
                  <span className="block mt-0.5">{gpsError}</span>
                </div>
              </div>
              <button onClick={() => setGpsError(null)} className="text-red-500 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* TAB 1: MY DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              
              {/* Welcome Card */}
              <div className="bg-gradient-to-r from-[#20252B] to-[#2E3640] dark:from-[#131B2B] dark:to-[#1A2438] text-white rounded-2xl p-6 sm:p-8 shadow-md border border-neutral-700 dark:border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-widest text-[#F6C65B]">
                    Flash Solar Technical Personnel
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold font-outfit text-white mt-1">
                    Welcome back, {employee.full_name}
                  </h1>
                  <p className="text-xs text-neutral-300 mt-1">
                    {employee.designation_id} · {employee.department_id} · Reporting to {employee.reporting_manager}
                  </p>
                </div>

                <div className="bg-neutral-800/90 dark:bg-[#0B0F17]/80 p-4 rounded-xl border border-neutral-600 dark:border-slate-700 text-right">
                  <span className="text-[11px] text-neutral-400 block">Flash Solar Service Duration</span>
                  <span className="font-outfit font-bold text-lg text-[#E9A923] block mt-0.5">{calculateTenure()}</span>
                  <span className="text-[10px] text-neutral-400">Joined on {employee.joining_date}</span>
                </div>
              </div>

              {/* 4 Summary Metric Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                
                <div className="p-5 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm">
                  <span className="text-[11px] font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wider block">
                    Days Present (This Month)
                  </span>
                  <div className="font-outfit font-extrabold text-2xl text-[#20252B] dark:text-slate-50 mt-1 tabular-nums">
                    {attendanceList.filter(a => a.status === 'Present' || a.status === 'On Site Duty').length} / 26
                  </div>
                  <span className="text-[10px] text-neutral-400 dark:text-slate-500 mt-1 block">Payable working days</span>
                </div>

                <div className="p-5 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm">
                  <span className="text-[11px] font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wider block">
                    Available Leave Balance
                  </span>
                  <div className="font-outfit font-extrabold text-2xl text-[#236B48] dark:text-emerald-400 mt-1 tabular-nums">
                    {(leaveBalance.casual_leave_quota - leaveBalance.casual_leave_taken) + (leaveBalance.sick_leave_quota - leaveBalance.sick_leave_taken) + (leaveBalance.earned_leave_quota - leaveBalance.earned_leave_taken)} Days
                  </div>
                  <span className="text-[10px] text-neutral-400 dark:text-slate-500 mt-1 block">Casual + Sick + Earned</span>
                </div>

                <div className="p-5 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm">
                  <span className="text-[11px] font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wider block">
                    Current Monthly Net Salary
                  </span>
                  <div className="font-outfit font-extrabold text-2xl text-[#E9A923] mt-1 tabular-nums">
                    ₹{payslips[0]?.net_salary.toLocaleString() || '38,074'}
                  </div>
                  <span className="text-[10px] text-neutral-400 dark:text-slate-500 mt-1 block">{payslips[0]?.month_year || 'November 2026'}</span>
                </div>

                <div className="p-5 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm">
                  <span className="text-[11px] font-semibold text-neutral-500 dark:text-slate-400 uppercase tracking-wider block">
                    Active Advances / Loans
                  </span>
                  <div className="font-outfit font-extrabold text-2xl text-neutral-800 dark:text-slate-100 mt-1 tabular-nums">
                    ₹{(advances.reduce((s, a) => s + (a.status === 'Active' ? a.outstanding_balance : 0), 0) + loans.reduce((s, l) => s + (l.status === 'Active' ? l.outstanding_balance : 0), 0)).toLocaleString()}
                  </div>
                  <span className="text-[10px] text-neutral-400 dark:text-slate-500 mt-1 block">Remaining recovery balance</span>
                </div>

              </div>

              {/* 2-Column Split: Recent Payslips & Company Circulars */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Recent Payslips */}
                <div className="bg-white dark:bg-[#131B2B] p-6 rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                      Recent Monthly Payslips
                    </h3>
                    <button onClick={() => setActiveTab('payslips')} className="text-xs font-semibold text-[#E9A923] hover:underline cursor-pointer">
                      View All
                    </button>
                  </div>

                  <div className="divide-y divide-neutral-100 dark:divide-slate-800 text-xs">
                    {payslips.slice(0, 3).map((slip) => (
                      <div key={slip.id} className="py-3 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-neutral-900 dark:text-slate-100">{slip.month_year}</div>
                          <div className="text-neutral-500 dark:text-slate-400 text-[11px]">
                            Payable Days: {slip.payable_days} · Gross: ₹{slip.gross_earnings.toLocaleString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-[#236B48] dark:text-emerald-400 tabular-nums">
                            ₹{slip.net_salary.toLocaleString()}
                          </span>
                          <button
                            onClick={() => setSelectedPayslip(slip)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-[#20252B] dark:text-[#F6C65B] bg-[#FFF9EB] dark:bg-[#E9A923]/15 hover:bg-[#E9A923] dark:hover:bg-[#E9A923] dark:hover:text-[#20252B] rounded border border-[#E9A923]/40 transition-colors cursor-pointer"
                          >
                            Print Slip
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Company Circulars */}
                <div className="bg-white dark:bg-[#131B2B] p-6 rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
                      Operational Notices & Circulars
                    </h3>
                    <span className="text-xs text-neutral-400 dark:text-slate-500 font-mono">Head Office</span>
                  </div>

                  <div className="space-y-3">
                    {announcements.map((ann) => (
                      <div key={ann.id} className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-neutral-900 dark:text-slate-100">{ann.title}</span>
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            ann.priority === 'Urgent' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300' : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-300'
                          }`}>
                            {ann.priority}
                          </span>
                        </div>
                        <p className="text-neutral-600 dark:text-slate-300 text-[11px] line-clamp-2">{ann.content}</p>
                        <div className="text-[10px] text-neutral-400 dark:text-slate-500 pt-1">
                          By {ann.author_name} · {new Date(ann.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: MY PROFILE */}
          {activeTab === 'profile' && (
            <div className="bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6 max-w-4xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold font-outfit text-[#20252B] dark:text-slate-50">
                    Employee Profile & Official Dossier
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                    Detailed personal, family, educational, and service records maintained by Flash Solar HRMS.
                  </p>
                </div>

                {!isEditingProfile ? (
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Edit My Details</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingProfile(false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-neutral-600 dark:text-slate-300 bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                )}
              </div>

              {/* Personal & Contact Grid (View or Edit Mode) */}
              {isEditingProfile ? (
                <form onSubmit={handleSaveProfile} className="space-y-4 pt-4 border-t border-neutral-100 dark:border-slate-800 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Mobile Phone *</label>
                      <input
                        type="text"
                        required
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, phone: e.target.value }))}
                        className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                        placeholder="+91 98765 43210"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Blood Group</label>
                      <input
                        type="text"
                        value={profileForm.blood_group}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, blood_group: e.target.value }))}
                        className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                        placeholder="e.g. O+, B+"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Marital Status</label>
                      <select
                        value={profileForm.marital_status}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, marital_status: e.target.value as EmployeeDetails['marital_status'] }))}
                        className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                      >
                        <option value="Single">Single</option>
                        <option value="Married">Married</option>
                        <option value="Divorced">Divorced</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Emergency Contact Name</label>
                      <input
                        type="text"
                        value={profileForm.emergency_contact_name}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, emergency_contact_name: e.target.value }))}
                        className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                        placeholder="Relative name & relation"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Emergency Contact Phone</label>
                      <input
                        type="text"
                        value={profileForm.emergency_contact_phone}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, emergency_contact_phone: e.target.value }))}
                        className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                        placeholder="+91 98111 22233"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Current Residential Address</label>
                      <textarea
                        rows={2}
                        value={profileForm.current_address}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, current_address: e.target.value }))}
                        className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                        placeholder="Local residential address..."
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Permanent Hometown Address</label>
                      <textarea
                        rows={2}
                        value={profileForm.permanent_address}
                        onChange={(e) => setProfileForm(prev => ({ ...prev, permanent_address: e.target.value }))}
                        className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                        placeholder="Permanent hometown address..."
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingProfile(false)}
                      className="px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-slate-300 bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-colors cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save My Details</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-neutral-100 dark:border-slate-800 text-xs sm:text-sm">
                  
                  <div className="space-y-3">
                    <h4 className="font-outfit font-bold text-xs uppercase tracking-wider text-neutral-400 dark:text-slate-500">
                      Personal Information
                    </h4>
                    <div className="space-y-1.5 text-neutral-700 dark:text-slate-300">
                      <div>Full Name: <strong className="text-neutral-900 dark:text-slate-100">{employee.full_name}</strong></div>
                      <div>Father's Name: <strong className="text-neutral-900 dark:text-slate-100">{employee.father_name || '—'}</strong></div>
                      <div>Date of Birth: <strong className="text-neutral-900 dark:text-slate-100">{employee.dob || '—'}</strong></div>
                      <div>Gender: <strong className="text-neutral-900 dark:text-slate-100">{employee.gender}</strong></div>
                      <div>Blood Group: <strong className="text-neutral-900 dark:text-slate-100">{employee.blood_group || 'Not Set'}</strong></div>
                      <div>Marital Status: <strong className="text-neutral-900 dark:text-slate-100">{employee.marital_status}</strong></div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-outfit font-bold text-xs uppercase tracking-wider text-neutral-400 dark:text-slate-500">
                      Contact & Emergency Contact
                    </h4>
                    <div className="space-y-1.5 text-neutral-700 dark:text-slate-300">
                      <div>Official Email: <strong className="text-neutral-900 dark:text-slate-100">{employee.email}</strong></div>
                      <div>Mobile Phone: <strong className="text-neutral-900 dark:text-slate-100">{employee.phone || '—'}</strong></div>
                      <div>Emergency Contact: <strong className="text-neutral-900 dark:text-slate-100">{employee.emergency_contact_name || '—'} {employee.emergency_contact_phone ? `(${employee.emergency_contact_phone})` : ''}</strong></div>
                      <div className="pt-1 text-xs">
                        <strong className="text-neutral-900 dark:text-slate-100">Current Address:</strong> {employee.current_address || '—'}
                      </div>
                      <div className="text-xs">
                        <strong className="text-neutral-900 dark:text-slate-100">Permanent Address:</strong> {employee.permanent_address || '—'}
                      </div>
                    </div>
                  </div>

                </div>
              )}

              {/* Family Details */}
              <div className="pt-6 border-t border-neutral-100 dark:border-slate-800">
                <h4 className="font-outfit font-bold text-xs uppercase tracking-wider text-neutral-400 dark:text-slate-500 mb-3">
                  Family Members & Dependents
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  {employee.family_details?.map((fam, idx) => (
                    <div key={idx} className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-neutral-200 dark:border-slate-800">
                      <div className="font-bold text-neutral-900 dark:text-slate-100">{fam.name} ({fam.relation})</div>
                      <div className="text-neutral-500 dark:text-slate-400 mt-0.5">Contact: {fam.contact} · {fam.occupation || 'N/A'}</div>
                    </div>
                  )) || <div className="text-neutral-400 dark:text-slate-500">No family records added.</div>}
                </div>
              </div>

              {/* Education & Qualifications */}
              <div className="pt-6 border-t border-neutral-100 dark:border-slate-800">
                <h4 className="font-outfit font-bold text-xs uppercase tracking-wider text-neutral-400 dark:text-slate-500 mb-3">
                  Educational Qualifications
                </h4>
                <div className="space-y-2 text-xs">
                  {employee.education_details?.map((edu, idx) => (
                    <div key={idx} className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-neutral-200 dark:border-slate-800 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-neutral-900 dark:text-slate-100">{edu.degree}</span>
                        <span className="text-neutral-500 dark:text-slate-400 block">{edu.institution}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-semibold text-neutral-800 dark:text-slate-200">{edu.score_percentage}</span>
                        <span className="text-neutral-400 dark:text-slate-500 block">Class of {edu.passing_year}</span>
                      </div>
                    </div>
                  )) || <div className="text-neutral-400 dark:text-slate-500">No education records added.</div>}
                </div>
              </div>

            </div>
          )}

          {/* TAB 3: MY ATTENDANCE */}
          {activeTab === 'attendance' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold font-outfit text-[#20252B] dark:text-slate-50">
                    GPS Attendance Terminal & Duty History
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                    Punch In and Punch Out with live device GPS verification. Assigned Site: <strong className="text-neutral-700 dark:text-slate-200">{employee.work_location}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <ExportButtons
                    report={{
                      filename: `My_Attendance_${employee.employee_id}`,
                      title: `Personal Attendance & Duty Log — ${employee.full_name}`,
                      subtitle: `Employee ID: ${employee.employee_id} · Site: ${employee.work_location}`,
                      sheetName: 'My Attendance',
                      summaryMetrics: [
                        { label: 'Records', value: String(attendanceList.length) },
                        {
                          label: 'Total Hours',
                          value: `${Math.round(attendanceList.reduce((s, a) => s + (Number(a.work_hours) || 0), 0) * 10) / 10} hrs`
                        }
                      ],
                      headers: ['Date', 'Punch In', 'Punch Out', 'Work Hours', 'Status', 'GPS Verification', 'Site Location'],
                      rows: attendanceList.map(a => [
                        a.attendance_date || a.date,
                        a.punch_in_time || a.check_in || '—',
                        a.punch_out_time || a.check_out || '—',
                        a.work_hours,
                        a.attendance_status || a.status,
                        a.location_verification_status || 'Unverified',
                        a.site_location
                      ]),
                      auth: employeeExportAuth
                    }}
                    onToast={showToast}
                    size="sm"
                  />
                  <button
                    onClick={() => setShowAttendanceCorrectionModal(true)}
                    className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-[#20252B] dark:text-[#F6C65B] bg-[#FFF9EB] dark:bg-[#E9A923]/15 hover:bg-[#E9A923] dark:hover:bg-[#E9A923] dark:hover:text-[#20252B] border border-[#E9A923]/50 rounded-lg transition-colors cursor-pointer"
                  >
                    Request Attendance Correction
                  </button>
                </div>
              </div>

              {/* Mobile-First GPS Attendance Punch Card */}
              <div className="bg-white dark:bg-[#131B2B] rounded-2xl border border-neutral-200 dark:border-slate-800 shadow-sm p-5 sm:p-7 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100 dark:border-slate-800">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400 block">
                      Current Attendance Status · {todayStr}
                    </span>
                    <div className="flex items-center gap-2.5 mt-1">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                          isSessionCompleted
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/60'
                            : isSessionActive
                              ? 'bg-[#FFF9EB] dark:bg-[#E9A923]/15 text-amber-950 dark:text-[#F6C65B] border border-[#E9A923]'
                              : 'bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-slate-300 border border-neutral-200 dark:border-slate-700'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            isSessionCompleted
                              ? 'bg-[#236B48] dark:bg-emerald-400'
                              : isSessionActive
                                ? 'bg-[#E9A923] animate-pulse'
                                : 'bg-neutral-400 dark:bg-slate-500'
                          }`}
                        />
                        {isSessionCompleted
                          ? 'COMPLETED (Session Closed)'
                          : isSessionActive
                            ? 'ACTIVE (On Duty)'
                            : 'NOT PUNCHED IN'}
                      </span>

                      {todayAttendance?.location_verification_status && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-[#236B48] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {todayAttendance.location_verification_status}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Android Touch-Friendly Punch Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={handlePunchIn}
                      disabled={punchLoading !== null || Boolean(todayAttendance)}
                      className="min-h-[48px] px-5 py-3 rounded-xl font-outfit font-bold text-sm flex items-center justify-center gap-2 bg-[#236B48] hover:bg-[#1C573B] text-white shadow-sm disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
                    >
                      {punchLoading === 'PUNCH_IN' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Navigation className="w-4 h-4" />
                      )}
                      <span>{punchLoading === 'PUNCH_IN' ? 'Verifying GPS...' : 'Punch In'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePunchOut}
                      disabled={punchLoading !== null || !isSessionActive}
                      className="min-h-[48px] px-5 py-3 rounded-xl font-outfit font-bold text-sm flex items-center justify-center gap-2 bg-[#E9A923] hover:bg-[#F6C65B] text-[#20252B] shadow-sm disabled:opacity-45 disabled:cursor-not-allowed transition-all cursor-pointer"
                    >
                      {punchLoading === 'PUNCH_OUT' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <LogOut className="w-4 h-4" />
                      )}
                      <span>{punchLoading === 'PUNCH_OUT' ? 'Verifying GPS...' : 'Punch Out'}</span>
                    </button>
                  </div>
                </div>

                {/* Clear GPS Permission / Signal Error Box */}
                {gpsError && (
                  <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-900/60 text-red-900 dark:text-red-200 text-xs flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                    <div className="space-y-1 flex-1">
                      <strong className="block text-sm font-bold text-red-950 dark:text-red-100">
                        GPS Verification Failed — Attendance Not Recorded
                      </strong>
                      <p className="leading-relaxed">{gpsError}</p>
                      <p className="text-[11px] text-red-800 dark:text-red-300/90">
                        Flash Solar requires exact browser GPS permission (high accuracy). IP-based location fallback is disabled for audit integrity.
                      </p>
                    </div>
                  </div>
                )}

                {/* Today's Session Telemetry */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400 block">
                      Today&apos;s Punch-In Time
                    </span>
                    <div className="font-outfit font-extrabold text-xl text-[#20252B] dark:text-slate-50 tabular-nums">
                      {todayAttendance ? formatClockTime(todayAttendance.punch_in_time, todayAttendance.check_in) : '—'}
                    </div>
                    <div className="text-[11px] text-neutral-600 dark:text-slate-400 font-mono">
                      {todayAttendance?.punch_in_latitude != null
                        ? `${formatCoordinates(todayAttendance.punch_in_latitude, todayAttendance.punch_in_longitude)} (±${todayAttendance.punch_in_accuracy ?? '—'}m)`
                        : 'GPS not yet captured'}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-neutral-50 dark:bg-[#1A2438] border border-neutral-200 dark:border-slate-800 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-slate-400 block">
                      Today&apos;s Punch-Out Time
                    </span>
                    <div className="font-outfit font-extrabold text-xl text-[#20252B] dark:text-slate-50 tabular-nums">
                      {todayAttendance?.punch_out_time || todayAttendance?.check_out
                        ? formatClockTime(todayAttendance.punch_out_time, todayAttendance.check_out)
                        : '—'}
                    </div>
                    <div className="text-[11px] text-neutral-600 dark:text-slate-400 font-mono">
                      {todayAttendance?.punch_out_latitude != null
                        ? `${formatCoordinates(todayAttendance.punch_out_latitude, todayAttendance.punch_out_longitude)} (±${todayAttendance.punch_out_accuracy ?? '—'}m)`
                        : isSessionActive
                          ? 'Awaiting Punch Out'
                          : '—'}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-[#FFF9EB] dark:bg-[#E9A923]/10 border border-[#E9A923]/40 space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-600 dark:text-slate-300 block">
                      Total Working Hours
                    </span>
                    <div className="font-outfit font-extrabold text-xl text-[#236B48] dark:text-emerald-400 tabular-nums">
                      {todayAttendance ? `${liveWorkHours.toFixed(2)} hrs` : '0.00 hrs'}
                    </div>
                    <div className="text-[11px] text-neutral-600 dark:text-slate-400">
                      {isSessionActive
                        ? 'Live session timer running'
                        : isSessionCompleted
                          ? 'Session completed & locked'
                          : 'Punch In with GPS to begin shift'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile-Friendly Attendance History Cards (< md) */}
              <div className="space-y-3 md:hidden">
                <h3 className="font-outfit font-bold text-sm text-[#20252B] dark:text-slate-100">
                  Attendance History ({attendanceList.length})
                </h3>
                {attendanceList.length === 0 ? (
                  <div className="p-6 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 text-center text-xs text-neutral-500 dark:text-slate-400">
                    No attendance records logged yet.
                  </div>
                ) : (
                  attendanceList.map((att) => (
                    <div key={att.id} className="p-4 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-[#20252B] dark:text-slate-100">
                          {att.attendance_date || att.date}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            att.attendance_status === 'COMPLETED' || att.status === 'Present' || att.status === 'On Site Duty'
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-[#236B48] dark:text-emerald-300'
                              : att.attendance_status === 'ACTIVE'
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300'
                                : 'bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-slate-300'
                          }`}
                        >
                          {att.attendance_status || att.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2 rounded bg-neutral-50 dark:bg-[#1A2438]">
                          <span className="text-neutral-500 dark:text-slate-400 block">Punch In</span>
                          <strong className="font-mono text-neutral-900 dark:text-slate-100">
                            {formatClockTime(att.punch_in_time, att.check_in)}
                          </strong>
                          {att.punch_in_latitude != null && (
                            <span className="block font-mono text-[10px] text-neutral-500 dark:text-slate-400 truncate">
                              {formatCoordinates(att.punch_in_latitude, att.punch_in_longitude)}
                            </span>
                          )}
                        </div>
                        <div className="p-2 rounded bg-neutral-50 dark:bg-[#1A2438]">
                          <span className="text-neutral-500 dark:text-slate-400 block">Punch Out</span>
                          <strong className="font-mono text-neutral-900 dark:text-slate-100">
                            {att.punch_out_time || att.check_out
                              ? formatClockTime(att.punch_out_time, att.check_out)
                              : 'Active'}
                          </strong>
                          {att.punch_out_latitude != null && (
                            <span className="block font-mono text-[10px] text-neutral-500 dark:text-slate-400 truncate">
                              {formatCoordinates(att.punch_out_latitude, att.punch_out_longitude)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-neutral-100 dark:border-slate-800 text-[11px]">
                        <span className="font-semibold text-neutral-800 dark:text-slate-200 tabular-nums">
                          {att.work_hours} hrs {att.overtime_hours > 0 ? `(+${att.overtime_hours}h OT)` : ''}
                        </span>
                        <span className="text-[#236B48] dark:text-emerald-400 font-medium">
                          {att.location_verification_status || att.site_location}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Desktop Attendance History Table */}
              <div className="hidden md:block bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 overflow-x-auto shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 dark:bg-[#1A2438] border-b border-neutral-200 dark:border-slate-800 text-neutral-500 dark:text-slate-400 uppercase font-semibold">
                    <tr>
                      <th className="px-4 py-3.5">Date</th>
                      <th className="px-4 py-3.5">Punch In</th>
                      <th className="px-4 py-3.5">Punch Out</th>
                      <th className="px-4 py-3.5">Work Hours</th>
                      <th className="px-4 py-3.5">GPS Coordinates</th>
                      <th className="px-4 py-3.5">GPS Verification</th>
                      <th className="px-4 py-3.5">Session Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-slate-800">
                    {attendanceList.map((att) => (
                      <tr key={att.id} className="hover:bg-neutral-50 dark:hover:bg-slate-800/50">
                        <td className="px-4 py-3.5 font-mono font-semibold text-neutral-900 dark:text-slate-100">
                          {att.attendance_date || att.date}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-neutral-800 dark:text-slate-200">
                          {formatClockTime(att.punch_in_time, att.check_in)}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-neutral-800 dark:text-slate-200">
                          {att.punch_out_time || att.check_out
                            ? formatClockTime(att.punch_out_time, att.check_out)
                            : '—'}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums font-semibold text-neutral-900 dark:text-slate-100">
                          {att.work_hours} hrs
                          {att.overtime_hours > 0 && (
                            <span className="block text-[10px] text-[#E9A923]">+{att.overtime_hours}h OT</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-[11px] text-neutral-600 dark:text-slate-400">
                          {att.punch_in_latitude != null && att.punch_in_longitude != null ? (
                            <a
                              href={buildGoogleMapsPinUrl(att.punch_in_latitude, att.punch_in_longitude)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#236B48] dark:text-emerald-400 hover:underline"
                            >
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span>{formatCoordinates(att.punch_in_latitude, att.punch_in_longitude)}</span>
                              <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          ) : (
                            <span>{att.site_location}</span>
                          )}
                          {att.punch_in_accuracy != null && (
                            <span className="block text-[10px] text-neutral-400 dark:text-slate-500">
                              In: ±{att.punch_in_accuracy}m
                              {att.punch_out_accuracy != null ? ` · Out: ±${att.punch_out_accuracy}m` : ''}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="text-[11px] font-medium text-neutral-700 dark:text-slate-300">
                            {att.location_verification_status || 'Standard Log'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                              att.attendance_status === 'COMPLETED' || att.status === 'Present' || att.status === 'On Site Duty'
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                : att.attendance_status === 'ACTIVE' || att.status === 'Late Arrival'
                                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                                  : 'bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-slate-300'
                            }`}
                          >
                            {att.attendance_status || att.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: MY SALARY STRUCTURE */}
          {activeTab === 'salary' && (
            <div className="bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6 max-w-3xl">
              <div>
                <h2 className="text-2xl font-bold font-outfit text-[#20252B] dark:text-slate-50">
                  Official Salary Structure & CTC Breakdown
                </h2>
                <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                  Assigned compensation structure as per Flash Solar corporate compensation policies.
                </p>
              </div>

              <div className="p-4 bg-[#FFF9EB] dark:bg-[#E9A923]/10 rounded-xl border border-[#E9A923]/40 flex items-center justify-between">
                <div>
                  <span className="text-xs text-neutral-500 dark:text-slate-400">Grade & Structure</span>
                  <div className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">{salaryStructure.name}</div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-neutral-500 dark:text-slate-400">Overtime Rate</span>
                  <div className="font-bold text-sm text-[#236B48] dark:text-emerald-400">₹{salaryStructure.overtime_hourly_rate}/hour</div>
                </div>
              </div>

              {/* Earnings Table */}
              <div className="space-y-3">
                <h4 className="font-outfit font-bold text-xs uppercase tracking-wider text-neutral-400 dark:text-slate-500">
                  Fixed Monthly Earnings
                </h4>
                <div className="divide-y divide-neutral-100 dark:divide-slate-800 text-xs text-neutral-700 dark:text-slate-300">
                  <div className="py-2.5 flex justify-between">
                    <span>Basic Salary</span>
                    <strong className="font-mono text-neutral-900 dark:text-slate-100">₹{salaryStructure.basic_salary.toLocaleString()}</strong>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span>House Rent Allowance (HRA)</span>
                    <strong className="font-mono text-neutral-900 dark:text-slate-100">₹{salaryStructure.hra.toLocaleString()}</strong>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span>Travel / Conveyance Allowance</span>
                    <strong className="font-mono text-neutral-900 dark:text-slate-100">₹{salaryStructure.travel_allowance.toLocaleString()}</strong>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span>Special Allowance</span>
                    <strong className="font-mono text-neutral-900 dark:text-slate-100">₹{salaryStructure.special_allowance.toLocaleString()}</strong>
                  </div>
                  <div className="py-2.5 flex justify-between">
                    <span>Other Site / Field Allowances</span>
                    <strong className="font-mono text-neutral-900 dark:text-slate-100">₹{salaryStructure.other_allowances.toLocaleString()}</strong>
                  </div>
                  <div className="py-3 flex justify-between text-sm font-bold bg-neutral-50 dark:bg-[#1A2438] px-2 rounded text-neutral-900 dark:text-slate-50">
                    <span>Total Monthly Gross Base</span>
                    <span className="text-[#20252B] dark:text-[#F6C65B] font-mono">
                      ₹{(salaryStructure.basic_salary + salaryStructure.hra + salaryStructure.travel_allowance + salaryStructure.special_allowance + salaryStructure.other_allowances).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Deductions Rule */}
              <div className="space-y-3 pt-4 border-t border-neutral-100 dark:border-slate-800">
                <h4 className="font-outfit font-bold text-xs uppercase tracking-wider text-neutral-400 dark:text-slate-500">
                  Statutory Deductions & Social Security
                </h4>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-transparent dark:border-slate-800">
                    <span className="text-neutral-500 dark:text-slate-400 block">Provident Fund (PF Employee)</span>
                    <strong className="text-neutral-900 dark:text-slate-100">{salaryStructure.pf_deduction_percent}% of Basic</strong>
                  </div>
                  <div className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-transparent dark:border-slate-800">
                    <span className="text-neutral-500 dark:text-slate-400 block">Employees' State Insurance (ESI)</span>
                    <strong className="text-neutral-900 dark:text-slate-100">{salaryStructure.esi_deduction_percent > 0 ? `${salaryStructure.esi_deduction_percent}% of Gross` : 'Exempted (> ₹21,000)'}</strong>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 5: MY PAYSLIPS */}
          {activeTab === 'payslips' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold font-outfit text-[#20252B] dark:text-slate-50">
                    Monthly Payslips & Statements
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                    Official payslips generated from certified attendance, overtime, and statutory deductions.
                  </p>
                </div>
                <ExportButtons
                  report={{
                    filename: `My_Payslips_Summary_${employee.employee_id}`,
                    title: `Salary Statements Summary — ${employee.full_name}`,
                    subtitle: `Employee ID: ${employee.employee_id}`,
                    sheetName: 'Payslip History',
                    headers: ['Period', 'Payable Days', 'OT Hours', 'Gross Earnings (INR)', 'Total Deductions (INR)', 'Net Salary (INR)', 'Status'],
                    rows: payslips.map(s => [
                      s.period_name || s.month_year,
                      s.payable_days,
                      s.overtime_hours,
                      s.gross_salary ?? s.gross_earnings,
                      s.total_deductions,
                      s.net_salary,
                      s.status
                    ]),
                    auth: employeeExportAuth
                  }}
                  onToast={showToast}
                  size="sm"
                  disabled={payslips.length === 0}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {payslips.map((slip) => (
                  <div key={slip.id} className="bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 p-6 space-y-4 shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-outfit font-bold text-lg text-neutral-900 dark:text-slate-50">{slip.month_year}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                          {slip.status}
                        </span>
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-slate-400 mt-1">
                        Payable Days: {slip.payable_days} · OT: {slip.overtime_hours} hrs
                      </div>

                      <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-slate-800 space-y-1.5 text-xs">
                        <div className="flex justify-between text-neutral-600 dark:text-slate-300">
                          <span>Gross Earnings:</span>
                          <span className="font-mono">₹{slip.gross_earnings.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-neutral-600 dark:text-slate-300">
                          <span>Total Deductions:</span>
                          <span className="font-mono text-red-600 dark:text-red-400">-₹{slip.total_deductions.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-sm font-bold pt-2 border-t border-neutral-100 dark:border-slate-800 text-neutral-900 dark:text-slate-100">
                          <span>Net Take-Home:</span>
                          <span className="font-mono text-[#236B48] dark:text-emerald-400">₹{slip.net_salary.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setSelectedPayslip(slip)}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-800 dark:text-slate-100 bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 rounded-lg transition-all cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View Slip</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = exportPayslipToPDF(slip, employeeExportAuth);
                          showToast(
                            res.ok
                              ? `Downloaded official PDF payslip (${res.filename}).`
                              : res.error || 'Unable to download payslip PDF.'
                          );
                        }}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Download PDF</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: MY ADVANCE REQUESTS */}
          {activeTab === 'advances' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold font-outfit text-[#20252B] dark:text-slate-50">
                    Salary Advance Requests & History
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                    Request emergency salary advances with transparent monthly recovery schedules.
                  </p>
                </div>
                <button
                  onClick={() => setShowAdvanceModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Request New Advance</span>
                </button>
              </div>

              {/* Advances Table */}
              <div className="bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 overflow-x-auto shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 dark:bg-[#1A2438] border-b border-neutral-200 dark:border-slate-800 text-neutral-500 dark:text-slate-400 uppercase font-semibold">
                    <tr>
                      <th className="px-5 py-3.5">Sanction Date</th>
                      <th className="px-5 py-3.5">Advance Amount</th>
                      <th className="px-5 py-3.5">Monthly Recovery</th>
                      <th className="px-5 py-3.5">Total Recovered</th>
                      <th className="px-5 py-3.5">Remaining Balance</th>
                      <th className="px-5 py-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-slate-800">
                    {advances.map((adv) => (
                      <tr key={adv.id} className="hover:bg-neutral-50 dark:hover:bg-slate-800/50">
                        <td className="px-5 py-3.5 font-semibold text-neutral-900 dark:text-slate-100">{adv.issue_date}</td>
                        <td className="px-5 py-3.5 font-mono font-bold text-neutral-900 dark:text-slate-100">₹{adv.amount.toLocaleString()}</td>
                        <td className="px-5 py-3.5 font-mono text-neutral-600 dark:text-slate-300">₹{adv.recovery_per_month.toLocaleString()}/mo</td>
                        <td className="px-5 py-3.5 font-mono text-emerald-700 dark:text-emerald-400">₹{adv.total_recovered.toLocaleString()}</td>
                        <td className="px-5 py-3.5 font-mono font-bold text-amber-700 dark:text-amber-400">₹{adv.outstanding_balance.toLocaleString()}</td>
                        <td className="px-5 py-3.5">
                          <span className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                            adv.status === 'Active' ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300' : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                          }`}>
                            {adv.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 7: MY LOANS */}
          {activeTab === 'loans' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold font-outfit text-[#20252B] dark:text-slate-50">Company Loans & EMI Repayment</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {loans.map((loan) => (
                  <div key={loan.id} className="bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 p-6 space-y-3 shadow-sm">
                    <div className="flex justify-between items-center">
                      <span className="font-outfit font-bold text-lg text-neutral-900 dark:text-slate-50">Principal: ₹{loan.principal_amount.toLocaleString()}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">{loan.status}</span>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-slate-400">{loan.purpose}</p>
                    <div className="pt-3 border-t border-neutral-100 dark:border-slate-800 grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-neutral-500 dark:text-slate-400 block">Monthly EMI</span>
                        <strong className="font-mono text-neutral-900 dark:text-slate-100">₹{loan.monthly_emi.toLocaleString()}/mo</strong>
                      </div>
                      <div>
                        <span className="text-neutral-500 dark:text-slate-400 block">Outstanding Balance</span>
                        <strong className="font-mono text-red-600 dark:text-red-400">₹{loan.outstanding_balance.toLocaleString()}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 8: MY LEAVE */}
          {activeTab === 'leave' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold font-outfit text-[#20252B] dark:text-slate-50">
                    Leave Management & Balances
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-slate-400 mt-0.5">
                    View remaining leave quotas and submit applications for planned absences.
                  </p>
                </div>
                <button
                  onClick={() => setShowLeaveModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Apply for Leave</span>
                </button>
              </div>

              {/* 4 Leave Balance Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm">
                  <span className="text-xs font-semibold text-neutral-500 dark:text-slate-400 block">Casual Leave (CL)</span>
                  <div className="text-2xl font-extrabold font-outfit text-[#E9A923] mt-1 tabular-nums">
                    {leaveBalance.casual_leave_quota - leaveBalance.casual_leave_taken} / {leaveBalance.casual_leave_quota}
                  </div>
                  <span className="text-[10px] text-neutral-400 dark:text-slate-500 mt-0.5 block">{leaveBalance.casual_leave_taken} days consumed</span>
                </div>

                <div className="p-4 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm">
                  <span className="text-xs font-semibold text-neutral-500 dark:text-slate-400 block">Sick Leave (SL)</span>
                  <div className="text-2xl font-extrabold font-outfit text-red-600 dark:text-red-400 mt-1 tabular-nums">
                    {leaveBalance.sick_leave_quota - leaveBalance.sick_leave_taken} / {leaveBalance.sick_leave_quota}
                  </div>
                  <span className="text-[10px] text-neutral-400 dark:text-slate-500 mt-0.5 block">{leaveBalance.sick_leave_taken} days consumed</span>
                </div>

                <div className="p-4 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm">
                  <span className="text-xs font-semibold text-neutral-500 dark:text-slate-400 block">Earned Leave (EL)</span>
                  <div className="text-2xl font-extrabold font-outfit text-[#236B48] dark:text-emerald-400 mt-1 tabular-nums">
                    {leaveBalance.earned_leave_quota - leaveBalance.earned_leave_taken} / {leaveBalance.earned_leave_quota}
                  </div>
                  <span className="text-[10px] text-neutral-400 dark:text-slate-500 mt-0.5 block">{leaveBalance.earned_leave_taken} days consumed</span>
                </div>

                <div className="p-4 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm">
                  <span className="text-xs font-semibold text-neutral-500 dark:text-slate-400 block">Unpaid Leave (LWP)</span>
                  <div className="text-2xl font-extrabold font-outfit text-neutral-700 dark:text-slate-200 mt-1 tabular-nums">
                    {leaveBalance.unpaid_leave_taken} Days
                  </div>
                  <span className="text-[10px] text-neutral-400 dark:text-slate-500 mt-0.5 block">Approved salary loss</span>
                </div>
              </div>

              {/* Leave Requests Table */}
              <div className="bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 overflow-x-auto shadow-sm">
                <div className="p-4 border-b border-neutral-100 dark:border-slate-800 font-bold text-xs uppercase tracking-wider text-neutral-500 dark:text-slate-400">
                  My Leave Applications History
                </div>
                <table className="w-full text-left text-xs">
                  <thead className="bg-neutral-50 dark:bg-[#1A2438] border-b border-neutral-200 dark:border-slate-800 text-neutral-500 dark:text-slate-400 uppercase font-semibold">
                    <tr>
                      <th className="px-5 py-3">Leave Type</th>
                      <th className="px-5 py-3">Dates</th>
                      <th className="px-5 py-3">Duration</th>
                      <th className="px-5 py-3">Reason</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-slate-800">
                    {leaveRequests.map((lr) => (
                      <tr key={lr.id} className="hover:bg-neutral-50 dark:hover:bg-slate-800/50">
                        <td className="px-5 py-3.5 font-semibold text-neutral-900 dark:text-slate-100">{lr.leave_type}</td>
                        <td className="px-5 py-3.5 text-neutral-600 dark:text-slate-300">{lr.start_date} to {lr.end_date}</td>
                        <td className="px-5 py-3.5 font-bold tabular-nums text-neutral-900 dark:text-slate-100">{lr.days_count} Days</td>
                        <td className="px-5 py-3.5 text-neutral-600 dark:text-slate-300">{lr.reason}</td>
                        <td className="px-5 py-3.5">
                          <span className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                            lr.status === 'Approved' ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300' : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                          }`}>
                            {lr.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 9: MY SHIFT */}
          {activeTab === 'shift' && (
            <div className="space-y-6 max-w-3xl">
              <h2 className="text-2xl font-bold font-outfit text-[#20252B] dark:text-slate-50">Work Shifts & Timings</h2>
              <div className="space-y-4">
                {shifts.map((s) => (
                  <div key={s.id} className="bg-white dark:bg-[#131B2B] p-6 rounded-xl border border-neutral-200 dark:border-slate-800 space-y-2 shadow-sm">
                    <div className="flex justify-between items-center">
                      <span className="font-outfit font-bold text-lg text-neutral-900 dark:text-slate-50">{s.name}</span>
                      <span className="text-xs font-semibold text-[#236B48] dark:text-emerald-400 bg-[#FFF9EB] dark:bg-[#E9A923]/15 px-2.5 py-0.5 rounded border border-[#E9A923]/30">
                        {s.location_type}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-600 dark:text-slate-400">
                      Hours: <strong className="text-neutral-900 dark:text-slate-100">{s.start_time} - {s.end_time}</strong> · Break: {s.break_minutes} mins · Weekly Off: {s.weekly_off_days.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 10: MY WORK EXPERIENCE */}
          {activeTab === 'experience' && (
            <div className="bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6 max-w-4xl">
              <h2 className="text-2xl font-bold font-outfit text-[#20252B] dark:text-slate-50">
                Experience, Service Duration & Promotions
              </h2>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 bg-[#FFF9EB] dark:bg-[#E9A923]/10 rounded-xl border border-[#E9A923]/30 text-xs">
                <div>
                  <span className="text-neutral-500 dark:text-slate-400 block">Flash Solar Service Duration</span>
                  <strong className="text-base text-[#20252B] dark:text-slate-50 font-outfit">{calculateTenure()}</strong>
                </div>
                <div>
                  <span className="text-neutral-500 dark:text-slate-400 block">Past Experience Prior to Flash</span>
                  <strong className="text-base text-[#20252B] dark:text-slate-50 font-outfit">{employee.past_experience_years} Years</strong>
                </div>
                <div>
                  <span className="text-neutral-500 dark:text-slate-400 block">Total Career Experience</span>
                  <strong className="text-base text-[#236B48] dark:text-emerald-400 font-outfit">
                    {(employee.past_experience_years + 2.5).toFixed(1)} Years
                  </strong>
                </div>
              </div>

              {/* Service History Timeline */}
              <div className="space-y-4 pt-4 border-t border-neutral-100 dark:border-slate-800">
                <h4 className="font-outfit font-bold text-xs uppercase tracking-wider text-neutral-400 dark:text-slate-500">
                  Career Milestones at Flash Solar
                </h4>
                <div className="space-y-3">
                  {employee.history?.map((h) => (
                    <div key={h.id} className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-neutral-200 dark:border-slate-800 flex items-start justify-between text-xs">
                      <div>
                        <div className="font-bold text-neutral-900 dark:text-slate-100 flex items-center gap-2">
                          <span>{h.type}</span>
                          <span className="text-neutral-400 dark:text-slate-500 font-normal">· {h.date}</span>
                        </div>
                        <p className="text-neutral-600 dark:text-slate-300 mt-1">{h.description}</p>
                      </div>
                      <span className="text-[11px] text-neutral-400 dark:text-slate-500">Approved: {h.approved_by}</span>
                    </div>
                  )) || <div className="text-neutral-400 dark:text-slate-500 text-xs">No service events logged.</div>}
                </div>
              </div>
            </div>
          )}

          {/* TAB 11: MY DOCUMENTS */}
          {activeTab === 'documents' && (
            <div className="space-y-6 max-w-3xl">
              <h2 className="text-2xl font-bold font-outfit text-[#20252B] dark:text-slate-50">Official Employee Documents</h2>
              <div className="space-y-3">
                {employee.documents?.map((doc) => (
                  <div key={doc.id} className="p-4 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 flex items-center justify-between text-xs shadow-sm">
                    <div>
                      <span className="font-bold text-neutral-900 dark:text-slate-100 block">{doc.name}</span>
                      <span className="text-neutral-400 dark:text-slate-500 text-[11px]">Category: {doc.category} · Uploaded: {doc.upload_date}</span>
                    </div>
                    <button
                      onClick={() => showToast(`Simulated secure download of ${doc.name} from Supabase Encrypted Storage.`)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#20252B] dark:text-[#F6C65B] bg-[#FFF9EB] dark:bg-[#E9A923]/15 border border-[#E9A923] rounded hover:bg-[#E9A923] dark:hover:text-[#20252B] transition-colors cursor-pointer"
                    >
                      Download File
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 12: COMPANY ANNOUNCEMENTS */}
          {activeTab === 'announcements' && (
            <div className="space-y-6 max-w-4xl">
              <h2 className="text-2xl font-bold font-outfit text-[#20252B] dark:text-slate-50">Company Operational Circulars</h2>
              <div className="space-y-4">
                {announcements.map((ann) => (
                  <div key={ann.id} className="p-5 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 space-y-2 shadow-sm">
                    <div className="flex justify-between items-center">
                      <span className="font-outfit font-bold text-base text-neutral-900 dark:text-slate-50">{ann.title}</span>
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-slate-300">{ann.priority}</span>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-slate-300 leading-relaxed">{ann.content}</p>
                    <div className="text-[11px] text-neutral-400 dark:text-slate-500 pt-2 border-t border-neutral-100 dark:border-slate-800">
                      Author: {ann.author_name} · {new Date(ann.created_at).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 13: HELP & SUPPORT */}
          {activeTab === 'support' && (
            <div className="bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 p-6 sm:p-8 space-y-4 max-w-2xl shadow-sm">
              <h2 className="text-2xl font-bold font-outfit text-[#20252B] dark:text-slate-50">HR & Technical Support Desk</h2>
              <p className="text-xs text-neutral-600 dark:text-slate-400">
                For queries regarding payroll deductions, EPF UAN linking, ESIC cards, or site deployment allowances, contact the administrative desk:
              </p>
              <div className="p-4 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-transparent dark:border-slate-800 space-y-2 text-xs text-neutral-700 dark:text-slate-300">
                <div><strong className="text-neutral-900 dark:text-slate-100">HR Administration:</strong> <a href="mailto:hr@flashsolar.in" className="text-neutral-900 dark:text-[#38BDF8] underline">hr@flashsolar.in</a></div>
                <div><strong className="text-neutral-900 dark:text-slate-100">Payroll & Accounts:</strong> <a href="mailto:accounts@flashsolar.in" className="text-neutral-900 dark:text-[#38BDF8] underline">accounts@flashsolar.in</a></div>
                <div><strong className="text-neutral-900 dark:text-slate-100">Helpline:</strong> +91 129 458 9200 (Ext. 104)</div>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Payslip Print / View Modal */}
      {selectedPayslip && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setSelectedPayslip(null)}>
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-2xl w-full p-8 space-y-6 shadow-2xl border border-neutral-200 dark:border-slate-800" onClick={(e) => e.stopPropagation()}>
            
            {/* Payslip Header */}
            <div className="flex justify-between items-start pb-4 border-b border-neutral-200 dark:border-slate-800">
              <div>
                <span className="text-xs font-bold text-[#E9A923] uppercase tracking-wider block">Flash Solar Technology Projects Private Limited (OPC)</span>
                <h3 className="font-outfit font-extrabold text-2xl text-[#20252B] dark:text-slate-50 mt-0.5">Salary Pay Advice</h3>
                <span className="text-xs text-neutral-500 dark:text-slate-400 font-mono">Period: {selectedPayslip.month_year}</span>
              </div>
              <button onClick={() => setSelectedPayslip(null)} className="p-1 text-neutral-400 dark:text-slate-400 hover:text-black dark:hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Employee Bio in Slip */}
            <div className="grid grid-cols-2 gap-4 text-xs p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-neutral-200 dark:border-slate-800 text-neutral-700 dark:text-slate-300">
              <div>
                <div>Employee Name: <strong className="text-neutral-900 dark:text-slate-100">{selectedPayslip.employee_name}</strong></div>
                <div>Employee ID: <strong className="font-mono text-neutral-900 dark:text-slate-100">{selectedPayslip.employee_id}</strong></div>
                <div>Designation: <strong className="text-neutral-900 dark:text-slate-100">{selectedPayslip.designation}</strong></div>
              </div>
              <div>
                <div>Bank Account: <strong className="font-mono text-neutral-900 dark:text-slate-100">{selectedPayslip.bank_account || '••••••••7291'}</strong></div>
                <div>Payable Days: <strong className="text-neutral-900 dark:text-slate-100">{selectedPayslip.payable_days} Days</strong></div>
                <div>PAN Number: <strong className="font-mono text-neutral-900 dark:text-slate-100">{selectedPayslip.pan_number || 'ABCPV9182K'}</strong></div>
              </div>
            </div>

            {/* Earnings & Deductions 2-Column Grid */}
            <div className="grid grid-cols-2 gap-6 text-xs text-neutral-700 dark:text-slate-300">
              
              {/* Left: Earnings */}
              <div className="space-y-2">
                <span className="font-bold text-neutral-900 dark:text-slate-100 uppercase tracking-wider text-[11px] block pb-1 border-b border-neutral-200 dark:border-slate-800">Earnings</span>
                <div className="flex justify-between"><span>Basic Salary:</span><span className="font-mono text-neutral-900 dark:text-slate-100">₹{selectedPayslip.basic_salary.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>HRA:</span><span className="font-mono text-neutral-900 dark:text-slate-100">₹{selectedPayslip.hra.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Conveyance:</span><span className="font-mono text-neutral-900 dark:text-slate-100">₹{selectedPayslip.travel_allowance.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Special Allowance:</span><span className="font-mono text-neutral-900 dark:text-slate-100">₹{selectedPayslip.special_allowance.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Other Allowances:</span><span className="font-mono text-neutral-900 dark:text-slate-100">₹{selectedPayslip.other_allowances.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Overtime Pay:</span><span className="font-mono text-neutral-900 dark:text-slate-100">₹{selectedPayslip.overtime_payment.toLocaleString()}</span></div>
                <div className="pt-2 border-t border-neutral-200 dark:border-slate-800 flex justify-between font-bold text-neutral-900 dark:text-slate-50">
                  <span>Gross Earnings:</span>
                  <span className="font-mono">₹{selectedPayslip.gross_earnings.toLocaleString()}</span>
                </div>
              </div>

              {/* Right: Deductions */}
              <div className="space-y-2">
                <span className="font-bold text-neutral-900 dark:text-slate-100 uppercase tracking-wider text-[11px] block pb-1 border-b border-neutral-200 dark:border-slate-800">Deductions</span>
                <div className="flex justify-between"><span>EPF Contribution:</span><span className="font-mono text-red-600 dark:text-red-400">₹{selectedPayslip.pf_deduction.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>ESI Contribution:</span><span className="font-mono text-red-600 dark:text-red-400">₹{selectedPayslip.esi_deduction.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Salary Advance Recovery:</span><span className="font-mono text-red-600 dark:text-red-400">₹{selectedPayslip.advance_recovery.toLocaleString()}</span></div>
                <div className="flex justify-between"><span>Loan Recovery:</span><span className="font-mono text-red-600 dark:text-red-400">₹{selectedPayslip.loan_recovery.toLocaleString()}</span></div>
                <div className="pt-2 border-t border-neutral-200 dark:border-slate-800 flex justify-between font-bold text-neutral-900 dark:text-slate-50">
                  <span>Total Deductions:</span>
                  <span className="font-mono text-red-600 dark:text-red-400">₹{selectedPayslip.total_deductions.toLocaleString()}</span>
                </div>
              </div>

            </div>

            {/* Net Salary Total */}
            <div className="p-4 bg-[#FFF9EB] dark:bg-[#E9A923]/10 rounded-xl border border-[#E9A923]/40 flex justify-between items-center">
              <div>
                <span className="text-[11px] font-semibold uppercase text-neutral-500 dark:text-slate-400">Net Take-Home Pay</span>
                <div className="font-outfit font-extrabold text-2xl text-[#236B48] dark:text-emerald-400 mt-0.5">
                  ₹{selectedPayslip.net_salary.toLocaleString()}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const res = exportPayslipToPDF(selectedPayslip, employeeExportAuth);
                  showToast(
                    res.ok
                      ? `Downloaded official PDF payslip (${res.filename}).`
                      : res.error || 'Unable to generate PDF payslip.'
                  );
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Download Official PDF</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Apply for Leave Modal */}
      {showLeaveModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowLeaveModal(false)}>
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-md w-full p-6 space-y-4 border border-neutral-200 dark:border-slate-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-3 border-b border-neutral-100 dark:border-slate-800">
              <h3 className="font-outfit font-bold text-lg text-neutral-900 dark:text-slate-50">Apply for Leave</h3>
              <button onClick={() => setShowLeaveModal(false)} className="text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const type = (form.elements.namedItem('type') as HTMLSelectElement).value;
              const start = (form.elements.namedItem('start') as HTMLInputElement).value;
              const end = (form.elements.namedItem('end') as HTMLInputElement).value;
              const days = Number((form.elements.namedItem('days') as HTMLInputElement).value) || 1;
              const reason = (form.elements.namedItem('reason') as HTMLTextAreaElement).value;

              db.submitLeaveRequest({
                employee_id: employee.employee_id,
                employee_name: employee.full_name,
                leave_type: type,
                start_date: start,
                end_date: end,
                days_count: days,
                reason
              });

              setShowLeaveModal(false);
              showToast('Leave request submitted to HR manager for approval.');
            }} className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-700 dark:text-slate-300 font-medium mb-1">Leave Type</label>
                <select name="type" className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100">
                  <option value="Casual Leave">Casual Leave (CL)</option>
                  <option value="Sick Leave">Sick Leave (SL)</option>
                  <option value="Earned Leave">Earned Leave (EL)</option>
                  <option value="Unpaid Leave">Unpaid Leave (LWP)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 dark:text-slate-300 font-medium mb-1">Start Date</label>
                  <input name="start" type="date" required className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100" />
                </div>
                <div>
                  <label className="block text-neutral-700 dark:text-slate-300 font-medium mb-1">End Date</label>
                  <input name="end" type="date" required className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100" />
                </div>
              </div>
              <div>
                <label className="block text-neutral-700 dark:text-slate-300 font-medium mb-1">Number of Days</label>
                <input name="days" type="number" min="1" defaultValue="1" required className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100" />
              </div>
              <div>
                <label className="block text-neutral-700 dark:text-slate-300 font-medium mb-1">Reason for Leave</label>
                <textarea name="reason" rows={3} required placeholder="State reason..." className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500" />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowLeaveModal(false)} className="px-4 py-2 border border-neutral-300 dark:border-slate-700 text-neutral-700 dark:text-slate-300 hover:bg-neutral-50 dark:hover:bg-slate-800 rounded cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-[#E9A923] hover:bg-[#F6C65B] text-[#20252B] font-bold rounded cursor-pointer">Submit Application</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Request Salary Advance Modal */}
      {showAdvanceModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowAdvanceModal(false)}>
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-md w-full p-6 space-y-4 border border-neutral-200 dark:border-slate-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-3 border-b border-neutral-100 dark:border-slate-800">
              <h3 className="font-outfit font-bold text-lg text-neutral-900 dark:text-slate-50">Request Salary Advance</h3>
              <button onClick={() => setShowAdvanceModal(false)} className="text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const amount = Number((form.elements.namedItem('amount') as HTMLInputElement).value);
              const recovery = Number((form.elements.namedItem('recovery') as HTMLInputElement).value);
              const reason = (form.elements.namedItem('reason') as HTMLTextAreaElement).value;

              db.requestSalaryAdvance({
                employee_id: employee.employee_id,
                employee_name: employee.full_name,
                amount,
                recovery_per_month: recovery,
                reason,
                issue_date: new Date().toISOString().split('T')[0]
              });

              setShowAdvanceModal(false);
              showToast('Advance request submitted to Accounts Manager for approval.');
            }} className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-700 dark:text-slate-300 font-medium mb-1">Advance Amount Requested (₹)</label>
                <input name="amount" type="number" step="500" required placeholder="e.g. 10000" className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500" />
              </div>
              <div>
                <label className="block text-neutral-700 dark:text-slate-300 font-medium mb-1">Proposed Monthly Payroll Recovery (₹)</label>
                <input name="recovery" type="number" step="500" required placeholder="e.g. 2500" className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500" />
              </div>
              <div>
                <label className="block text-neutral-700 dark:text-slate-300 font-medium mb-1">Reason for Advance</label>
                <textarea name="reason" rows={3} required placeholder="Emergency expense description..." className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500" />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAdvanceModal(false)} className="px-4 py-2 border border-neutral-300 dark:border-slate-700 text-neutral-700 dark:text-slate-300 hover:bg-neutral-50 dark:hover:bg-slate-800 rounded cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-[#E9A923] hover:bg-[#F6C65B] text-[#20252B] font-bold rounded cursor-pointer">Submit Advance Request</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Attendance Correction Modal */}
      {showAttendanceCorrectionModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowAttendanceCorrectionModal(false)}>
          <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-md w-full p-6 space-y-4 border border-neutral-200 dark:border-slate-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center pb-3 border-b border-neutral-100 dark:border-slate-800">
              <h3 className="font-outfit font-bold text-lg text-neutral-900 dark:text-slate-50">Request Attendance Correction</h3>
              <button onClick={() => setShowAttendanceCorrectionModal(false)} className="text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const date = (form.elements.namedItem('date') as HTMLInputElement).value;
              const checkIn = (form.elements.namedItem('checkIn') as HTMLInputElement).value;
              const checkOut = (form.elements.namedItem('checkOut') as HTMLInputElement).value;
              const status = (form.elements.namedItem('status') as HTMLSelectElement).value as any;
              const reason = (form.elements.namedItem('reason') as HTMLTextAreaElement).value;

              db.submitCorrectionRequest({
                employee_id: employee.employee_id,
                employee_name: employee.full_name,
                date,
                current_status: 'Absent',
                requested_check_in: checkIn,
                requested_check_out: checkOut,
                requested_status: status,
                reason
              });

              setShowAttendanceCorrectionModal(false);
              showToast('Attendance correction submitted to manager for review.');
            }} className="space-y-3 text-xs">
              <div>
                <label className="block text-neutral-700 dark:text-slate-300 font-medium mb-1">Date of Duty</label>
                <input name="date" type="date" required className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-700 dark:text-slate-300 font-medium mb-1">Actual Check In</label>
                  <input name="checkIn" type="text" defaultValue="08:45 AM" required className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100" />
                </div>
                <div>
                  <label className="block text-neutral-700 dark:text-slate-300 font-medium mb-1">Actual Check Out</label>
                  <input name="checkOut" type="text" defaultValue="05:30 PM" required className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100" />
                </div>
              </div>
              <div>
                <label className="block text-neutral-700 dark:text-slate-300 font-medium mb-1">Requested Status</label>
                <select name="status" className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100">
                  <option value="On Site Duty">On Site Duty</option>
                  <option value="Present">Present (Full Day)</option>
                  <option value="Half Day">Half Day</option>
                </select>
              </div>
              <div>
                <label className="block text-neutral-700 dark:text-slate-300 font-medium mb-1">Reason (e.g. Field Substation Testing)</label>
                <textarea name="reason" rows={3} required placeholder="Reason for missing regular punch..." className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500" />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowAttendanceCorrectionModal(false)} className="px-4 py-2 border border-neutral-300 dark:border-slate-700 text-neutral-700 dark:text-slate-300 hover:bg-neutral-50 dark:hover:bg-slate-800 rounded cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-[#E9A923] hover:bg-[#F6C65B] text-[#20252B] font-bold rounded cursor-pointer">Submit Correction</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification Banner */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 bg-[#20252B] dark:bg-[#131B2B] text-white rounded-xl shadow-2xl border border-[#E9A923] animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-[#E9A923] shrink-0" />
          <span className="text-xs font-medium">{toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="ml-2 text-neutral-400 hover:text-white cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

    </div>
  );
};
