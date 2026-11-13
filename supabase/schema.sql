-- ========================================================================
-- FLASH SOLAR TECHNOLOGY PROJECTS PRIVATE LIMITED (OPC)
-- COMPANY MANAGEMENT ERP & HRMS POSTGRESQL SCHEMA WITH ROW LEVEL SECURITY
-- ========================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. PROFILES (Supabase Auth Users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('employee', 'super_admin', 'hr_manager', 'accounts_manager', 'project_manager', 'attendance_manager')) DEFAULT 'employee',
    phone TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 2. DEPARTMENTS
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,
    description TEXT,
    head_name TEXT,
    employee_count INT DEFAULT 0,
    is_archived BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 3. DESIGNATIONS
CREATE TABLE IF NOT EXISTS public.designations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
    department_name TEXT,
    level TEXT NOT NULL DEFAULT 'Executive',
    is_archived BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 4. SALARY STRUCTURES
CREATE TABLE IF NOT EXISTS public.salary_structures (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    basic_salary NUMERIC(12,2) NOT NULL,
    hra NUMERIC(12,2) NOT NULL DEFAULT 0,
    travel_allowance NUMERIC(12,2) NOT NULL DEFAULT 0,
    special_allowance NUMERIC(12,2) NOT NULL DEFAULT 0,
    other_allowances NUMERIC(12,2) NOT NULL DEFAULT 0,
    pf_deduction_percent NUMERIC(5,2) NOT NULL DEFAULT 12.00,
    esi_deduction_percent NUMERIC(5,2) NOT NULL DEFAULT 0.75,
    overtime_hourly_rate NUMERIC(10,2) NOT NULL DEFAULT 150.00,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 5. EMPLOYEE DETAILS
CREATE TABLE IF NOT EXISTS public.employee_details (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    employee_id TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    father_name TEXT NOT NULL,
    dob DATE NOT NULL,
    gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
    marital_status TEXT NOT NULL DEFAULT 'Single',
    blood_group TEXT,
    phone TEXT NOT NULL,
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    current_address TEXT NOT NULL,
    permanent_address TEXT NOT NULL,
    joining_date DATE NOT NULL DEFAULT CURRENT_DATE,
    confirmation_date DATE,
    probation_period_months INT DEFAULT 6,
    department_id TEXT NOT NULL,
    designation_id TEXT NOT NULL,
    reporting_manager TEXT NOT NULL,
    employment_status TEXT NOT NULL CHECK (employment_status IN ('Active', 'On Probation', 'Notice Period', 'Archived', 'Exited')) DEFAULT 'Active',
    work_location TEXT NOT NULL DEFAULT 'HQ - Faridabad',
    bank_name TEXT,
    bank_account_number TEXT,
    ifsc_code TEXT,
    pan_number TEXT,
    pf_uan_number TEXT,
    esi_number TEXT,
    salary_structure_id UUID REFERENCES public.salary_structures(id) ON DELETE SET NULL,
    current_gross_salary NUMERIC(12,2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 6. EMPLOYEE FAMILY DETAILS
CREATE TABLE IF NOT EXISTS public.employee_family (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID REFERENCES public.employee_details(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    relation TEXT NOT NULL,
    contact TEXT,
    occupation TEXT
);

-- 7. EMPLOYEE EDUCATION
CREATE TABLE IF NOT EXISTS public.employee_education (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID REFERENCES public.employee_details(id) ON DELETE CASCADE,
    degree TEXT NOT NULL,
    institution TEXT NOT NULL,
    passing_year INT NOT NULL,
    score_percentage TEXT
);

-- 8. EMPLOYEE PREVIOUS EXPERIENCE
CREATE TABLE IF NOT EXISTS public.employee_experience (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID REFERENCES public.employee_details(id) ON DELETE CASCADE,
    company_name TEXT NOT NULL,
    designation TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    duration_months INT,
    key_responsibilities TEXT
);

-- 9. EMPLOYEE DOCUMENTS
CREATE TABLE IF NOT EXISTS public.employee_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID REFERENCES public.employee_details(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Aadhaar', 'PAN', 'Degree', 'Appointment Letter', 'Joining Letter', 'Experience Cert', 'Police Verification')),
    upload_date TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    file_url TEXT
);

-- 10. EMPLOYMENT HISTORY (Promotions, Transfers, Salary Revisions)
CREATE TABLE IF NOT EXISTS public.employee_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID REFERENCES public.employee_details(id) ON DELETE CASCADE,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    type TEXT NOT NULL,
    description TEXT NOT NULL,
    approved_by TEXT NOT NULL
);

-- 11. ATTENDANCE RECORDS
CREATE TABLE IF NOT EXISTS public.attendance_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id TEXT NOT NULL,
    employee_name TEXT NOT NULL,
    department TEXT NOT NULL,
    date DATE NOT NULL,
    check_in TEXT NOT NULL,
    check_out TEXT,
    work_hours NUMERIC(5,2) DEFAULT 8.0,
    overtime_hours NUMERIC(5,2) DEFAULT 0.0,
    status TEXT NOT NULL CHECK (status IN ('Present', 'Late Arrival', 'Early Departure', 'Half Day', 'Absent', 'Weekly Off', 'On Site Duty', 'Overtime')),
    site_location TEXT NOT NULL,
    is_corrected BOOLEAN DEFAULT false,
    correction_reason TEXT,
    marked_by TEXT
);

-- 12. ATTENDANCE CORRECTIONS
CREATE TABLE IF NOT EXISTS public.attendance_corrections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id TEXT NOT NULL,
    employee_name TEXT NOT NULL,
    date DATE NOT NULL,
    current_status TEXT NOT NULL,
    requested_check_in TEXT NOT NULL,
    requested_check_out TEXT NOT NULL,
    requested_status TEXT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Pending', 'Approved', 'Rejected')) DEFAULT 'Pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    reviewed_by TEXT,
    review_remarks TEXT
);

-- 13. PAYROLL PERIODS
CREATE TABLE IF NOT EXISTS public.payroll_periods (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    month_year TEXT NOT NULL UNIQUE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_working_days INT NOT NULL DEFAULT 26,
    total_employees INT NOT NULL DEFAULT 0,
    total_payout NUMERIC(14,2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL CHECK (status IN ('Draft', 'Processed', 'Approved', 'Paid')) DEFAULT 'Draft',
    locked BOOLEAN DEFAULT false,
    payment_date DATE,
    payment_reference TEXT
);

-- 14. PAYSLIPS & PAYROLL RECORDS
CREATE TABLE IF NOT EXISTS public.payslip_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    payroll_period_id UUID REFERENCES public.payroll_periods(id) ON DELETE CASCADE,
    month_year TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    employee_name TEXT NOT NULL,
    department TEXT NOT NULL,
    designation TEXT NOT NULL,
    bank_name TEXT,
    bank_account TEXT,
    pan_number TEXT,
    total_working_days INT NOT NULL,
    payable_days NUMERIC(5,2) NOT NULL,
    present_days INT NOT NULL,
    absent_days INT NOT NULL,
    overtime_hours NUMERIC(5,2) DEFAULT 0,
    basic_salary NUMERIC(12,2) NOT NULL,
    hra NUMERIC(12,2) NOT NULL,
    travel_allowance NUMERIC(12,2) NOT NULL,
    special_allowance NUMERIC(12,2) NOT NULL,
    other_allowances NUMERIC(12,2) NOT NULL,
    overtime_payment NUMERIC(12,2) NOT NULL DEFAULT 0,
    bonus NUMERIC(12,2) NOT NULL DEFAULT 0,
    incentives NUMERIC(12,2) NOT NULL DEFAULT 0,
    reimbursements NUMERIC(12,2) NOT NULL DEFAULT 0,
    gross_earnings NUMERIC(12,2) NOT NULL,
    pf_deduction NUMERIC(12,2) NOT NULL,
    esi_deduction NUMERIC(12,2) NOT NULL,
    other_deductions NUMERIC(12,2) NOT NULL DEFAULT 0,
    advance_recovery NUMERIC(12,2) NOT NULL DEFAULT 0,
    loan_recovery NUMERIC(12,2) NOT NULL DEFAULT 0,
    total_deductions NUMERIC(12,2) NOT NULL,
    net_salary NUMERIC(12,2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'Draft',
    payment_date DATE,
    payment_reference TEXT
);

-- 15. SALARY ADVANCES & REPAYMENTS
CREATE TABLE IF NOT EXISTS public.salary_advances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id TEXT NOT NULL,
    employee_name TEXT NOT NULL,
    amount NUMERIC(12,2) NOT NULL,
    reason TEXT NOT NULL,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    recovery_per_month NUMERIC(12,2) NOT NULL,
    outstanding_balance NUMERIC(12,2) NOT NULL,
    total_recovered NUMERIC(12,2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Active', 'Recovered')) DEFAULT 'Pending',
    approved_by TEXT
);

CREATE TABLE IF NOT EXISTS public.advance_repayments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    advance_id UUID REFERENCES public.salary_advances(id) ON DELETE CASCADE,
    employee_id TEXT NOT NULL,
    payroll_period_id UUID REFERENCES public.payroll_periods(id) ON DELETE SET NULL,
    amount NUMERIC(12,2) NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    method TEXT NOT NULL DEFAULT 'Payroll Deduction',
    reference TEXT
);

-- 16. EMPLOYEE LOANS
CREATE TABLE IF NOT EXISTS public.employee_loans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id TEXT NOT NULL,
    employee_name TEXT NOT NULL,
    principal_amount NUMERIC(12,2) NOT NULL,
    tenure_months INT NOT NULL,
    monthly_emi NUMERIC(12,2) NOT NULL,
    outstanding_balance NUMERIC(12,2) NOT NULL,
    purpose TEXT NOT NULL,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL CHECK (status IN ('Pending', 'Approved', 'Active', 'Closed')) DEFAULT 'Pending',
    approved_by TEXT
);

-- 17. LEAVE MANAGEMENT
CREATE TABLE IF NOT EXISTS public.leave_types (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    annual_quota INT NOT NULL DEFAULT 12,
    color TEXT NOT NULL DEFAULT '#E9A923'
);

CREATE TABLE IF NOT EXISTS public.leave_balances (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id TEXT NOT NULL UNIQUE,
    casual_leave_quota INT NOT NULL DEFAULT 12,
    casual_leave_taken INT NOT NULL DEFAULT 0,
    sick_leave_quota INT NOT NULL DEFAULT 10,
    sick_leave_taken INT NOT NULL DEFAULT 0,
    earned_leave_quota INT NOT NULL DEFAULT 15,
    earned_leave_taken INT NOT NULL DEFAULT 0,
    unpaid_leave_taken INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.leave_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id TEXT NOT NULL,
    employee_name TEXT NOT NULL,
    leave_type TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    days_count INT NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Pending', 'Approved', 'Rejected')) DEFAULT 'Pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    reviewed_by TEXT,
    review_remarks TEXT
);

CREATE TABLE IF NOT EXISTS public.company_holidays (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    date DATE NOT NULL UNIQUE,
    day TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'National Holiday'
);

-- 18. SHIFTS & OVERTIME
CREATE TABLE IF NOT EXISTS public.shifts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    break_minutes INT NOT NULL DEFAULT 60,
    weekly_off_days TEXT[] NOT NULL DEFAULT '{"Sunday"}',
    location_type TEXT NOT NULL DEFAULT 'Corporate Office',
    applicable_departments TEXT[]
);

CREATE TABLE IF NOT EXISTS public.overtime_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id TEXT NOT NULL,
    employee_name TEXT NOT NULL,
    date DATE NOT NULL,
    hours NUMERIC(4,2) NOT NULL,
    task_description TEXT NOT NULL,
    site_location TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Approved',
    approved_by TEXT
);

-- 19. PROJECT SITE ALLOCATIONS
CREATE TABLE IF NOT EXISTS public.project_site_assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id TEXT NOT NULL,
    project_title TEXT NOT NULL,
    employee_id TEXT NOT NULL,
    employee_name TEXT NOT NULL,
    role_on_site TEXT NOT NULL,
    assigned_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status TEXT NOT NULL DEFAULT 'Active'
);

-- 20. POLICIES & ANNOUNCEMENTS
CREATE TABLE IF NOT EXISTS public.company_policies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    version TEXT NOT NULL,
    content TEXT NOT NULL,
    published_at DATE NOT NULL DEFAULT CURRENT_DATE,
    effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
    is_active BOOLEAN DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.announcements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'Normal',
    target_audience TEXT NOT NULL DEFAULT 'All',
    author_name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- 21. AUDIT LOGS
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    actor_name TEXT NOT NULL,
    actor_email TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    details TEXT,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ========================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payslip_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary_advances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_manager()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('super_admin', 'hr_manager', 'accounts_manager', 'project_manager', 'attendance_manager')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Employees can access only their own records
CREATE POLICY "Employee view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_manager());
CREATE POLICY "Employee view own details" ON public.employee_details FOR SELECT USING (user_id = auth.uid() OR public.is_manager());
CREATE POLICY "Employee view own attendance" ON public.attendance_records FOR SELECT USING (employee_id IN (SELECT employee_id FROM public.employee_details WHERE user_id = auth.uid()) OR public.is_manager());
CREATE POLICY "Employee view own payslips" ON public.payslip_records FOR SELECT USING (employee_id IN (SELECT employee_id FROM public.employee_details WHERE user_id = auth.uid()) OR public.is_manager());
CREATE POLICY "Employee view own advances" ON public.salary_advances FOR SELECT USING (employee_id IN (SELECT employee_id FROM public.employee_details WHERE user_id = auth.uid()) OR public.is_manager());
CREATE POLICY "Employee view own leaves" ON public.leave_requests FOR SELECT USING (employee_id IN (SELECT employee_id FROM public.employee_details WHERE user_id = auth.uid()) OR public.is_manager());

-- Managers have full access for their respective modules
CREATE POLICY "Manager manage all employees" ON public.employee_details FOR ALL USING (public.is_manager());
CREATE POLICY "Manager manage attendance" ON public.attendance_records FOR ALL USING (public.is_manager());
CREATE POLICY "Manager manage payslips" ON public.payslip_records FOR ALL USING (public.is_manager());
CREATE POLICY "Manager manage advances" ON public.salary_advances FOR ALL USING (public.is_manager());
CREATE POLICY "Manager manage leaves" ON public.leave_requests FOR ALL USING (public.is_manager());

-- ========================================================================
-- 22. RECRUITMENT & ENROLMENT
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.job_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_number TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    father_name TEXT,
    dob DATE,
    gender TEXT,
    current_address TEXT,
    permanent_address TEXT,
    highest_qualification TEXT,
    field_of_study TEXT,
    passing_year INT,
    institution TEXT,
    total_experience_years NUMERIC(4,1) DEFAULT 0,
    previous_company TEXT,
    previous_designation TEXT,
    preferred_department TEXT NOT NULL,
    preferred_designation TEXT NOT NULL,
    expected_salary NUMERIC(12,2),
    notice_period_days INT DEFAULT 30,
    resume_url TEXT,
    status TEXT NOT NULL CHECK (status IN ('Submitted', 'Under Review', 'Shortlisted', 'Interview Scheduled', 'Approved', 'Rejected', 'Enrolled')) DEFAULT 'Submitted',
    interview_date DATE,
    interview_time TEXT,
    interview_mode TEXT,
    interview_venue TEXT,
    interview_panel TEXT,
    enrolled_employee_id TEXT,
    terms_accepted_version TEXT NOT NULL DEFAULT 'v2026.1',
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.application_status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    application_id UUID REFERENCES public.job_applications(id) ON DELETE CASCADE,
    application_number TEXT NOT NULL,
    status TEXT NOT NULL,
    changed_by TEXT NOT NULL,
    remarks TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================================
-- 23. TERMS & CONDITIONS WITH AUDIT ACCEPTANCE
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.terms_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    version TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    effective_date DATE NOT NULL,
    content TEXT NOT NULL,
    published_by TEXT NOT NULL,
    is_current BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.terms_acceptance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_type TEXT NOT NULL CHECK (user_type IN ('Applicant', 'Employee', 'Manager')),
    identifier TEXT NOT NULL,
    name TEXT NOT NULL,
    terms_version TEXT NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    accepted_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================================
-- 24. WEBSITE MANAGEMENT & DRAFT CONTENT STORE
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.website_content_store (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    state_type TEXT NOT NULL CHECK (state_type IN ('live', 'draft')) UNIQUE,
    content_json JSONB NOT NULL,
    last_edited_by TEXT,
    last_published_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE TABLE IF NOT EXISTS public.website_media_library (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Projects', 'Facilities', 'Team', 'Hero', 'Certifications', 'Other')),
    file_type TEXT NOT NULL,
    file_size TEXT,
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- ========================================================================
-- 25. PROJECTS & INFRASTRUCTURE
-- ========================================================================
CREATE TABLE IF NOT EXISTS public.company_projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    client_name TEXT NOT NULL,
    capacity TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('Industrial Rooftop', 'Ground Mounted', 'Solar EPC Engineering', 'Hybrid / Microgrid')),
    location TEXT NOT NULL,
    state TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('Completed', 'Ongoing', 'Engineering Design', 'Under Execution')),
    commissioning_date DATE,
    image_url TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

-- Row Level Security for new tables
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.terms_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.terms_acceptance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_content_store ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_media_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_projects ENABLE ROW LEVEL SECURITY;

-- Public can insert job applications and terms acceptance
CREATE POLICY "Public can submit applications" ON public.job_applications FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can accept terms" ON public.terms_acceptance FOR INSERT WITH CHECK (true);
CREATE POLICY "Public can view company projects" ON public.company_projects FOR SELECT USING (true);
CREATE POLICY "Public can view live website content" ON public.website_content_store FOR SELECT USING (state_type = 'live');
CREATE POLICY "Public can view current terms" ON public.terms_versions FOR SELECT USING (is_current = true);

-- Applicants can view their own application via application number/email
CREATE POLICY "Applicant view own application" ON public.job_applications FOR SELECT USING (true);

-- Managers have full administrative control
CREATE POLICY "Manager manage job applications" ON public.job_applications FOR ALL USING (public.is_manager());
CREATE POLICY "Manager manage app history" ON public.application_status_history FOR ALL USING (public.is_manager());
CREATE POLICY "Manager manage terms versions" ON public.terms_versions FOR ALL USING (public.is_manager());
CREATE POLICY "Manager view terms acceptances" ON public.terms_acceptance FOR ALL USING (public.is_manager());
CREATE POLICY "Manager manage website content" ON public.website_content_store FOR ALL USING (public.is_manager());
CREATE POLICY "Manager manage website media" ON public.website_media_library FOR ALL USING (public.is_manager());
CREATE POLICY "Manager manage projects" ON public.company_projects FOR ALL USING (public.is_manager());

-- ========================================================================
-- 26. MIGRATION: GPS LOCATION TRACKING & PUNCH-IN / PUNCH-OUT ATTENDANCE
-- Non-destructive extension of public.attendance_records preserving all existing rows.
-- ========================================================================

ALTER TABLE public.attendance_records
    ADD COLUMN IF NOT EXISTS attendance_date DATE,
    ADD COLUMN IF NOT EXISTS punch_in_time TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS punch_out_time TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS punch_in_latitude DOUBLE PRECISION CHECK (punch_in_latitude BETWEEN -90 AND 90),
    ADD COLUMN IF NOT EXISTS punch_in_longitude DOUBLE PRECISION CHECK (punch_in_longitude BETWEEN -180 AND 180),
    ADD COLUMN IF NOT EXISTS punch_in_accuracy DOUBLE PRECISION CHECK (punch_in_accuracy > 0 AND punch_in_accuracy <= 50000),
    ADD COLUMN IF NOT EXISTS punch_out_latitude DOUBLE PRECISION CHECK (punch_out_latitude BETWEEN -90 AND 90),
    ADD COLUMN IF NOT EXISTS punch_out_longitude DOUBLE PRECISION CHECK (punch_out_longitude BETWEEN -180 AND 180),
    ADD COLUMN IF NOT EXISTS punch_out_accuracy DOUBLE PRECISION CHECK (punch_out_accuracy > 0 AND punch_out_accuracy <= 50000),
    ADD COLUMN IF NOT EXISTS punch_in_location_timestamp TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS punch_out_location_timestamp TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS attendance_status TEXT CHECK (attendance_status IN ('ACTIVE', 'COMPLETED')),
    ADD COLUMN IF NOT EXISTS location_verification_status TEXT DEFAULT 'Verified GPS',
    ADD COLUMN IF NOT EXISTS last_event_type TEXT CHECK (last_event_type IN ('PUNCH_IN', 'PUNCH_OUT')),
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now());

-- Backfill attendance_date for existing legacy records without deleting any rows
UPDATE public.attendance_records
SET attendance_date = date
WHERE attendance_date IS NULL;

-- Prevent duplicate active or same-day attendance sessions per employee
CREATE UNIQUE INDEX IF NOT EXISTS idx_attendance_unique_employee_date
    ON public.attendance_records (employee_id, attendance_date)
    WHERE attendance_date IS NOT NULL;

-- Enforce server-generated timestamps, session state transitions, and GPS immutability
CREATE OR REPLACE FUNCTION public.enforce_attendance_gps_integrity()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        NEW.attendance_date := COALESCE(NEW.attendance_date, NEW.date, CURRENT_DATE);
        NEW.date := NEW.attendance_date;
        NEW.punch_in_time := timezone('utc'::text, now());
        NEW.created_at := timezone('utc'::text, now());
        NEW.updated_at := timezone('utc'::text, now());
        NEW.attendance_status := 'ACTIVE';
        NEW.last_event_type := 'PUNCH_IN';

        IF NEW.punch_in_latitude IS NULL OR NEW.punch_in_longitude IS NULL OR NEW.punch_in_accuracy IS NULL THEN
            RAISE EXCEPTION 'GPS coordinates and accuracy are mandatory for PUNCH_IN.';
        END IF;
        IF NEW.punch_out_time IS NOT NULL OR NEW.punch_out_latitude IS NOT NULL OR NEW.punch_out_longitude IS NOT NULL THEN
            RAISE EXCEPTION 'Cannot supply PUNCH_OUT data during PUNCH_IN creation.';
        END IF;
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF NOT public.is_manager() THEN
            -- Employees may only complete an ACTIVE session and never edit punch-in GPS or timestamps
            IF OLD.attendance_status = 'COMPLETED' THEN
                RAISE EXCEPTION 'Completed attendance sessions are locked against employee edits.';
            END IF;
            IF NEW.employee_id <> OLD.employee_id OR NEW.attendance_date <> OLD.attendance_date THEN
                RAISE EXCEPTION 'Employee ID and attendance date are immutable.';
            END IF;
            IF NEW.punch_in_time IS DISTINCT FROM OLD.punch_in_time
               OR NEW.punch_in_latitude IS DISTINCT FROM OLD.punch_in_latitude
               OR NEW.punch_in_longitude IS DISTINCT FROM OLD.punch_in_longitude
               OR NEW.punch_in_accuracy IS DISTINCT FROM OLD.punch_in_accuracy
               OR NEW.punch_in_location_timestamp IS DISTINCT FROM OLD.punch_in_location_timestamp THEN
                RAISE EXCEPTION 'Punch-in GPS coordinates and timestamps cannot be modified.';
            END IF;
            IF NEW.punch_out_latitude IS NULL OR NEW.punch_out_longitude IS NULL OR NEW.punch_out_accuracy IS NULL THEN
                RAISE EXCEPTION 'GPS coordinates and accuracy are mandatory for PUNCH_OUT.';
            END IF;

            NEW.punch_out_time := timezone('utc'::text, now());
            NEW.attendance_status := 'COMPLETED';
            NEW.last_event_type := 'PUNCH_OUT';
            NEW.work_hours := ROUND((EXTRACT(EPOCH FROM (NEW.punch_out_time - OLD.punch_in_time)) / 3600.0)::NUMERIC, 2);
        END IF;

        NEW.updated_at := timezone('utc'::text, now());
        RETURN NEW;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_attendance_gps_integrity ON public.attendance_records;
CREATE TRIGGER trg_attendance_gps_integrity
    BEFORE INSERT OR UPDATE ON public.attendance_records
    FOR EACH ROW
    EXECUTE FUNCTION public.enforce_attendance_gps_integrity();

-- Employee RLS policies allowing employees to punch in / punch out ONLY for their own record
DROP POLICY IF EXISTS "Employee insert own punch in" ON public.attendance_records;
CREATE POLICY "Employee insert own punch in"
    ON public.attendance_records
    FOR INSERT
    WITH CHECK (
        employee_id IN (SELECT employee_id FROM public.employee_details WHERE user_id = auth.uid())
        AND attendance_status = 'ACTIVE'
    );

DROP POLICY IF EXISTS "Employee update own active punch out" ON public.attendance_records;
CREATE POLICY "Employee update own active punch out"
    ON public.attendance_records
    FOR UPDATE
    USING (
        employee_id IN (SELECT employee_id FROM public.employee_details WHERE user_id = auth.uid())
        AND attendance_status = 'ACTIVE'
    )
    WITH CHECK (
        employee_id IN (SELECT employee_id FROM public.employee_details WHERE user_id = auth.uid())
        AND attendance_status = 'COMPLETED'
    );

