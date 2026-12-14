export type UserRole = 
  | 'employee' 
  | 'super_admin' 
  | 'hr_manager' 
  | 'accounts_manager' 
  | 'project_manager' 
  | 'attendance_manager';

export type EmploymentStatus = 'Active' | 'On Probation' | 'Notice Period' | 'Archived' | 'Exited';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface FamilyMember {
  name: string;
  relation: 'Father' | 'Mother' | 'Spouse' | 'Child' | 'Sibling' | 'Guardian';
  contact: string;
  occupation?: string;
}

export interface EducationDetail {
  degree: string;
  institution: string;
  passing_year: number;
  score_percentage: string;
}

export interface PreviousExperience {
  company_name: string;
  designation: string;
  start_date: string;
  end_date: string;
  duration_months: number;
  key_responsibilities: string;
}

export interface EmployeeDocument {
  id: string;
  name: string;
  category: 'Aadhaar' | 'PAN' | 'Degree' | 'Appointment Letter' | 'Joining Letter' | 'Experience Cert' | 'Police Verification' | 'Resume' | 'Other';
  upload_date: string;
  file_url?: string;
}

export interface EmploymentHistoryEntry {
  id: string;
  date: string;
  type: 'Joining' | 'Promotion' | 'Department Transfer' | 'Designation Change' | 'Salary Revision' | 'Confirmation' | 'Exit';
  description: string;
  approved_by: string;
}

export interface EmployeeDetails {
  id: string;
  user_id: string;
  employee_id: string; // FSTP-EMP-101, FSTP-EMP-102, etc.
  
  // Personal Information
  full_name: string;
  email: string;
  father_name: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  marital_status: 'Single' | 'Married' | 'Divorced';
  blood_group?: string;

  // Contact Information
  phone: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  current_address: string;
  permanent_address: string;

  // Family, Education & Past Work Experience
  family_details: FamilyMember[];
  education_details: EducationDetail[];
  previous_experience: PreviousExperience[];
  previous_company?: string;
  past_experience_years: number;

  // Joining & Organization Details
  joining_date: string;
  confirmation_date?: string;
  probation_period_months: number;
  department_id: string;
  designation_id: string;
  reporting_manager: string;
  employment_status: EmploymentStatus;
  work_location: string; // e.g., 'HQ - Faridabad', 'Cavendish 6MW Site'

  // Bank & Statutory Details
  bank_name?: string;
  bank_account_number?: string;
  ifsc_code?: string;
  pan_number?: string;
  pf_uan_number?: string;
  esi_number?: string;

  // Documents & Service History
  documents: EmployeeDocument[];
  history: EmploymentHistoryEntry[];

  // Salary link
  salary_structure_id?: string;
  current_gross_salary?: number;

  // Security & Authentication
  password?: string;

  created_at: string;
  updated_at: string;
}

export interface ManagerAccount {
  id: string;
  user_id: string;
  manager_code: string;
  full_name: string;
  email: string;
  password?: string;
  designation: string;
  department: string;
  role: UserRole;
  can_manage_employees: boolean;
  can_manage_attendance: boolean;
  can_manage_payroll: boolean;
  can_manage_advances: boolean;
  can_manage_leaves: boolean;
  can_manage_projects: boolean;
  can_manage_policies: boolean;
  created_at: string;
}

// ATTENDANCE MANAGEMENT
export type AttendanceStatus = 
  | 'Present' 
  | 'Late Arrival' 
  | 'Early Departure' 
  | 'Half Day' 
  | 'Absent' 
  | 'Weekly Off' 
  | 'On Site Duty'
  | 'Overtime';

export type AttendanceSessionStatus = 'ACTIVE' | 'COMPLETED';
export type AttendanceEventType = 'PUNCH_IN' | 'PUNCH_OUT';
export type LocationVerificationStatus =
  | 'Verified GPS'
  | 'High Accuracy GPS'
  | 'Low Accuracy GPS'
  | 'Unverified';

export interface GpsCaptureResult {
  latitude: number;
  longitude: number;
  accuracy: number;
  locationTimestamp: string;
  eventType: AttendanceEventType;
}

export interface AttendanceRecord {
  id: string;
  employee_id: string;
  employee_name: string;
  department: string;
  date: string;
  attendance_date?: string;
  check_in: string;
  check_out?: string;
  punch_in_time?: string;
  punch_out_time?: string;
  punch_in_latitude?: number;
  punch_in_longitude?: number;
  punch_in_accuracy?: number;
  punch_out_latitude?: number;
  punch_out_longitude?: number;
  punch_out_accuracy?: number;
  punch_in_location_timestamp?: string;
  punch_out_location_timestamp?: string;
  attendance_status?: AttendanceSessionStatus;
  location_verification_status?: LocationVerificationStatus;
  last_event_type?: AttendanceEventType;
  work_hours: number;
  overtime_hours: number;
  status: AttendanceStatus;
  site_location: string;
  is_corrected: boolean;
  correction_reason?: string;
  marked_by?: string;
  created_at?: string;
  updated_at?: string;
}

export interface AttendanceCorrectionRequest {
  id: string;
  employee_id: string;
  employee_name: string;
  date: string;
  current_status: AttendanceStatus;
  requested_check_in: string;
  requested_check_out: string;
  requested_status: AttendanceStatus;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  created_at: string;
  reviewed_by?: string;
  review_remarks?: string;
}

// SALARY & PAYROLL MANAGEMENT
export interface SalaryStructure {
  id: string;
  name: string; // e.g., 'Solar Site Engineer Standard', 'Corporate HQ Admin'
  basic_salary: number;
  hra: number;
  travel_allowance: number;
  special_allowance: number;
  other_allowances: number;
  pf_deduction_percent: number; // e.g. 12%
  esi_deduction_percent: number; // e.g. 0.75%
  overtime_hourly_rate: number;
  basic_salary_percentage?: number;
  hra_percentage?: number;
}

export type PayrollStatus = 'Draft' | 'Processed' | 'Approved' | 'Paid';

export interface PayrollPeriod {
  id: string;
  month_year: string; // e.g. "November 2026"
  start_date: string;
  end_date: string;
  total_working_days: number;
  total_employees: number;
  total_payout: number;
  status: PayrollStatus;
  locked: boolean;
  payment_date?: string;
  payment_reference?: string;
}

export interface PayslipRecord {
  id: string;
  payroll_period_id: string;
  month_year: string;
  period_name?: string; // compatibility alias for month_year
  employee_id: string;
  employee_name: string;
  department: string;
  designation: string;
  bank_name?: string;
  bank_account?: string;
  pan_number?: string;
  
  // Working days
  total_working_days: number;
  payable_days: number;
  present_days: number;
  absent_days: number;
  overtime_hours: number;

  // Earnings
  basic_salary: number;
  hra: number;
  travel_allowance: number;
  special_allowance: number;
  other_allowances: number;
  overtime_payment: number;
  bonus: number;
  incentives: number;
  reimbursements: number;
  gross_earnings: number;
  gross_salary?: number; // compatibility alias for gross_earnings

  // Deductions
  pf_deduction: number;
  esi_deduction: number;
  other_deductions: number;
  advance_recovery: number;
  loan_recovery: number;
  total_deductions: number;

  // Net Payout
  net_salary: number;

  status: PayrollStatus;
  payment_date?: string;
  payment_reference?: string;
}

// SALARY ADVANCE & LOANS
export interface SalaryAdvance {
  id: string;
  employee_id: string;
  employee_name: string;
  amount: number;
  reason: string;
  issue_date: string;
  recovery_per_month: number;
  outstanding_balance: number;
  total_recovered: number;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Active' | 'Recovered';
  approved_by?: string;
}

export interface AdvanceRepayment {
  id: string;
  advance_id: string;
  employee_id: string;
  payroll_period_id?: string;
  amount: number;
  date: string;
  method: 'Payroll Deduction' | 'Direct Transfer';
  reference?: string;
}

export interface EmployeeLoan {
  id: string;
  employee_id: string;
  employee_name: string;
  principal_amount: number;
  tenure_months: number;
  monthly_emi: number;
  outstanding_balance: number;
  purpose: string;
  issue_date: string;
  status: 'Pending' | 'Approved' | 'Active' | 'Closed';
  approved_by?: string;
}

// LEAVE MANAGEMENT
export interface LeaveType {
  id: string;
  name: string; // 'Casual Leave' | 'Sick Leave' | 'Earned Leave' | 'Unpaid Leave'
  annual_quota: number;
  color: string;
}

export interface LeaveBalance {
  employee_id: string;
  casual_leave_quota: number;
  casual_leave_taken: number;
  sick_leave_quota: number;
  sick_leave_taken: number;
  earned_leave_quota: number;
  earned_leave_taken: number;
  unpaid_leave_taken: number;
}

export interface LeaveRequest {
  id: string;
  employee_id: string;
  employee_name: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  days_count: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  created_at: string;
  reviewed_by?: string;
  review_remarks?: string;
}

export interface CompanyHoliday {
  id: string;
  name: string;
  date: string;
  day: string;
  type: 'National Holiday' | 'Regional Holiday' | 'Company Festival';
}

// SHIFTS & SCHEDULES
export interface Shift {
  id: string;
  name: string;
  code?: string;
  start_time: string; // '09:00'
  end_time: string;   // '18:00'
  break_minutes: number;
  break_duration_minutes?: number;
  weekly_off_days: string[]; // e.g. ['Sunday']
  working_days?: string[];
  location_type: 'Corporate Office' | 'Solar Project Site' | 'Substation HT Yard';
  applicable_departments: string[];
}

export interface OvertimeRecord {
  id: string;
  employee_id: string;
  employee_name: string;
  date: string;
  hours: number;
  task_description: string;
  site_location: string;
  status: 'Approved' | 'Pending';
  approved_by?: string;
}

// DEPARTMENTS & DESIGNATIONS
export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  head_name?: string;
  employee_count: number;
  is_archived: boolean;
}

export interface Designation {
  id: string;
  title: string;
  department_id: string;
  department_name: string;
  level: string; // e.g., 'Executive', 'Senior Engineer', 'Lead', 'Manager'
  is_archived: boolean;
}

// PROJECTS & SITES
export interface CompanyProject {
  id: string;
  title: string;
  client: string;
  capacity: string; // "6 MW", "1808 kWp"
  location: string;
  city?: string;
  state?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  is_published?: boolean;
  status: 'Commissioned' | 'Ongoing' | 'Under Execution' | 'Engineering Phase';
  type: 'Industrial Rooftop' | 'Ground-Mounted' | 'Solar Carport' | 'Hybrid Microgrid';
  image_url: string;
  completion_year: string;
  description: string;
  inverter_spec?: string;
  module_spec?: string;
  annual_generation?: string;
  co2_reduction?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ProjectSiteAssignment {
  id: string;
  project_id: string;
  project_title: string;
  employee_id: string;
  employee_name: string;
  role_on_site: string;
  assigned_date: string;
  status: 'Active' | 'Completed';
}

// POLICIES & DOCUMENTS
export interface CompanyPolicy {
  id: string;
  title: string;
  category: 'HR & Conduct' | 'High-Altitude Rooftop Safety' | 'Electrical HT Safety' | 'Payroll & Advance Policy';
  version: string;
  content: string;
  published_at: string;
  effective_date: string;
  is_active: boolean;
}

export interface ExecutiveLeader {
  id: string;
  name: string;
  designation: string;
  specialty: string;
  experience: string;
  phone: string;
  email: string;
  image_url: string;
  role: UserRole;
}

export interface CompanyOwner {
  id: string;
  name: string;
  role: string;
  title: string;
  badge?: string;
  bio: string;
  location: string;
  email: string;
  phone: string;
  whatsapp?: string;
  linkedin?: string;
}

export interface CompanySocialLinks {
  linkedin?: string;
  facebook?: string;
  twitter?: string;
  youtube?: string;
  whatsapp?: string;
  instagram?: string;
}

export interface CompanyInformation {
  id: string;
  company_name: string;
  legal_status: string;
  tagline: string;
  founded_year: string;
  registered_office: string;
  corporate_office: string;
  primary_email: string;
  careers_email: string;
  primary_phone: string;
  mobile_phone?: string;
  cin?: string;
  roc?: string;
  directors: string[];
  owners?: CompanyOwner[];
  social_links?: CompanySocialLinks;
  total_installed_capacity: string;
  total_projects_count: number;
  states_operational: number;
  safety_record_hours: string;
  managing_director?: string;
  system_admin?: string;
  lead_engineer?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: 'Normal' | 'Urgent' | 'Celebration';
  target_audience: 'All' | 'Employees' | 'Engineering' | 'Operations';
  author_name: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_name: string;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: string;
  timestamp: string;
}

export interface CompanyService {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  deliverables: string[];
  icon: string;
}

export interface TermsVersion {
  id: string;
  version_number: number;
  title: string;
  content: string;
  published_by: string;
  published_at: string;
  created_at: string;
}

export interface TermsAcceptanceRecord {
  id: string;
  user_email: string;
  user_name: string;
  terms_version_id: string;
  version_number: number;
  accepted_at: string;
  ip_address?: string;
  role: 'applicant' | 'employee' | 'manager';
}

// RECRUITMENT & ENROLMENT
export type ApplicationStatus = 
  | 'Submitted' 
  | 'Under Review' 
  | 'Shortlisted' 
  | 'Interview Scheduled' 
  | 'Approved' 
  | 'Rejected' 
  | 'Joined';

export interface JobApplication {
  id: string;
  application_number: string; // e.g., APP-2026-101
  full_name: string;
  father_name: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email: string;
  current_address: string;
  permanent_address: string;
  profile_photo?: string;

  // Professional
  qualification: string;
  technical_skills: string;
  previous_experience: string;
  previous_company?: string;
  years_of_experience: number;
  resume_url?: string;
  resume_filename?: string;
  preferred_position: string;
  expected_salary: number;

  // Compliance
  terms_accepted: boolean;
  terms_version_id?: string;
  terms_accepted_at?: string;

  // Workflow
  status: ApplicationStatus;
  interview_date?: string;
  interview_time?: string;
  interview_venue?: string;
  internal_remarks?: string;
  enrolled_employee_id?: string;
  password?: string;

  created_at: string;
  updated_at: string;
}

export interface ApplicationStatusHistory {
  id: string;
  application_id: string;
  old_status: ApplicationStatus;
  new_status: ApplicationStatus;
  changed_by: string;
  remarks: string;
  timestamp: string;
}

// WEBSITE MANAGEMENT & CONTENT
export interface WebsiteHeroContent {
  kicker: string;
  kicker_locations: string;
  headline: string;
  headline_highlight: string;
  subtitle: string;
  explore_btn_text: string;
  join_btn_text: string;
  hero_image: string;
  badge_subtitle: string;
  badge_note: string;
  stat1_val: string;
  stat1_label: string;
  stat2_val: string;
  stat2_label: string;
  stat3_val: string;
  stat3_label: string;
}

export interface WebsiteAboutContent {
  badge: string;
  title: string;
  subtitle: string;
  paragraphs: string[];
  certifications: string[];
  safety_title: string;
  safety_description: string;
  image_url: string;
}

export interface WebsiteSectionConfig {
  id: string;
  key: 'hero' | 'about' | 'services' | 'projects' | 'why_choose_us' | 'process' | 'careers' | 'contact';
  name: string;
  is_enabled: boolean;
  order_index: number;
}

export interface WebsiteNavbarSettings {
  brand_name: string;
  brand_tagline: string;
  show_employee_login: boolean;
  show_manager_login: boolean;
  show_employee_registration: boolean;
}

export interface WebsiteFooterContent {
  tagline: string;
  copyright_text: string;
  show_terms_link: boolean;
  social_links: {
    platform: string;
    url: string;
    is_active: boolean;
  }[];
}

export interface WebsiteThemeSettings {
  primary_color: string;
  secondary_color: string;
  accent_green: string;
  background_color: string;
  cream_color: string;
  text_color: string;
  font_heading: string;
  font_body: string;
}

export interface WebsiteSEOSettings {
  meta_title: string;
  meta_description: string;
  keywords: string;
  og_title: string;
  og_description: string;
  og_image: string;
  canonical_url: string;
}

export interface WebsiteMediaItem {
  id: string;
  name: string;
  category: 'Hero' | 'Projects' | 'Team' | 'Certificates' | 'Icons' | 'General' | 'Clients';
  url: string;
  file_size?: string;
  dimensions?: string;
  uploaded_at: string;
}

// HOMEPAGE CONTROL CENTER CONFIGURATION
export interface HeroSlide {
  id: string;
  image_url: string;
  alt: string;
  category: string;
  caption?: string;
  is_active: boolean;
  order_index: number;
}

export interface HomepageHeroConfig {
  heading: string;
  description: string;
  primary_btn_text: string;
  primary_btn_target: string;
  secondary_btn_text: string;
  secondary_btn_target: string;
  interval_seconds: number;
  overlay_opacity: number;
  slides: HeroSlide[];
}

export interface HomepageOverviewConfig {
  is_enabled: boolean;
  kicker: string;
  heading: string;
  description: string;
  image_url: string;
  image_alt: string;
  button_text: string;
  button_target: string;
}

export interface HomepageFeaturedServicesConfig {
  is_enabled: boolean;
  heading: string;
  subtitle: string;
  selected_service_ids: string[];
  description_overrides: Record<string, string>;
  image_overrides: Record<string, string>;
  view_all_text: string;
  view_all_target: string;
}

export interface HomepageFeaturedProjectsConfig {
  is_enabled: boolean;
  heading: string;
  subtitle: string;
  selected_project_ids: string[];
  max_count: number;
  view_all_text: string;
  view_all_target: string;
}

export type HomepageStrengthIcon =
  | 'ShieldCheck'
  | 'Zap'
  | 'Clock'
  | 'Wrench'
  | 'BarChart3'
  | 'Factory'
  | 'CheckCircle2'
  | 'HardHat'
  | 'Compass'
  | 'Building2';

export interface HomepageStrengthItem {
  id: string;
  title: string;
  description: string;
  icon: HomepageStrengthIcon;
  order_index: number;
}

export interface HomepageWhyChooseConfig {
  is_enabled: boolean;
  heading: string;
  subtitle: string;
  items: HomepageStrengthItem[];
}

export interface HomepageClientItem {
  id: string;
  name: string;
  sector: string;
  location?: string;
  logo_url?: string;
  is_active: boolean;
  order_index: number;
  created_at?: string;
  updated_at?: string;
}

export interface HomepageClientsConfig {
  is_enabled: boolean;
  heading: string;
  subtitle: string;
  show_view_all: boolean;
  view_all_text: string;
  clients: HomepageClientItem[];
}

export interface HomepageFinalCtaConfig {
  is_enabled: boolean;
  heading: string;
  description: string;
  button_text: string;
  button_target: string;
  secondary_button_text?: string;
  secondary_button_target?: string;
}

export type HomepageSectionKey =
  | 'hero'
  | 'overview'
  | 'services'
  | 'projects'
  | 'why_choose'
  | 'clients'
  | 'final_cta';

export interface HomepageSectionOrderItem {
  id: string;
  key: HomepageSectionKey;
  label: string;
  is_enabled: boolean;
  order_index: number;
}

export interface WebsiteHomepageConfig {
  hero: HomepageHeroConfig;
  overview: HomepageOverviewConfig;
  services: HomepageFeaturedServicesConfig;
  projects: HomepageFeaturedProjectsConfig;
  why_choose: HomepageWhyChooseConfig;
  clients: HomepageClientsConfig;
  final_cta: HomepageFinalCtaConfig;
  section_order: HomepageSectionOrderItem[];
}

export interface WebsiteContent {
  hero: WebsiteHeroContent;
  about: WebsiteAboutContent;
  sections: WebsiteSectionConfig[];
  navbar: WebsiteNavbarSettings;
  footer: WebsiteFooterContent;
  theme: WebsiteThemeSettings;
  seo: WebsiteSEOSettings;
  homepage?: WebsiteHomepageConfig;
  last_published_at: string;
  is_draft_modified: boolean;
}

// =========================================================================
// VISITOR ANALYTICS & LEAD MANAGEMENT (PRODUCTION REAL-DATA MODELS)
// =========================================================================
export type DeviceCategory = 'mobile' | 'tablet' | 'desktop';

export interface VisitorSession {
  id: string;
  visitor_id: string;
  first_visit_at: string;
  last_visit_at: string;
  approx_location: string;
  city: string;
  country: string;
  timezone?: string;
  screen_resolution?: string;
  language?: string;
  device_category: DeviceCategory;
  browser: string;
  os: string;
  referrer: string;
  pages_visited: string[];
  page_count: number;
  duration_seconds: number;
  is_returning: boolean;
  consent_granted: boolean;
}

export interface PageViewRecord {
  id: string;
  session_id: string;
  visitor_id: string;
  page_url: string;
  page_title: string;
  entered_at: string;
  engagement_seconds: number;
  referrer: string;
}

export type AnalyticsEventType =
  | 'quote_modal_open'
  | 'quote_form_start'
  | 'quote_submitted'
  | 'contact_submitted'
  | 'page_view';

export interface AnalyticsEventRecord {
  id: string;
  session_id: string;
  visitor_id: string;
  event_type: AnalyticsEventType;
  page_url: string;
  metadata_summary: string;
  timestamp: string;
}

export type LeadEnquiryType = 'quote' | 'contact';

export type LeadSegment = 'Residential' | 'Commercial';

export type LeadStatus =
  | 'New'
  | 'Follow-Up'
  | 'Converted'
  | 'Lost';

export type LegacyLeadStatus =
  | LeadStatus
  | 'Contacted'
  | 'In Discussion'
  | 'Closed';

export type EmailNotificationStatus =
  | 'sent'
  | 'pending_resend_config'
  | 'pending_smtp_config'
  | 'failed'
  | 'queued';

export interface LeadNote {
  id: string;
  author: string;
  content: string;
  created_at: string;
}

export interface LeadStatusHistoryEntry {
  id: string;
  old_status: LeadStatus;
  new_status: LeadStatus;
  changed_by: string;
  changed_at: string;
}

export interface LeadRecord {
  id: string;
  enquiry_type: LeadEnquiryType;
  customer_segment: LeadSegment;
  customer_name: string;
  email: string;
  phone: string;
  city: string;
  company_name: string;
  project_location: string;
  project_type: string;
  required_capacity: string;
  source_page: string;
  message: string;
  status: LeadStatus;
  notes: LeadNote[];
  status_history: LeadStatusHistoryEntry[];
  submitted_at: string;
  updated_at: string;
  email_notification_status: EmailNotificationStatus;
  email_notification_detail: string;
  dedup_hash: string;
  visitor_id?: string;
}

export interface FirestoreQuotaUsage {
  date_key: string;
  reads: number;
  writes: number;
  daily_read_limit: number;
  daily_write_limit: number;
  read_percent: number;
  write_percent: number;
  warning: boolean;
}

export interface AnalyticsRetentionConfig {
  retention_days: 30 | 90 | 180 | 365;
  last_purged_at?: string;
}

// ==========================================
// INDEPENDENT INDIA MAP MANAGER MODULE
// ==========================================
export type IndiaMapEntryStatus = 'Published' | 'Draft' | 'Hidden';

export interface IndiaMapEntry {
  id: string;
  project_name: string;
  client_name?: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  installed_capacity: string; // e.g., "1808 kWp", "6 MW"
  project_type?: 'Industrial Rooftop' | 'Ground-Mounted' | 'Solar Carport' | 'Hybrid EPC';
  installation_status?: 'Commissioned' | 'Under Construction' | 'Ongoing';
  completion_year?: string;
  photo_url: string;
  summary?: string;
  visibility_status: IndiaMapEntryStatus; // Only 'Published' entries appear on the homepage map
  linked_project_id?: string; // Optional manual link to an existing project on the Projects page
  created_at: string;
  updated_at: string;
}

export * from './documents';

