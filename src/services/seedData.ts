import {
  CompanyInformation,
  ExecutiveLeader,
  CompanyProject,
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
  ProjectSiteAssignment,
  CompanyPolicy,
  Announcement,
  AuditLog,
  CompanyService,
  TermsVersion,
  JobApplication,
  ApplicationStatusHistory,
  WebsiteContent,
  WebsiteMediaItem,
  TermsAcceptanceRecord
} from '../types';

export const initialCompanyInfo: CompanyInformation = {
  id: 'info-1',
  company_name: 'Flash Solar Technology Projects Private Limited (OPC)',
  legal_status: 'Private Limited (One Person Company) - Registered Solar EPC',
  tagline: 'Powering Industries. Building a Sustainable Future.',
  founded_year: '2020',
  registered_office: 'Jagdishpur Urf Bajopur, Najibabad, Bijnor 246763, Uttar Pradesh, India',
  corporate_office: 'Jagdishpur Urf Bajopur, Najibabad, Bijnor 246763, Uttar Pradesh, India',
  primary_email: 'alishamsher1975@gmail.com',
  careers_email: 'aayanmalik3114@gmail.com',
  primary_phone: '+91-9548833701',
  directors: ['Shamsher Ali (Managing Director & Founder)'],
  total_installed_capacity: '16.5+ MWp',
  total_projects_count: 24,
  states_operational: 4,
  safety_record_hours: '1,250,000+ Safe Man-Hours',
  managing_director: 'Shamsher Ali',
  system_admin: 'Aayan Malik',
  lead_engineer: 'Mohd Altaf'
};

export const initialExecutives: ExecutiveLeader[] = [
  {
    id: 'exec-shamsher',
    name: 'Shamsher Ali',
    designation: 'Managing Director & Founder',
    specialty: 'Solar Operations · On-Grid & Off-Grid Utility Systems',
    experience: '15+ years',
    phone: '+91 9548833701',
    email: 'alishamsher1975@gmail.com',
    image_url: '/owner_image.png',
    role: 'super_admin'
  },
  {
    id: 'exec-altaf',
    name: 'Mohd Altaf',
    designation: 'Lead Solar Engineer',
    specialty: 'Rooftop & Ground Mounting PV Engineering',
    experience: '8+ years',
    phone: '+91 8171197400',
    email: 'altaf8132@gmail.com',
    image_url: '/assets/team/mohd_altaf.jpg',
    role: 'project_manager'
  },
  {
    id: 'exec-aayan',
    name: 'Mohammad Aayan',
    designation: 'System Admin & Executive',
    specialty: 'ERP Engineering · Enterprise Operations · Management',
    experience: '3 years',
    phone: '+91 8650367876',
    email: 'aayanmalik3114@gmail.com',
    image_url: '/assets/team/mohammad_aayan_executive_1797360931686.jpg',
    role: 'super_admin'
  }
];

export const initialDepartments: Department[] = [
  {
    id: 'dept-1',
    name: 'Solar EPC Projects & Execution',
    code: 'EPC-EXEC',
    description: 'Rooftop mounting, purlin clamp installation, civil piling, and field execution teams.',
    head_name: 'Rajesh Sharma',
    employee_count: 14,
    is_archived: false
  },
  {
    id: 'dept-2',
    name: 'Electrical & Grid Engineering',
    code: 'ELEC-ENG',
    description: 'Inverter stations, HT substation yards, 11kV/33kV evacuation, and grid synchronization.',
    head_name: 'Vikas Deshmukh',
    employee_count: 8,
    is_archived: false
  },
  {
    id: 'dept-3',
    name: 'Solar Design & PVsyst Modeling',
    code: 'DES-ENG',
    description: '3D shadow profiling, PVsyst generation modeling, and SLD electrical engineering.',
    head_name: 'Pooja Verma',
    employee_count: 6,
    is_archived: false
  },
  {
    id: 'dept-4',
    name: 'Quality Assurance & HSE Safety',
    code: 'QA-HSE',
    description: 'Zero-harm policy enforcement, high-altitude lifeline audits, and CEIG clearances.',
    head_name: 'Col. Sanjeev Rawat',
    employee_count: 5,
    is_archived: false
  },
  {
    id: 'dept-5',
    name: 'Corporate Accounts & Finance',
    code: 'ACC-FIN',
    description: 'Statutory payroll, contractor invoicing, advance reconciliations, and budgeting.',
    head_name: 'Alok Nath Mishra',
    employee_count: 4,
    is_archived: false
  },
  {
    id: 'dept-6',
    name: 'Human Resources & Administration',
    code: 'HR-ADMIN',
    description: 'Personnel management, attendance registers, shift planning, and corporate compliance.',
    head_name: 'Shamsher Ali',
    employee_count: 5,
    is_archived: false
  }
];

export const initialDesignations: Designation[] = [
  { id: 'des-1', title: 'Solar Installation Technician', department_id: 'dept-1', department_name: 'Solar EPC Projects & Execution', level: 'Technician', is_archived: false },
  { id: 'des-2', title: 'Lead Electrical Engineer', department_id: 'dept-2', department_name: 'Electrical & Grid Engineering', level: 'Lead Engineer', is_archived: false },
  { id: 'des-3', title: 'Senior Solar Design Engineer', department_id: 'dept-3', department_name: 'Solar Design & PVsyst Modeling', level: 'Senior Engineer', is_archived: false },
  { id: 'des-4', title: 'Site Operations Supervisor', department_id: 'dept-1', department_name: 'Solar EPC Projects & Execution', level: 'Supervisor', is_archived: false },
  { id: 'des-5', title: 'Chief Safety Officer (HSE)', department_id: 'dept-4', department_name: 'Quality Assurance & HSE Safety', level: 'Manager', is_archived: false },
  { id: 'des-6', title: 'Senior Accounts Officer', department_id: 'dept-5', department_name: 'Corporate Accounts & Finance', level: 'Officer', is_archived: false }
];

export const initialManagers: ManagerAccount[] = [
  {
    id: 'mgr-shamsher',
    user_id: 'usr-mgr-shamsher',
    manager_code: 'FSTP-MGR-001',
    full_name: 'Shamsher Ali',
    email: 'alishamsher1975@gmail.com',
    designation: 'Managing Director & Founder',
    department: 'Solar EPC Operations & Management',
    role: 'super_admin',
    can_manage_employees: true,
    can_manage_attendance: true,
    can_manage_payroll: true,
    can_manage_advances: true,
    can_manage_leaves: true,
    can_manage_projects: true,
    can_manage_policies: true,
    created_at: '2026-01-01T09:00:00.000Z'
  },
  {
    id: 'mgr-aayan',
    user_id: 'usr-mgr-aayan',
    manager_code: 'FSTP-MGR-002',
    full_name: 'Aayan Malik',
    email: 'aayanmalik3114@gmail.com',
    designation: 'System Admin & Executive',
    department: 'Enterprise Operations & ERP Technology',
    role: 'super_admin',
    can_manage_employees: true,
    can_manage_attendance: true,
    can_manage_payroll: true,
    can_manage_advances: true,
    can_manage_leaves: true,
    can_manage_projects: true,
    can_manage_policies: true,
    created_at: '2026-01-01T09:00:00.000Z'
  },
  {
    id: 'mgr-altaf',
    user_id: 'usr-mgr-altaf',
    manager_code: 'FSTP-MGR-003',
    full_name: 'Mohd Altaf',
    email: 'altaf8132@gmail.com',
    designation: 'Lead Solar Engineer',
    department: 'Solar EPC Engineering & Design',
    role: 'project_manager',
    can_manage_employees: true,
    can_manage_attendance: true,
    can_manage_payroll: false,
    can_manage_advances: false,
    can_manage_leaves: true,
    can_manage_projects: true,
    can_manage_policies: true,
    created_at: '2026-01-01T09:00:00.000Z'
  }
];

export const initialSalaryStructures: SalaryStructure[] = [
  {
    id: 'sal-struct-1',
    name: 'Solar Site Lead Technician (Grade A)',
    basic_salary: 22000,
    hra: 9000,
    travel_allowance: 4000,
    special_allowance: 3000,
    other_allowances: 2000,
    pf_deduction_percent: 12,
    esi_deduction_percent: 0.75,
    overtime_hourly_rate: 180
  },
  {
    id: 'sal-struct-2',
    name: 'Electrical Engineer / Design Lead (Grade B)',
    basic_salary: 32000,
    hra: 14000,
    travel_allowance: 6000,
    special_allowance: 5000,
    other_allowances: 3000,
    pf_deduction_percent: 12,
    esi_deduction_percent: 0,
    overtime_hourly_rate: 250
  },
  {
    id: 'sal-struct-3',
    name: 'Site Operations Supervisor (Grade C)',
    basic_salary: 26000,
    hra: 11000,
    travel_allowance: 5000,
    special_allowance: 4000,
    other_allowances: 2500,
    pf_deduction_percent: 12,
    esi_deduction_percent: 0.75,
    overtime_hourly_rate: 220
  }
];

export const initialEmployees: EmployeeDetails[] = [
  {
    id: 'emp-1',
    user_id: 'usr-emp-1',
    employee_id: 'FSTP-EMP-101',
    full_name: 'Arun Kumar Verma',
    email: 'arun.verma@example.com',
    father_name: 'Rameshwar Verma',
    dob: '1995-04-18',
    gender: 'Male',
    marital_status: 'Married',
    blood_group: 'B+',
    phone: '+91 98765 43210',
    emergency_contact_name: 'Rameshwar Verma (Father)',
    emergency_contact_phone: '+91 98765 43211',
    current_address: 'H.No. 124, Gali No. 3, Ballabhgarh, Faridabad, Haryana - 121004',
    permanent_address: 'Village Badarpur, Dist. Aligarh, Uttar Pradesh - 202001',
    family_details: [
      { name: 'Rameshwar Verma', relation: 'Father', contact: '+91 98765 43211', occupation: 'Farmer' },
      { name: 'Sunita Verma', relation: 'Spouse', contact: '+91 98765 43212', occupation: 'Homemaker' }
    ],
    education_details: [
      { degree: 'Diploma in Electrical Engineering (3 Years)', institution: 'Govt. Polytechnic Aligarh', passing_year: 2016, score_percentage: '76.4%' },
      { degree: 'Senior Secondary (10+2 Science)', institution: 'UP Board', passing_year: 2013, score_percentage: '71.2%' }
    ],
    previous_experience: [
      { company_name: 'Sterling & Wilson Solar Ltd.', designation: 'Junior Solar Wireman', start_date: '2018-07-01', end_date: '2022-09-30', duration_months: 51, key_responsibilities: 'String cabling, DC junction box termination, and rooftop module bolting.' }
    ],
    previous_company: 'Sterling & Wilson Solar Ltd.',
    past_experience_years: 4,
    joining_date: '2022-11-01',
    confirmation_date: '2023-05-01',
    probation_period_months: 6,
    department_id: 'Solar EPC Projects & Execution',
    designation_id: 'Solar Installation Technician',
    reporting_manager: 'Rajesh Sharma (Head of Execution)',
    employment_status: 'Active',
    work_location: 'Cavendish 6MW Site (Laksar)',
    bank_name: 'HDFC Bank Ltd.',
    bank_account_number: '50100492817291',
    ifsc_code: 'HDFC0001244',
    pan_number: 'ABCPV9182K',
    pf_uan_number: '101492819281',
    esi_number: '110928172901',
    documents: [
      { id: 'doc-1', name: 'Aadhaar_Card_Arun.pdf', category: 'Aadhaar', upload_date: '2022-11-01' },
      { id: 'doc-2', name: 'PAN_Card_Arun.pdf', category: 'PAN', upload_date: '2022-11-01' },
      { id: 'doc-3', name: 'Appointment_Letter_FSTP.pdf', category: 'Appointment Letter', upload_date: '2022-11-02' }
    ],
    history: [
      { id: 'hist-1', date: '2022-11-01', type: 'Joining', description: 'Joined Flash Solar as Solar Installation Technician.', approved_by: 'Vikramaditya Rao' },
      { id: 'hist-2', date: '2023-05-01', type: 'Confirmation', description: 'Completed 6-month probation successfully with full confirmation.', approved_by: 'Meenakshi Sundaram' },
      { id: 'hist-3', date: '2024-04-01', type: 'Salary Revision', description: 'Annual appraisal increment to Grade A scale.', approved_by: 'Alok Nath Mishra' }
    ],
    salary_structure_id: 'sal-struct-1',
    current_gross_salary: 40000,
    created_at: '2022-11-01T09:00:00.000Z',
    updated_at: '2026-11-01T10:00:00.000Z'
  },
  {
    id: 'emp-2',
    user_id: 'usr-emp-2',
    employee_id: 'FSTP-EMP-102',
    full_name: 'Neha Saxena',
    email: 'neha.saxena@example.com',
    father_name: 'Mahesh Saxena',
    dob: '1997-09-12',
    gender: 'Female',
    marital_status: 'Single',
    blood_group: 'O+',
    phone: '+91 98112 33445',
    emergency_contact_name: 'Mahesh Saxena (Father)',
    emergency_contact_phone: '+91 98112 33440',
    current_address: 'Flat 402, Green Valley Apts, Sector 49, Gurugram, Haryana - 122018',
    permanent_address: 'Flat 402, Green Valley Apts, Sector 49, Gurugram, Haryana - 122018',
    family_details: [
      { name: 'Mahesh Saxena', relation: 'Father', contact: '+91 98112 33440', occupation: 'Retired Bank Officer' },
      { name: 'Radha Saxena', relation: 'Mother', contact: '+91 98112 33441', occupation: 'Teacher' }
    ],
    education_details: [
      { degree: 'B.Tech in Electrical & Electronics Engineering', institution: 'Delhi Technological University (DTU)', passing_year: 2019, score_percentage: '8.4 CGPA' }
    ],
    previous_experience: [
      { company_name: 'CleanMax Solar', designation: 'Solar PV Designer', start_date: '2019-08-01', end_date: '2023-01-15', duration_months: 41, key_responsibilities: 'PVsyst simulations, string sizing, and 3D shadow analysis.' }
    ],
    previous_company: 'CleanMax Solar',
    past_experience_years: 3.5,
    joining_date: '2023-02-01',
    confirmation_date: '2023-08-01',
    probation_period_months: 6,
    department_id: 'Solar Design & PVsyst Modeling',
    designation_id: 'Senior Solar Design Engineer',
    reporting_manager: 'Pooja Verma (Design Lead)',
    employment_status: 'Active',
    work_location: 'Corporate - Gurugram',
    bank_name: 'ICICI Bank',
    bank_account_number: '002101928172',
    ifsc_code: 'ICIC0000021',
    pan_number: 'DEFPS4819M',
    pf_uan_number: '101481920192',
    documents: [
      { id: 'doc-4', name: 'Degree_DTU_Neha.pdf', category: 'Degree', upload_date: '2023-02-01' },
      { id: 'doc-5', name: 'Appointment_Letter_Neha.pdf', category: 'Appointment Letter', upload_date: '2023-02-01' }
    ],
    history: [
      { id: 'hist-4', date: '2023-02-01', type: 'Joining', description: 'Joined Flash Solar Design department.', approved_by: 'Vikramaditya Rao' }
    ],
    salary_structure_id: 'sal-struct-2',
    current_gross_salary: 60000,
    created_at: '2023-02-01T09:00:00.000Z',
    updated_at: '2026-11-01T10:00:00.000Z'
  },
  {
    id: 'emp-3',
    user_id: 'usr-emp-3',
    employee_id: 'FSTP-EMP-103',
    full_name: 'Gurpreet Singh Gill',
    email: 'gurpreet.gill@example.com',
    father_name: 'Harbhajan Singh',
    dob: '1992-11-05',
    gender: 'Male',
    marital_status: 'Married',
    blood_group: 'A+',
    phone: '+91 97800 12399',
    emergency_contact_name: 'Jasleen Kaur (Spouse)',
    emergency_contact_phone: '+91 97800 12390',
    current_address: 'Plot 77, Model Town, Rewari, Haryana - 123401',
    permanent_address: 'VPO Jandiala Guru, Amritsar, Punjab - 143115',
    family_details: [
      { name: 'Jasleen Kaur', relation: 'Spouse', contact: '+91 97800 12390', occupation: 'Homemaker' }
    ],
    education_details: [
      { degree: 'B.Tech in Mechanical Engineering', institution: 'GNDU Amritsar', passing_year: 2014, score_percentage: '74.8%' }
    ],
    previous_experience: [
      { company_name: 'Tata Power Solar', designation: 'Assistant Site Manager', start_date: '2016-01-10', end_date: '2022-03-31', duration_months: 74, key_responsibilities: 'Civil piling, structural torque audits, and worker safety management.' }
    ],
    previous_company: 'Tata Power Solar',
    past_experience_years: 6,
    joining_date: '2022-04-15',
    confirmation_date: '2022-10-15',
    probation_period_months: 6,
    department_id: 'Solar EPC Projects & Execution',
    designation_id: 'Site Operations Supervisor',
    reporting_manager: 'Rajesh Sharma (Head of Execution)',
    employment_status: 'Active',
    work_location: 'Honda Cars Tapukara Site',
    bank_name: 'State Bank of India',
    bank_account_number: '30491827401',
    ifsc_code: 'SBIN0001048',
    pan_number: 'GHKPS1092P',
    pf_uan_number: '100491827491',
    documents: [
      { id: 'doc-6', name: 'Aadhaar_Gurpreet.pdf', category: 'Aadhaar', upload_date: '2022-04-15' },
      { id: 'doc-7', name: 'Appointment_Gurpreet.pdf', category: 'Appointment Letter', upload_date: '2022-04-15' }
    ],
    history: [
      { id: 'hist-5', date: '2022-04-15', type: 'Joining', description: 'Joined as Site Operations Supervisor.', approved_by: 'Vikramaditya Rao' },
      { id: 'hist-6', date: '2024-01-10', type: 'Department Transfer', description: 'Transferred to lead Honda Cars 1.8MW industrial project site.', approved_by: 'Rajesh Sharma' }
    ],
    salary_structure_id: 'sal-struct-3',
    current_gross_salary: 48500,
    created_at: '2022-04-15T09:00:00.000Z',
    updated_at: '2026-11-01T10:00:00.000Z'
  }
];

export const initialAttendance: AttendanceRecord[] = [
  {
    id: 'att-1',
    employee_id: 'FSTP-EMP-101',
    employee_name: 'Arun Kumar Verma',
    department: 'Solar EPC Projects & Execution',
    date: '2026-11-08',
    check_in: '08:45 AM',
    check_out: '05:30 PM',
    work_hours: 8.75,
    overtime_hours: 0.75,
    status: 'On Site Duty',
    site_location: 'Cavendish Industries (Laksar Site)',
    is_corrected: false
  },
  {
    id: 'att-2',
    employee_id: 'FSTP-EMP-102',
    employee_name: 'Neha Saxena',
    department: 'Solar Design & PVsyst Modeling',
    date: '2026-11-08',
    check_in: '09:05 AM',
    check_out: '06:00 PM',
    work_hours: 8.9,
    overtime_hours: 0,
    status: 'Present',
    site_location: 'Gurugram Corporate Office',
    is_corrected: false
  },
  {
    id: 'att-3',
    employee_id: 'FSTP-EMP-103',
    employee_name: 'Gurpreet Singh Gill',
    department: 'Solar EPC Projects & Execution',
    date: '2026-11-08',
    check_in: '08:30 AM',
    check_out: '06:15 PM',
    work_hours: 9.75,
    overtime_hours: 1.75,
    status: 'On Site Duty',
    site_location: 'Honda Cars Site (Tapukara)',
    is_corrected: false
  },
  {
    id: 'att-4',
    employee_id: 'FSTP-EMP-101',
    employee_name: 'Arun Kumar Verma',
    department: 'Solar EPC Projects & Execution',
    date: '2026-11-07',
    check_in: '09:25 AM',
    check_out: '05:30 PM',
    work_hours: 8.0,
    overtime_hours: 0,
    status: 'Late Arrival',
    site_location: 'Cavendish Industries (Laksar Site)',
    is_corrected: true,
    correction_reason: 'Rooftop safety harness distribution delayed by 20 mins'
  }
];

export const initialCorrectionRequests: AttendanceCorrectionRequest[] = [
  {
    id: 'cor-1',
    employee_id: 'FSTP-EMP-101',
    employee_name: 'Arun Kumar Verma',
    date: '2026-11-06',
    current_status: 'Late Arrival',
    requested_check_in: '08:45 AM',
    requested_check_out: '05:30 PM',
    requested_status: 'On Site Duty',
    reason: 'Was at Laksar 33kV substation yard coordinating HT transformer earthing test; site punch machine was out of range.',
    status: 'Pending',
    created_at: '2026-11-07T08:00:00.000Z'
  }
];

export const initialPayrollPeriods: PayrollPeriod[] = [
  {
    id: 'pay-per-nov2026',
    month_year: 'November 2026',
    start_date: '2026-11-01',
    end_date: '2026-11-30',
    total_working_days: 26,
    total_employees: 3,
    total_payout: 138540,
    status: 'Processed',
    locked: false,
    payment_date: '2026-12-05',
    payment_reference: 'NEFT-FSTP-PAYROLL-NOV26'
  },
  {
    id: 'pay-per-oct2026',
    month_year: 'October 2026',
    start_date: '2026-10-01',
    end_date: '2026-10-31',
    total_working_days: 26,
    total_employees: 3,
    total_payout: 137200,
    status: 'Paid',
    locked: true,
    payment_date: '2026-11-05',
    payment_reference: 'CMS-FSTP-SAL-OCT26-89102'
  }
];

export const initialPayslips: PayslipRecord[] = [
  {
    id: 'slip-1',
    payroll_period_id: 'pay-per-nov2026',
    month_year: 'November 2026',
    employee_id: 'FSTP-EMP-101',
    employee_name: 'Arun Kumar Verma',
    department: 'Solar EPC Projects & Execution',
    designation: 'Solar Installation Technician',
    bank_name: 'HDFC Bank Ltd.',
    bank_account: '50100492817291',
    pan_number: 'ABCPV9182K',
    total_working_days: 26,
    payable_days: 26,
    present_days: 25,
    absent_days: 1,
    overtime_hours: 8,
    basic_salary: 22000,
    hra: 9000,
    travel_allowance: 4000,
    special_allowance: 3000,
    other_allowances: 2000,
    overtime_payment: 1440,
    bonus: 1500,
    incentives: 0,
    reimbursements: 600,
    gross_earnings: 43540,
    pf_deduction: 2640,
    esi_deduction: 326,
    other_deductions: 0,
    advance_recovery: 2500,
    loan_recovery: 0,
    total_deductions: 5466,
    net_salary: 38074,
    status: 'Processed'
  },
  {
    id: 'slip-2',
    payroll_period_id: 'pay-per-nov2026',
    month_year: 'November 2026',
    employee_id: 'FSTP-EMP-102',
    employee_name: 'Neha Saxena',
    department: 'Solar Design & PVsyst Modeling',
    designation: 'Senior Solar Design Engineer',
    bank_name: 'ICICI Bank',
    bank_account: '002101928172',
    pan_number: 'DEFPS4819M',
    total_working_days: 26,
    payable_days: 26,
    present_days: 26,
    absent_days: 0,
    overtime_hours: 0,
    basic_salary: 32000,
    hra: 14000,
    travel_allowance: 6000,
    special_allowance: 5000,
    other_allowances: 3000,
    overtime_payment: 0,
    bonus: 2000,
    incentives: 1000,
    reimbursements: 0,
    gross_earnings: 63000,
    pf_deduction: 3840,
    esi_deduction: 0,
    other_deductions: 0,
    advance_recovery: 0,
    loan_recovery: 0,
    total_deductions: 3840,
    net_salary: 59160,
    status: 'Processed'
  },
  {
    id: 'slip-3',
    payroll_period_id: 'pay-per-nov2026',
    month_year: 'November 2026',
    employee_id: 'FSTP-EMP-103',
    employee_name: 'Gurpreet Singh Gill',
    department: 'Solar EPC Projects & Execution',
    designation: 'Site Operations Supervisor',
    bank_name: 'State Bank of India',
    bank_account: '30491827401',
    pan_number: 'GHKPS1092P',
    total_working_days: 26,
    payable_days: 26,
    present_days: 25,
    absent_days: 1,
    overtime_hours: 12,
    basic_salary: 26000,
    hra: 11000,
    travel_allowance: 5000,
    special_allowance: 4000,
    other_allowances: 2500,
    overtime_payment: 2640,
    bonus: 0,
    incentives: 0,
    reimbursements: 1200,
    gross_earnings: 52340,
    pf_deduction: 3120,
    esi_deduction: 392,
    other_deductions: 0,
    advance_recovery: 0,
    loan_recovery: 2000,
    total_deductions: 5512,
    net_salary: 46828,
    status: 'Processed'
  }
];

export const initialAdvances: SalaryAdvance[] = [
  {
    id: 'adv-1',
    employee_id: 'FSTP-EMP-101',
    employee_name: 'Arun Kumar Verma',
    amount: 10000,
    reason: 'Emergency electrical safety tool replacement and family medical expense',
    issue_date: '2026-10-15',
    recovery_per_month: 2500,
    outstanding_balance: 5000,
    total_recovered: 5000,
    status: 'Active',
    approved_by: 'Alok Nath Mishra'
  }
];

export const initialRepayments: AdvanceRepayment[] = [
  {
    id: 'rep-1',
    advance_id: 'adv-1',
    employee_id: 'FSTP-EMP-101',
    payroll_period_id: 'pay-per-oct2026',
    amount: 2500,
    date: '2026-11-05',
    method: 'Payroll Deduction',
    reference: 'SAL-DEDUCT-OCT26'
  },
  {
    id: 'rep-2',
    advance_id: 'adv-1',
    employee_id: 'FSTP-EMP-101',
    payroll_period_id: 'pay-per-nov2026',
    amount: 2500,
    date: '2026-12-05',
    method: 'Payroll Deduction',
    reference: 'SAL-DEDUCT-NOV26'
  }
];

export const initialLoans: EmployeeLoan[] = [
  {
    id: 'loan-1',
    employee_id: 'FSTP-EMP-103',
    employee_name: 'Gurpreet Singh Gill',
    principal_amount: 30000,
    tenure_months: 15,
    monthly_emi: 2000,
    outstanding_balance: 24000,
    purpose: 'Home electrical renovation & child school admission',
    issue_date: '2026-08-01',
    status: 'Active',
    approved_by: 'Vikramaditya Rao'
  }
];

export const initialLeaveTypes: LeaveType[] = [
  { id: 'lt-1', name: 'Casual Leave', annual_quota: 12, color: '#E9A923' },
  { id: 'lt-2', name: 'Sick Leave', annual_quota: 10, color: '#DC2626' },
  { id: 'lt-3', name: 'Earned Leave', annual_quota: 15, color: '#236B48' },
  { id: 'lt-4', name: 'Unpaid Leave', annual_quota: 30, color: '#6B7280' }
];

export const initialLeaveBalances: LeaveBalance[] = [
  {
    employee_id: 'FSTP-EMP-101',
    casual_leave_quota: 12,
    casual_leave_taken: 3,
    sick_leave_quota: 10,
    sick_leave_taken: 1,
    earned_leave_quota: 15,
    earned_leave_taken: 4,
    unpaid_leave_taken: 0
  },
  {
    employee_id: 'FSTP-EMP-102',
    casual_leave_quota: 12,
    casual_leave_taken: 2,
    sick_leave_quota: 10,
    sick_leave_taken: 0,
    earned_leave_quota: 15,
    earned_leave_taken: 2,
    unpaid_leave_taken: 0
  },
  {
    employee_id: 'FSTP-EMP-103',
    casual_leave_quota: 12,
    casual_leave_taken: 4,
    sick_leave_quota: 10,
    sick_leave_taken: 2,
    earned_leave_quota: 15,
    earned_leave_taken: 5,
    unpaid_leave_taken: 1
  }
];

export const initialLeaveRequests: LeaveRequest[] = [
  {
    id: 'lr-1',
    employee_id: 'FSTP-EMP-101',
    employee_name: 'Arun Kumar Verma',
    leave_type: 'Casual Leave',
    start_date: '2026-11-15',
    end_date: '2026-11-16',
    days_count: 2,
    reason: 'Family wedding ceremony in hometown Aligarh.',
    status: 'Pending',
    created_at: '2026-11-07T10:30:00.000Z'
  },
  {
    id: 'lr-2',
    employee_id: 'FSTP-EMP-102',
    employee_name: 'Neha Saxena',
    leave_type: 'Earned Leave',
    start_date: '2026-10-20',
    end_date: '2026-10-22',
    days_count: 3,
    reason: 'Personal travel & Diwali celebration.',
    status: 'Approved',
    created_at: '2026-10-10T11:00:00.000Z',
    reviewed_by: 'Meenakshi Sundaram',
    review_remarks: 'Approved. Work handed over to junior CAD engineer.'
  }
];

export const initialHolidays: CompanyHoliday[] = [
  { id: 'hol-1', name: 'Republic Day', date: '2026-01-26', day: 'Monday', type: 'National Holiday' },
  { id: 'hol-2', name: 'Holi Festival', date: '2026-03-04', day: 'Wednesday', type: 'Company Festival' },
  { id: 'hol-3', name: 'Independence Day', date: '2026-08-15', day: 'Saturday', type: 'National Holiday' },
  { id: 'hol-4', name: 'Gandhi Jayanti', date: '2026-10-02', day: 'Friday', type: 'National Holiday' },
  { id: 'hol-5', name: 'Diwali (Deepavali)', date: '2026-11-08', day: 'Sunday', type: 'Company Festival' },
  { id: 'hol-6', name: 'Christmas Day', date: '2026-12-25', day: 'Friday', type: 'National Holiday' }
];

export const initialShifts: Shift[] = [
  {
    id: 'shift-1',
    name: 'General Corporate Shift (HQ & Engineering)',
    start_time: '09:00',
    end_time: '18:00',
    break_minutes: 60,
    weekly_off_days: ['Sunday'],
    location_type: 'Corporate Office',
    applicable_departments: ['Solar Design & PVsyst Modeling', 'Corporate Accounts & Finance', 'Human Resources & Administration']
  },
  {
    id: 'shift-2',
    name: 'Solar Site Early Shift (Rooftop & Structural)',
    start_time: '07:30',
    end_time: '16:30',
    break_minutes: 60,
    weekly_off_days: ['Sunday'],
    location_type: 'Solar Project Site',
    applicable_departments: ['Solar EPC Projects & Execution', 'Quality Assurance & HSE Safety']
  },
  {
    id: 'shift-3',
    name: 'Substation Yard Commissioning Shift',
    start_time: '10:00',
    end_time: '19:00',
    break_minutes: 60,
    weekly_off_days: ['Sunday'],
    location_type: 'Substation HT Yard',
    applicable_departments: ['Electrical & Grid Engineering']
  }
];

export const initialOvertime: OvertimeRecord[] = [
  {
    id: 'ot-1',
    employee_id: 'FSTP-EMP-101',
    employee_name: 'Arun Kumar Verma',
    date: '2026-11-05',
    hours: 3.5,
    task_description: 'Extended DC string termination test before grid sync at Cavendish 6MW.',
    site_location: 'Cavendish Industries Laksar',
    status: 'Approved',
    approved_by: 'Rajesh Sharma'
  },
  {
    id: 'ot-2',
    employee_id: 'FSTP-EMP-103',
    employee_name: 'Gurpreet Singh Gill',
    date: '2026-11-04',
    hours: 4.0,
    task_description: 'Overnight crane rigging oversight for inverter platform positioning.',
    site_location: 'Honda Cars Tapukara',
    status: 'Approved',
    approved_by: 'Rajesh Sharma'
  }
];

export const initialProjects: CompanyProject[] = [
  {
    id: 'proj-1',
    title: 'Cavendish Industries (JK Tyre)',
    client: 'Cavendish Industries Ltd. / JK Tyre & Industries',
    capacity: '6 MW',
    location: 'Laksar, Haridwar, Uttarakhand',
    city: 'Laksar',
    state: 'Uttarakhand',
    country: 'India',
    latitude: 29.754,
    longitude: 78.0398,
    is_published: true,
    status: 'Commissioned',
    type: 'Industrial Rooftop',
    image_url: '/assets/images/hero_industrial_solar_rooftop_1794194810836.jpg',
    completion_year: '2024',
    description: 'Turnkey industrial rooftop solar power plant executed for major tire manufacturing facilities, featuring elevated walkways, lifeline systems, and central SCADA monitoring.',
    inverter_spec: 'Sungrow / Huawei 100kW Multi-MPPT String Inverters',
    module_spec: '540Wp Mono PERC Half-Cut Tier-1 Modules',
    annual_generation: '8,400,000 kWh',
    co2_reduction: '6,880 MT/year'
  },
  {
    id: 'proj-2',
    title: 'BHEL Haridwar Industrial Solar Facility',
    client: 'Bharat Heavy Electricals Limited (BHEL)',
    capacity: '6 MW',
    location: 'Haridwar, Uttarakhand',
    city: 'Haridwar',
    state: 'Uttarakhand',
    country: 'India',
    latitude: 29.9457,
    longitude: 78.1642,
    is_published: true,
    status: 'Commissioned',
    type: 'Ground-Mounted',
    image_url: '/assets/images/project_solar_ground_plant_1794194811465.jpg',
    completion_year: '2023',
    description: 'Utility-scale ground-mounted solar plant with integrated 33kV high-voltage evacuation substation, engineered to withstand seismic and heavy monsoon conditions.',
    inverter_spec: 'Central Grid-Tied Inverter Stations with HT Yard',
    module_spec: 'High-Efficiency Bifacial Dual Glass Modules',
    annual_generation: '8,750,000 kWh',
    co2_reduction: '7,150 MT/year'
  },
  {
    id: 'proj-3',
    title: 'Honda Cars India Ltd. Industrial Array',
    client: 'Honda Cars India Limited',
    capacity: '1808 kWp',
    location: 'Tapukara Industrial Area, Rajasthan',
    city: 'Tapukara',
    state: 'Rajasthan',
    country: 'India',
    latitude: 28.1173,
    longitude: 76.8495,
    is_published: true,
    status: 'Ongoing',
    type: 'Industrial Rooftop',
    image_url: '/assets/images/project_factory_rooftop_array_1794194811641.jpg',
    completion_year: '2026 (In Execution)',
    description: 'State-of-the-art rooftop solar installation over automotive assembly sheds, designed with zero roof-penetration clamping systems and real-time remote telemetry.',
    inverter_spec: 'ABB / Fimer High-Efficiency Industrial Solar Inverters',
    module_spec: '550Wp TOPCon High-Yield Modules',
    annual_generation: '2,620,000 kWh (Estimated)',
    co2_reduction: '2,148 MT/year'
  },
  {
    id: 'proj-4',
    title: 'Kai Company Solar Plant',
    client: 'Kai India Pvt. Ltd. (Kai Group Japan)',
    capacity: '740 kWp',
    location: 'RIICO Industrial Area, Neemrana, Rajasthan',
    city: 'Neemrana',
    state: 'Rajasthan',
    country: 'India',
    latitude: 27.9889,
    longitude: 76.3883,
    is_published: true,
    status: 'Commissioned',
    type: 'Industrial Rooftop',
    image_url: '/assets/images/solar_epc_engineering_inspection_1794194811709.jpg',
    completion_year: '2023',
    description: 'Precision Japanese-standard manufacturing rooftop solar system. Custom non-penetrative aluminum structural ballast fixtures compliant with stringent seismic standards.',
    inverter_spec: 'Delta Industrial Grid-Tied String Inverters',
    module_spec: '545Wp Tier-1 Monocrystalline Modules',
    annual_generation: '1,080,000 kWh',
    co2_reduction: '885 MT/year'
  },
  {
    id: 'proj-5',
    title: 'DLJM Houseware Solar Installation',
    client: 'DLJM Houseware Pvt. Ltd.',
    capacity: '578 kWp',
    location: 'Khushkhera Industrial Area, Rajasthan',
    city: 'Khushkhera',
    state: 'Rajasthan',
    country: 'India',
    latitude: 28.1332,
    longitude: 76.7985,
    is_published: true,
    status: 'Commissioned',
    type: 'Industrial Rooftop',
    image_url: '/assets/images/hero_industrial_solar_rooftop_1794194810836.jpg',
    completion_year: '2023',
    description: 'Rooftop solar installation for consumer houseware manufacturing unit, optimizing daytime peak tariff grid savings with captive energy export controllers.',
    inverter_spec: 'Sungrow 80kW String Inverters with Cloud Logger',
    module_spec: '535Wp Mono PERC Modules',
    annual_generation: '840,000 kWh',
    co2_reduction: '690 MT/year'
  },
  {
    id: 'proj-6',
    title: 'YKK India Fasteners Facility',
    client: 'YKK India Pvt. Ltd.',
    capacity: '500 kWp',
    location: 'Bawal Industrial Area, Rewari, Haryana',
    city: 'Bawal',
    state: 'Haryana',
    country: 'India',
    latitude: 28.0812,
    longitude: 76.588,
    is_published: true,
    status: 'Commissioned',
    type: 'Industrial Rooftop',
    image_url: '/assets/images/project_factory_rooftop_array_1794194811641.jpg',
    completion_year: '2022',
    description: 'High-precision solar installation for multinational zipper and fastener factory, engineered with lightning protection class II and automated module cleaning sprinklers.',
    inverter_spec: 'Schneider Electric / Conext Solar Inverters',
    module_spec: '530Wp Monocrystalline High Density Panels',
    annual_generation: '730,000 kWh',
    co2_reduction: '598 MT/year'
  },
  {
    id: 'proj-7',
    title: 'Techno Spring Manufacturing Plant',
    client: 'Techno Spring Manufacturing Ltd.',
    capacity: '444 kWp',
    location: 'Faridabad Industrial Hub, Haryana',
    city: 'Faridabad',
    state: 'Haryana',
    country: 'India',
    latitude: 28.4089,
    longitude: 77.3178,
    is_published: true,
    status: 'Commissioned',
    type: 'Industrial Rooftop',
    image_url: '/assets/images/project_solar_ground_plant_1794194811465.jpg',
    completion_year: '2022',
    description: 'Heavy engineering industrial shed solar array built with customized curved purlin clamps, harmonic filters, and power factor correction integration.',
    inverter_spec: 'Fronius Eco 50kW Three-Phase Inverters',
    module_spec: '525Wp Monocrystalline Modules',
    annual_generation: '650,000 kWh',
    co2_reduction: '532 MT/year'
  }
];

export const initialProjectAssignments: ProjectSiteAssignment[] = [
  {
    id: 'pa-1',
    project_id: 'proj-1',
    project_title: 'Cavendish Industries (JK Tyre) – 6 MW',
    employee_id: 'FSTP-EMP-101',
    employee_name: 'Arun Kumar Verma',
    role_on_site: 'Lead Wireman & String Inspection Officer',
    assigned_date: '2024-01-15',
    status: 'Active'
  },
  {
    id: 'pa-2',
    project_id: 'proj-3',
    project_title: 'Honda Cars India Ltd. – 1808 kWp',
    employee_id: 'FSTP-EMP-103',
    employee_name: 'Gurpreet Singh Gill',
    role_on_site: 'Site Safety Supervisor & Civil Coordinator',
    assigned_date: '2026-02-01',
    status: 'Active'
  }
];

export const initialPolicies: CompanyPolicy[] = [
  {
    id: 'pol-1',
    title: 'High-Altitude Industrial Rooftop Safety & Fall Arrest Policy',
    category: 'High-Altitude Rooftop Safety',
    version: '2.1',
    content: `All personnel working on standing seam or trapezoidal roofs must wear an EN 361 certified full-body harness connected to statutory horizontal lifelines via twin shock-absorbing lanyards. Dew moisture and wind velocity (>35 km/h) checks are mandatory prior to rooftop access.`,
    published_at: '2026-01-10',
    effective_date: '2026-01-15',
    is_active: true
  },
  {
    id: 'pol-2',
    title: 'High Voltage (HT 11kV/33kV) Electrical Isolation & Lock-Out Tag-Out (LOTO)',
    category: 'Electrical HT Safety',
    version: '1.4',
    content: `No maintenance or cable termination shall be undertaken without written PTW (Permit to Work) issued by the CEIG licensed engineer. Earth grounding rods must be bolted across all three phases before handling disconnectors.`,
    published_at: '2026-02-01',
    effective_date: '2026-02-01',
    is_active: true
  },
  {
    id: 'pol-3',
    title: 'Salary Advance, Emergency Recovery & Attendance Policy',
    category: 'Payroll & Advance Policy',
    version: '3.0',
    content: `Confirmed employees with over 6 months service may request salary advances up to 50% of monthly net salary. Repayment will be scheduled across a maximum of 4 consecutive salary cycles with zero interest.`,
    published_at: '2026-03-01',
    effective_date: '2026-03-01',
    is_active: true
  }
];

export const initialAnnouncements: Announcement[] = [
  {
    id: 'ann-1',
    title: 'Milestone Achievement: 6 MW Cavendish Industries Project Grid Synchronized',
    content: 'We are pleased to announce that our 6 MW industrial rooftop solar power plant at Cavendish Industries (JK Tyre) in Laksar has officially been synchronized with the grid. Commendation to the execution and engineering teams for completing the project with zero safety incidents.',
    priority: 'Celebration',
    target_audience: 'All',
    author_name: 'Vikramaditya Rao (GM Operations)',
    created_at: '2026-02-15T09:00:00.000Z'
  },
  {
    id: 'ann-2',
    title: 'Mandatory Safety Lifeline Protocol & Rooftop Weather Warnings',
    content: 'Due to fluctuating seasonal weather across Northern India, all site supervisors are strictly instructed to perform daily morning wind speed and dew moisture checks before permitting technicians on metal roofs. Harness inspection logs must be signed every morning.',
    priority: 'Urgent',
    target_audience: 'Employees',
    author_name: 'Col. Sanjeev Rawat (Safety Officer)',
    created_at: '2026-02-18T08:30:00.000Z'
  }
];

export const initialAuditLogs: AuditLog[] = [
  {
    id: 'log-1',
    actor_name: 'Alok Nath Mishra',
    actor_email: 'accounts@flashsolar.in',
    action: 'PAYROLL_PROCESSED',
    entity_type: 'PayrollPeriod',
    entity_id: 'pay-per-nov2026',
    details: 'Processed November 2026 monthly payroll for 3 employees. Net payable ₹138,540.',
    timestamp: '2026-11-06T14:30:00.000Z'
  },
  {
    id: 'log-2',
    actor_name: 'Meenakshi Sundaram',
    actor_email: 'hr@flashsolar.in',
    action: 'LEAVE_APPROVED',
    entity_type: 'LeaveRequest',
    entity_id: 'lr-2',
    details: 'Approved 3 days Earned Leave for Neha Saxena.',
    timestamp: '2026-10-12T10:00:00.000Z'
  },
  {
    id: 'log-3',
    actor_name: 'Vikramaditya Rao',
    actor_email: 'admin@flashsolar.in',
    action: 'ADVANCE_ISSUED',
    entity_type: 'SalaryAdvance',
    entity_id: 'adv-1',
    details: 'Sanctioned ₹10,000 emergency advance for Arun Kumar Verma with ₹2,500 monthly recovery.',
    timestamp: '2026-10-15T11:45:00.000Z'
  }
];

export const initialServices: CompanyService[] = [
  {
    id: 'srv-1',
    title: 'Industrial Rooftop Solar Installation',
    subtitle: 'High-yield commercial & factory rooftops',
    description: 'Turnkey rooftop PV installations on corrugated trapezoidal, standing seam, and RCC flat manufacturing roofs with zero leak warranties and structural load certification.',
    deliverables: [
      'Structural dead & wind load engineering analysis',
      'Non-penetrative aluminum purlin clamp systems',
      'Walkway ladders and continuous lifeline cables',
      'Tier-1 TopCon / Mono PERC PV module array'
    ],
    icon: 'Factory'
  },
  {
    id: 'srv-2',
    title: 'Ground-Mounted Solar Power Plants',
    subtitle: 'Captive & utility megawatt solar farms',
    description: 'Comprehensive ground-mount solar power plant engineering with rammed pile foundations, automated single-axis solar trackers, and perimeter security integration.',
    deliverables: [
      'Geotechnical soil resistivity & pull-out testing',
      'Galvanized steel MMS structure with 150 km/h wind rating',
      'High-efficiency central & string inverter architectures',
      'Dedicated weather monitoring and SCADA stations'
    ],
    icon: 'Sun'
  },
  {
    id: 'srv-3',
    title: 'Solar EPC Engineering & Design',
    subtitle: 'Precision simulation & 3D shadow modeling',
    description: 'Class-leading engineering design utilizing PVsyst simulation, Helioscope 3D modeling, and detailed Single Line Diagrams (SLD) aligned with CEA and state DISCOM regulations.',
    deliverables: [
      'PVsyst bankable energy yield production simulations',
      'Drone-assisted 3D terrain topography & obstacle mapping',
      'Cable loss optimization & DC/AC ratio design',
      'Statutory CEIG and DISCOM submission drawings'
    ],
    icon: 'DraftingCompass'
  },
  {
    id: 'srv-4',
    title: 'Solar Project Execution',
    subtitle: 'Zero-harm construction & project management',
    description: 'Milestone-governed on-site project management delivered by certified electrical engineers, strict QA/QC checklists, and zero-accident occupational safety standards.',
    deliverables: [
      'Dedicated resident Project Site Engineer',
      'Daily progress reporting and Gantt tracking',
      'Strict material receipt and torque verification audits',
      'Double-lanyard high altitude fall arrest safety'
    ],
    icon: 'HardHat'
  },
  {
    id: 'srv-5',
    title: 'Electrical Infrastructure',
    subtitle: 'HT substations, switchyards & grid evacuation',
    description: 'Design, supply, erection, and testing of 11kV / 33kV dedicated bay switchyards, outdoor oil-cooled transformers, vacuum circuit breakers (VCB), and metering panels.',
    deliverables: [
      '11kV / 33kV step-up transformer installations',
      'HT vacuum circuit breakers & relay protection panels',
      'Chemical earthing grid with < 1 ohm resistance',
      'ABT compliance bidirectional export metering'
    ],
    icon: 'Zap'
  },
  {
    id: 'srv-6',
    title: 'Solar Plant Installation & Commissioning',
    subtitle: 'Cold/hot testing, CEIG clearance & synchronization',
    description: 'Full statutory clearances, pre-commissioning cold/hot testing, transformer charging, grid synchronization, and joint meter reading (JMR) with state electricity distribution boards.',
    deliverables: [
      'String open-circuit voltage (Voc) & I-V curve tracing',
      'Transformer insulation resistance & winding testing',
      'State CEIG inspection representation and approval',
      'Commercial Operation Date (COD) formal handover'
    ],
    icon: 'CheckCircle2'
  }
];

export const initialTerms: TermsVersion = {
  id: 'terms-2026',
  version_number: 2,
  title: 'Statutory Employment Regulations & Site Safety Standards',
  content: `### 1. Scope & Employment Code
These regulations govern all full-time confirmed engineers, site supervisors, apprentices, and corporate personnel of Flash Solar Technology Projects Private Limited (OPC). All personnel are required to maintain strict adherence to industrial standards, statutory compliance, and confidentiality.

### 2. Working Hours & Shift Governance
- General corporate shift operates Monday through Saturday, 09:30 AM to 06:00 PM with statutory lunch intermission.
- Field solar site execution shifts operate 08:30 AM to 05:30 PM with daily mandatory morning tool-box safety briefing.
- Attendance must be marked daily through verified check-in or certified muster roll.

### 3. High-Altitude Rooftop & Electrical Safety Discipline
- Mandatory wearing of certified PPE at all times on site: IS-certified helmet, steel-toe electrical resistance shoes, and reflective high-visibility jacket.
- All high-altitude metal roof installations strictly require double-lanyard full-body safety harnesses connected to tested static lifelines.
- Zero tolerance policy: Any technician found unclipped on rooftop edges is subject to immediate suspension.
- HT electrical termination work requires active Permit to Work (PTW) and lock-out tag-out (LOTO) protocols.

### 4. Payroll, Deductions & Salary Advances
- Monthly salary calculation takes into account attendance payable days, authorized paid leaves, and approved overtime.
- Statutory deductions for Provident Fund (PF) and Employee State Insurance (ESI) are deposited to government authorities as per statutory schedules.
- Approved salary advances and employee loans are recovered in scheduled equal monthly installments directly during payroll processing without double deduction.

### 5. Grievances & HR Escalation
- Employees may register grievances, attendance correction requests, or loan assistance directly through the Employee Self-Service Portal.
- All requests are audited and adjudicated by designated Department Heads and the General Manager.`,
  published_by: 'Shamsher Ali',
  published_at: '2026-01-10T09:00:00.000Z',
  created_at: '2026-01-10T09:00:00.000Z'
};

export const initialJobApplications: JobApplication[] = [
  {
    id: 'app-1',
    application_number: 'APP-2026-101',
    full_name: 'Rahul Sharma',
    father_name: 'Satish Sharma',
    dob: '1995-08-14',
    gender: 'Male',
    phone: '+91 98112 34567',
    email: 'rahul.sharma.solar@example.com',
    current_address: 'House 45, Sector 21D, Faridabad, Haryana - 121001',
    permanent_address: 'House 45, Sector 21D, Faridabad, Haryana - 121001',
    profile_photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    qualification: 'B.Tech in Electrical & Electronics Engineering (YMCA Faridabad)',
    technical_skills: 'HT Substations, 33kV Transformers, Cable Sizing, AutoCAD SLD, CEIG Compliance',
    previous_experience: '3 years as Junior Electrical Engineer at Sterling & Wilson Renewable Energy.',
    previous_company: 'Sterling & Wilson Renewable Energy',
    years_of_experience: 3.5,
    resume_url: 'https://example.com/resumes/rahul_sharma_cv.pdf',
    resume_filename: 'Rahul_Sharma_Electrical_Engineer_CV.pdf',
    preferred_position: 'Electrical Engineer',
    expected_salary: 48000,
    terms_accepted: true,
    terms_version_id: 'terms-2026',
    terms_accepted_at: '2026-10-28T14:22:00.000Z',
    status: 'Interview Scheduled',
    interview_date: '2026-11-15',
    interview_time: '11:00 AM',
    interview_venue: 'Corporate Office, Tower B, 4th Floor, Sector 44, Gurugram',
    internal_remarks: 'Strong experience in 33kV HT termination and DISCOM CEIG approvals. Recommended by Chief Electrical Lead.',
    created_at: '2026-10-28T14:22:00.000Z',
    updated_at: '2026-11-02T10:15:00.000Z'
  },
  {
    id: 'app-2',
    application_number: 'APP-2026-102',
    full_name: 'Priya Singh',
    father_name: 'Devendra Singh',
    dob: '1997-03-22',
    gender: 'Female',
    phone: '+91 98765 43210',
    email: 'priya.singh.pvsyst@example.com',
    current_address: 'Flat 302, Green Valley Apartments, Gurugram, Haryana - 122002',
    permanent_address: 'Village & Post Jaisinghpur, District Sultanpur, UP',
    profile_photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    qualification: 'M.Tech in Renewable Energy Systems (IIT Roorkee)',
    technical_skills: 'PVsyst Simulation, Helioscope 3D Shadow Analysis, SketchUp, Topography Terrain Modeling, String Sizing',
    previous_experience: '2 years as PV Modeling Associate at CleanMax Solar.',
    previous_company: 'CleanMax Solar Private Limited',
    years_of_experience: 2.2,
    resume_url: 'https://example.com/resumes/priya_singh_design.pdf',
    resume_filename: 'Priya_Singh_Solar_Design_Resume.pdf',
    preferred_position: 'Solar Design Engineer',
    expected_salary: 55000,
    terms_accepted: true,
    terms_version_id: 'terms-2026',
    terms_accepted_at: '2026-11-01T09:30:00.000Z',
    status: 'Shortlisted',
    internal_remarks: 'Master degree in Renewable Energy. Very proficient in PVsyst and loss analysis.',
    created_at: '2026-11-01T09:30:00.000Z',
    updated_at: '2026-11-04T16:00:00.000Z'
  },
  {
    id: 'app-3',
    application_number: 'APP-2026-103',
    full_name: 'Amit Kumar Patel',
    father_name: 'Rameshwar Patel',
    dob: '1998-11-05',
    gender: 'Male',
    phone: '+91 97118 89900',
    email: 'amit.patel.technician@example.com',
    current_address: 'Labour Camp Colony, Near Industrial Model Township, Manesar, Haryana',
    permanent_address: 'Tehsil Mau, District Rewa, MP - 486123',
    qualification: 'ITI Wireman / Electrician Trade Certificate (NCVT Certified)',
    technical_skills: 'Module Mounting Structure Purlin Clamping, MC4 Crimping, DC DB Wiring, Lifeline Safety',
    previous_experience: '4 years as Solar Rooftop Installation Technician across Rajasthan and Haryana factories.',
    previous_company: 'Surya Kiran Power Tech',
    years_of_experience: 4.0,
    resume_url: 'https://example.com/resumes/amit_patel_iti.pdf',
    resume_filename: 'Amit_Patel_ITI_Technician.pdf',
    preferred_position: 'Solar Installation Technician',
    expected_salary: 26000,
    terms_accepted: true,
    terms_version_id: 'terms-2026',
    terms_accepted_at: '2026-11-05T11:10:00.000Z',
    status: 'Submitted',
    created_at: '2026-11-05T11:10:00.000Z',
    updated_at: '2026-11-05T11:10:00.000Z'
  },
  {
    id: 'app-4',
    application_number: 'APP-2026-104',
    full_name: 'Vikas Yadav',
    father_name: 'Ram Prakash Yadav',
    dob: '1992-06-18',
    gender: 'Male',
    phone: '+91 94140 12345',
    email: 'vikas.yadav.site@example.com',
    current_address: 'Plot 18, Neemrana Industrial Area, Rajasthan - 301705',
    permanent_address: 'Village Kankroli, Tehsil Behror, District Kotputli-Behror, Rajasthan',
    qualification: 'Diploma in Civil Engineering (Board of Technical Education Rajasthan)',
    technical_skills: 'Rooftop Structural Audit, Civil Anchor Bolt Pullout Tests, Daily Progress Reports, Site Safety Officer Certification',
    previous_experience: '6 years managing site execution for industrial sheds and solar rooftop plants.',
    previous_company: 'RenewSys Power EPC',
    years_of_experience: 6.5,
    resume_url: 'https://example.com/resumes/vikas_yadav_site.pdf',
    resume_filename: 'Vikas_Yadav_Site_Supervisor.pdf',
    preferred_position: 'Site Supervisor',
    expected_salary: 42000,
    terms_accepted: true,
    terms_version_id: 'terms-2026',
    terms_accepted_at: '2026-10-20T08:00:00.000Z',
    status: 'Approved',
    internal_remarks: 'Interview passed with outstanding technical score. Ready for final Enrolment and appointment letter issuance.',
    created_at: '2026-10-20T08:00:00.000Z',
    updated_at: '2026-11-06T15:30:00.000Z'
  }
];

export const initialApplicationHistory: ApplicationStatusHistory[] = [
  {
    id: 'ash-1',
    application_id: 'app-1',
    old_status: 'Submitted',
    new_status: 'Shortlisted',
    changed_by: 'Shamsher Ali (Managing Director)',
    remarks: 'Profile reviewed. Relevant HT substation background.',
    timestamp: '2026-10-30T10:00:00.000Z'
  },
  {
    id: 'ash-2',
    application_id: 'app-1',
    old_status: 'Shortlisted',
    new_status: 'Interview Scheduled',
    changed_by: 'Shamsher Ali (Managing Director)',
    remarks: 'Technical interview scheduled with Chief Electrical Engineer Vikas Deshmukh.',
    timestamp: '2026-11-02T10:15:00.000Z'
  },
  {
    id: 'ash-3',
    application_id: 'app-4',
    old_status: 'Interview Scheduled',
    new_status: 'Approved',
    changed_by: 'Vikramaditya Rao (GM Operations)',
    remarks: 'Candidate cleared site management and safety rounds. Approved for onboarding.',
    timestamp: '2026-11-06T15:30:00.000Z'
  }
];

export const initialWebsiteMedia: WebsiteMediaItem[] = [
  {
    id: 'med-1',
    name: 'Industrial Manufacturing Rooftop Solar Array',
    category: 'Hero',
    url: '/assets/images/hero_industrial_solar_rooftop_1794194810836.jpg',
    file_size: '1.01 MB',
    dimensions: '1920x1080',
    uploaded_at: '2026-01-15'
  },
  {
    id: 'med-2',
    name: 'Utility-Scale Ground-Mounted Solar Power Plant',
    category: 'Hero',
    url: '/assets/images/project_solar_ground_plant_1794194811465.jpg',
    file_size: '992 KB',
    dimensions: '1920x1080',
    uploaded_at: '2026-02-10'
  },
  {
    id: 'med-3',
    name: 'Commercial Logistics Facility Rooftop Solar',
    category: 'Hero',
    url: '/assets/images/hero_commercial_solar_logistics_1796735824472.jpg',
    file_size: '936 KB',
    dimensions: '1920x1080',
    uploaded_at: '2026-02-12'
  },
  {
    id: 'med-4',
    name: 'Solar EPC Engineering & Site Inspection',
    category: 'Team',
    url: '/assets/images/solar_epc_engineering_inspection_1794194811709.jpg',
    file_size: '915 KB',
    dimensions: '1920x1080',
    uploaded_at: '2026-03-01'
  },
  {
    id: 'med-5',
    name: 'High-Voltage Solar Substation & Grid Infrastructure',
    category: 'General',
    url: '/assets/images/hero_solar_substation_grid_1796735824919.jpg',
    file_size: '995 KB',
    dimensions: '1920x1080',
    uploaded_at: '2026-03-15'
  },
  {
    id: 'med-6',
    name: 'Automotive Factory Shed Rooftop Solar Installation',
    category: 'Projects',
    url: '/assets/images/project_factory_rooftop_array_1794194811641.jpg',
    file_size: '1.11 MB',
    dimensions: '1920x1080',
    uploaded_at: '2026-03-20'
  }
];

export const initialWebsiteContent: WebsiteContent = {
  hero: {
    kicker: 'Turnkey Commercial & Industrial Solar EPC Partner',
    kicker_locations: 'UP · Delhi · Uttarakhand · Haryana · Punjab · Rajasthan · MP',
    headline: 'Powering Industries with Smarter Solar Solutions',
    headline_highlight: 'Turnkey Solar EPC & Megawatt Solutions.',
    subtitle: 'Reliable Engineering. Sustainable Energy. Powerful Performance.',
    explore_btn_text: 'Explore Our Projects',
    join_btn_text: 'Get a Quote',
    hero_image: '/assets/images/hero_industrial_solar_rooftop_1794194810836.jpg',
    badge_subtitle: 'High-Capacity C&I Solar Solutions',
    badge_note: 'Non-penetrative clamp mounting with Tier-1 components',
    stat1_val: '16.5+ MWp',
    stat1_label: 'Delivered Capacity',
    stat2_val: '6 MW',
    stat2_label: 'Flagship Installation',
    stat3_val: '100%',
    stat3_label: 'Safety Compliance'
  },
  about: {
    badge: 'Institutional C&I EPC Capabilities',
    title: 'Flash Solar Technology Projects Private Limited (OPC)',
    subtitle: 'Engineering excellence in commercial & industrial megawatt solar power plants across India.',
    paragraphs: [
      'Flash Solar Technology Projects Private Limited (OPC) is a premier Commercial & Industrial Solar EPC Company with registered operations in Najibabad, Bijnor, Uttar Pradesh. We specialize in high-yield captive commercial rooftop and ground-mounted solar power plants for heavy manufacturing, industrial parks, warehouses, and commercial establishments across Uttar Pradesh, Delhi, Uttarakhand, Haryana, Punjab, Rajasthan, Madhya Pradesh, and pan-India.',
      'Our dedicated multidisciplinary engineering team handles the complete project lifecycle—from PVsyst bankable 3D shadow simulations and DISCOM net-metering approvals to high-voltage CEIG substation synchronization, turnkey consultancy, and preventive O&M asset management.'
    ],
    certifications: [
      'ISO 9001:2015 Quality Management Certified',
      'ISO 45001:2018 Occupational Health & Safety',
      'MNRE Approved Channel Partner Standards',
      'CEA & State DISCOM Synchronized Grid Interconnections'
    ],
    safety_title: 'Uncompromising Zero-Harm Site Discipline',
    safety_description: 'Over 1,250,000 safe man-hours executed with zero lost-time injury. Every technician is equipped with dual-lanyard fall arrest harnesses and certified lifeline anchorages.',
    image_url: '/assets/images/solar_epc_engineering_inspection_1794194811709.jpg'
  },
  homepage: {
    hero: {
      heading: 'Powering Industries with Smarter Solar Solutions',
      description: 'Reliable Engineering. Sustainable Energy. Powerful Performance.',
      primary_btn_text: 'Explore Our Services',
      primary_btn_target: 'services',
      secondary_btn_text: 'Get a Quote',
      secondary_btn_target: 'quote_modal',
      interval_seconds: 5,
      overlay_opacity: 58,
      slides: [
        {
          id: 'slide-1',
          image_url: '/assets/images/hero_industrial_solar_rooftop_1794194810836.jpg',
          alt: 'Industrial manufacturing plant rooftop solar photovoltaic installation',
          category: 'Industrial Rooftop Solar',
          caption: 'Megawatt-scale captive industrial rooftop solar installations',
          is_active: true,
          order_index: 1
        },
        {
          id: 'slide-2',
          image_url: '/assets/images/project_solar_ground_plant_1794194811465.jpg',
          alt: 'Utility-scale ground-mounted solar power plant with structural mounting',
          category: 'Ground-Mounted Solar Plant',
          caption: 'Engineered ground-mounted solar power plants for industrial captive use',
          is_active: true,
          order_index: 2
        },
        {
          id: 'slide-3',
          image_url: '/assets/images/hero_commercial_solar_logistics_1796735824472.jpg',
          alt: 'Commercial logistics warehouse roof equipped with high-efficiency solar arrays',
          category: 'Commercial Rooftop Array',
          caption: 'Non-penetrative rooftop solar systems for commercial & logistics hubs',
          is_active: true,
          order_index: 3
        },
        {
          id: 'slide-4',
          image_url: '/assets/images/solar_epc_engineering_inspection_1794194811709.jpg',
          alt: 'Flash Solar EPC engineers conducting technical inspection on industrial rooftop',
          category: 'Solar Engineering & Execution',
          caption: 'Disciplined on-site engineering, QA/QC audits, and safety execution',
          is_active: true,
          order_index: 4
        },
        {
          id: 'slide-5',
          image_url: '/assets/images/hero_solar_substation_grid_1796735824919.jpg',
          alt: 'High-voltage 11kV and 33kV solar electrical switchyard and grid evacuation substation',
          category: 'Electrical & Grid Infrastructure',
          caption: '11kV / 33kV HT switchyards, CEIG compliance, and grid synchronization',
          is_active: true,
          order_index: 5
        }
      ]
    },
    overview: {
      is_enabled: true,
      kicker: 'Company Overview',
      heading: 'Engineering-Led Solar EPC for Indian Industry',
      description: 'Flash Solar Technology Projects Private Limited (OPC) delivers turnkey commercial and industrial solar power plants—combining structural precision, high-voltage electrical infrastructure, and disciplined site execution across major manufacturing corridors.',
      image_url: '/assets/images/solar_epc_engineering_inspection_1794194811709.jpg',
      image_alt: 'Flash Solar EPC engineering and site inspection team reviewing rooftop array',
      button_text: 'Read More',
      button_target: 'about'
    },
    services: {
      is_enabled: true,
      heading: 'Our Services',
      subtitle: 'Integrated engineering, procurement, construction, and grid synchronization for industrial solar assets.',
      selected_service_ids: ['srv-1', 'srv-2', 'srv-3', 'srv-5'],
      description_overrides: {
        'srv-1': 'Non-penetrative metal sheet and RCC factory rooftop arrays engineered for structural safety and long-term generation.',
        'srv-2': 'Captive and utility-scale ground-mounted solar farms built on geotechnical foundations with SCADA monitoring.',
        'srv-3': 'PVsyst yield simulations, 3D shadow profiling, and CEA-compliant electrical engineering drawings.',
        'srv-5': '11kV and 33kV HT switchyards, step-up transformers, earthing grids, and bidirectional DISCOM metering.'
      },
      image_overrides: {
        'srv-1': '/assets/images/project_factory_rooftop_array_1794194811641.jpg',
        'srv-2': '/assets/images/project_solar_ground_plant_1794194811465.jpg',
        'srv-3': '/assets/images/solar_epc_engineering_inspection_1794194811709.jpg',
        'srv-5': '/assets/images/hero_solar_substation_grid_1796735824919.jpg'
      },
      view_all_text: 'View All Services',
      view_all_target: 'services'
    },
    projects: {
      is_enabled: false,
      heading: 'Featured Projects',
      subtitle: 'Selected commercial and industrial solar installations executed across manufacturing plants and industrial hubs.',
      selected_project_ids: ['proj-1', 'proj-2', 'proj-3'],
      max_count: 3,
      view_all_text: 'View All Projects',
      view_all_target: 'services'
    },
    why_choose: {
      is_enabled: true,
      heading: 'Why Choose Flash Solar',
      subtitle: 'Built on field-tested EPC engineering, transparent execution, and operational accountability.',
      items: [
        {
          id: 'why-1',
          title: 'Turnkey In-House EPC Execution',
          description: 'Single-point accountability from structural assessment and PVsyst modeling to erection, testing, and grid synchronization.',
          icon: 'Compass',
          order_index: 1
        },
        {
          id: 'why-2',
          title: 'Industrial-Grade Safety Discipline',
          description: 'Structured high-altitude rooftop lifeline protocols, LOTO electrical isolation, and daily site QA/QC checklists.',
          icon: 'ShieldCheck',
          order_index: 2
        },
        {
          id: 'why-3',
          title: 'High-Voltage Grid & CEIG Readiness',
          description: 'Experienced electrical engineering teams managing 11kV/33kV evacuation bays, transformer yards, and DISCOM synchronization.',
          icon: 'Zap',
          order_index: 3
        },
        {
          id: 'why-4',
          title: 'Schedule & Yield Reliability',
          description: 'Milestone-governed project delivery designed to minimize factory disruption and maintain consistent plant output.',
          icon: 'Clock',
          order_index: 4
        }
      ]
    },
    clients: {
      is_enabled: true,
      heading: 'Our Clients',
      subtitle: 'Trusted by industrial manufacturers and engineering enterprises across Northern India.',
      show_view_all: true,
      view_all_text: 'View All Clients',
      clients: [
        { id: 'cli-1', name: 'Cavendish Industries (JK Tyre)', sector: 'Tyre Manufacturing', location: 'Laksar, Haridwar', is_active: true, order_index: 1 },
        { id: 'cli-2', name: 'Bharat Heavy Electricals Ltd. (BHEL)', sector: 'Heavy Electricals & Power', location: 'Haridwar, Uttarakhand', is_active: true, order_index: 2 },
        { id: 'cli-3', name: 'Honda Cars India Ltd.', sector: 'Automotive Manufacturing', location: 'Tapukara, Rajasthan', is_active: true, order_index: 3 },
        { id: 'cli-4', name: 'Kai India Pvt. Ltd.', sector: 'Precision Manufacturing', location: 'Neemrana, Rajasthan', is_active: true, order_index: 4 },
        { id: 'cli-5', name: 'YKK India Pvt. Ltd.', sector: 'Fastening Products', location: 'Bawal, Haryana', is_active: true, order_index: 5 },
        { id: 'cli-6', name: 'DLJM Houseware Pvt. Ltd.', sector: 'Consumer Manufacturing', location: 'Khushkhera, Rajasthan', is_active: true, order_index: 6 },
        { id: 'cli-7', name: 'Techno Spring Manufacturing', sector: 'Heavy Engineering', location: 'Faridabad, Haryana', is_active: true, order_index: 7 }
      ]
    },
    final_cta: {
      is_enabled: false,
      heading: "Let's Build Your Solar Future",
      description: 'Looking for reliable commercial or industrial solar solutions? Connect with our team.',
      button_text: 'Get in Touch',
      button_target: 'contact',
      secondary_button_text: 'Request a Quote',
      secondary_button_target: 'quote_modal'
    },
    section_order: [
      { id: 'hsec-1', key: 'hero', label: 'Hero Slider', is_enabled: true, order_index: 1 },
      { id: 'hsec-2', key: 'overview', label: 'Company Overview', is_enabled: true, order_index: 2 },
      { id: 'hsec-3', key: 'services', label: 'Our Services', is_enabled: true, order_index: 3 },
      { id: 'hsec-4', key: 'projects', label: 'Featured Projects', is_enabled: false, order_index: 4 },
      { id: 'hsec-5', key: 'why_choose', label: 'Why Choose Flash Solar', is_enabled: true, order_index: 5 },
      { id: 'hsec-6', key: 'clients', label: 'Our Clients', is_enabled: true, order_index: 6 },
      { id: 'hsec-7', key: 'final_cta', label: 'Final Enquiry CTA', is_enabled: false, order_index: 7 }
    ]
  },
  sections: [
    { id: 'sec-1', key: 'hero', name: 'Hero Banner Section', is_enabled: true, order_index: 1 },
    { id: 'sec-2', key: 'about', name: 'About Corporate Section', is_enabled: true, order_index: 2 },
    { id: 'sec-3', key: 'services', name: '6 Core Industrial Services', is_enabled: true, order_index: 3 },
    { id: 'sec-4', key: 'projects', name: '7 Flagship Projects Section', is_enabled: false, order_index: 4 },
    { id: 'sec-5', key: 'why_choose_us', name: 'Why Choose Us / EPC Pillars', is_enabled: true, order_index: 5 },
    { id: 'sec-6', key: 'process', name: 'Turnkey 6-Step Process', is_enabled: true, order_index: 6 },
    { id: 'sec-7', key: 'careers', name: 'Talent & Technical Divisions', is_enabled: true, order_index: 7 },
    { id: 'sec-8', key: 'contact', name: 'Technical Proposal & Contact Form', is_enabled: true, order_index: 8 }
  ],
  navbar: {
    brand_name: 'FLASH SOLAR',
    brand_tagline: 'Technology Projects (OPC)',
    show_employee_login: true,
    show_manager_login: true,
    show_employee_registration: true
  },
  footer: {
    tagline: 'Delivering reliable industrial solar EPC solutions through precision engineering, quality turnkey execution, and institutional safety standards across industrial hubs in India.',
    copyright_text: 'Flash Solar Technology Projects Private Limited (OPC). All rights reserved.',
    show_terms_link: true,
    social_links: [
      { platform: 'LinkedIn', url: 'https://linkedin.com/company/flashsolar', is_active: true },
      { platform: 'Twitter', url: 'https://twitter.com/flashsolar_in', is_active: true },
      { platform: 'YouTube', url: 'https://youtube.com/@flashsolar_projects', is_active: true }
    ]
  },
  theme: {
    primary_color: '#E9A923',
    secondary_color: '#F6C65B',
    accent_green: '#236B48',
    background_color: '#FFFFFF',
    cream_color: '#FFF9EB',
    text_color: '#20252B',
    font_heading: 'Outfit',
    font_body: 'Inter'
  },
  seo: {
    meta_title: 'Flash Solar Technology Projects | Industrial Solar EPC Solutions',
    meta_description: 'Flash Solar Technology Projects Private Limited (OPC) - Delivering reliable industrial solar EPC solutions through engineering, innovation, and execution.',
    keywords: 'Industrial Solar EPC, Rooftop Solar 6MW, Turnkey Solar Installation, Faridabad Solar Company, Haryana Solar EPC, Ground Mounted Solar Plants',
    og_title: 'Flash Solar Technology Projects | Industrial Solar EPC Solutions',
    og_description: 'Turnkey industrial solar EPC engineering, procurement, and execution partner.',
    og_image: '/assets/images/hero_industrial_solar_rooftop_1794194810836.jpg',
    canonical_url: 'https://flashsolar.in'
  },
  last_published_at: '2026-11-08T18:00:00.000Z',
  is_draft_modified: false
};

export const initialTermsAcceptances: TermsAcceptanceRecord[] = [
  {
    id: 'ta-1',
    user_email: 'rahul.sharma.solar@example.com',
    user_name: 'Rahul Sharma',
    terms_version_id: 'terms-2026',
    version_number: 2,
    accepted_at: '2026-10-28T14:22:00.000Z',
    role: 'applicant'
  },
  {
    id: 'ta-2',
    user_email: 'priya.singh.pvsyst@example.com',
    user_name: 'Priya Singh',
    terms_version_id: 'terms-2026',
    version_number: 2,
    accepted_at: '2026-11-01T09:30:00.000Z',
    role: 'applicant'
  },
  {
    id: 'ta-3',
    user_email: 'arun.verma@example.com',
    user_name: 'Arun Kumar Verma',
    terms_version_id: 'terms-2026',
    version_number: 2,
    accepted_at: '2026-03-10T09:00:00.000Z',
    role: 'employee'
  }
];
