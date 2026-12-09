import React, { useState, useEffect } from 'react';
import { X, Save, User, Building2, MapPin, CreditCard, AlertCircle } from 'lucide-react';
import { EmployeeDetails, Department, Designation, EmploymentStatus } from '../../types';

interface EditEmployeeModalProps {
  employee: EmployeeDetails;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedData: Partial<EmployeeDetails>) => void;
  departments: Department[];
  designations: Designation[];
}

const resolveDepartmentName = (rawDept: string | undefined, departments: Department[]): string => {
  if (!rawDept) return departments[0]?.name || 'EPC Solar Projects Engineering';
  const byIdOrName = departments.find(d => d.id === rawDept || d.name === rawDept);
  return byIdOrName ? byIdOrName.name : rawDept;
};

const buildFormState = (employee: EmployeeDetails, departments: Department[]): Partial<EmployeeDetails> => ({
  full_name: employee.full_name || '',
  email: employee.email || '',
  phone: employee.phone || '',
  father_name: employee.father_name || '',
  dob: employee.dob || '',
  gender: employee.gender || 'Male',
  marital_status: employee.marital_status || 'Single',
  blood_group: employee.blood_group || '',

  emergency_contact_name: employee.emergency_contact_name || '',
  emergency_contact_phone: employee.emergency_contact_phone || '',
  current_address: employee.current_address || '',
  permanent_address: employee.permanent_address || '',

  department_id: resolveDepartmentName(employee.department_id, departments),
  designation_id: employee.designation_id || 'Senior Solar Engineer',
  reporting_manager: employee.reporting_manager || '',
  employment_status: employee.employment_status || 'Active',
  work_location: employee.work_location || 'HQ - Sector 58 Faridabad',
  joining_date: employee.joining_date || '',
  probation_period_months: employee.probation_period_months || 6,
  current_gross_salary: employee.current_gross_salary || 45000,
  password: '',

  bank_name: employee.bank_name || '',
  bank_account_number: employee.bank_account_number || '',
  ifsc_code: employee.ifsc_code || '',
  pan_number: employee.pan_number || '',
  pf_uan_number: employee.pf_uan_number || '',
  esi_number: employee.esi_number || ''
});

export const EditEmployeeModal: React.FC<EditEmployeeModalProps> = ({
  employee,
  isOpen,
  onClose,
  onSave,
  departments,
  designations: _designations
}) => {
  const [activeTab, setActiveTab] = useState<'personal' | 'employment' | 'contact' | 'bank'>('personal');
  const [formData, setFormData] = useState<Partial<EmployeeDetails>>(() => buildFormState(employee, departments));
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setFormData(buildFormState(employee, departments));
    setValidationError(null);
  }, [employee.id, employee.updated_at, departments]);

  if (!isOpen) return null;

  const handleChange = (field: keyof EmployeeDetails, value: any) => {
    setValidationError(null);
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = (formData.full_name || '').trim();
    const trimmedEmail = (formData.email || '').trim().toLowerCase();

    if (!trimmedName) {
      setValidationError('Full Employee Name is required.');
      setActiveTab('personal');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setValidationError('A valid Email Address is required.');
      setActiveTab('contact');
      return;
    }

    const sanitizedPayload: Partial<EmployeeDetails> = {
      ...formData,
      full_name: trimmedName,
      email: trimmedEmail,
      phone: (formData.phone || '').trim(),
      father_name: (formData.father_name || '').trim(),
      blood_group: (formData.blood_group || '').trim(),
      emergency_contact_name: (formData.emergency_contact_name || '').trim(),
      emergency_contact_phone: (formData.emergency_contact_phone || '').trim(),
      current_address: (formData.current_address || '').trim(),
      permanent_address: (formData.permanent_address || '').trim(),
      department_id: resolveDepartmentName(formData.department_id, departments),
      designation_id: (formData.designation_id || '').trim() || employee.designation_id,
      reporting_manager: (formData.reporting_manager || '').trim(),
      work_location: (formData.work_location || '').trim() || employee.work_location,
      bank_name: (formData.bank_name || '').trim(),
      bank_account_number: (formData.bank_account_number || '').trim(),
      ifsc_code: (formData.ifsc_code || '').trim().toUpperCase(),
      pan_number: (formData.pan_number || '').trim().toUpperCase(),
      pf_uan_number: (formData.pf_uan_number || '').trim(),
      esi_number: (formData.esi_number || '').trim()
    };

    const newPassword = (formData.password || '').trim();
    if (newPassword.length >= 3) {
      sanitizedPayload.password = newPassword;
    } else {
      delete sanitizedPayload.password;
    }

    onSave(sanitizedPayload);
  };

  const hasCustomDept = Boolean(
    formData.department_id && !departments.some(d => d.name === formData.department_id)
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 border border-neutral-200 dark:border-slate-800 shadow-2xl max-h-[90vh] flex flex-col justify-between" onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-neutral-100 dark:border-slate-800 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#20252B] dark:text-[#F6C65B] bg-[#FFF9EB] dark:bg-[#E9A923]/15 px-2.5 py-0.5 rounded border border-[#E9A923]/40">
                {employee.employee_id}
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
                Edit & Update Mode
              </span>
            </div>
            <h3 className="font-outfit font-bold text-xl text-[#20252B] dark:text-slate-50 mt-1">
              Edit Profile: {employee.full_name}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 dark:text-slate-400 hover:text-neutral-700 dark:hover:text-slate-200 hover:bg-neutral-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-neutral-200 dark:border-slate-800 gap-2 shrink-0 overflow-x-auto text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('personal')}
            className={`flex items-center gap-1.5 pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'personal'
                ? 'border-[#E9A923] text-[#20252B] dark:text-slate-50 font-bold'
                : 'border-transparent text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-slate-200'
            }`}
          >
            <User className="w-4 h-4 text-[#E9A923]" />
            <span>1. Personal Info</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('employment')}
            className={`flex items-center gap-1.5 pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'employment'
                ? 'border-[#E9A923] text-[#20252B] dark:text-slate-50 font-bold'
                : 'border-transparent text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-slate-200'
            }`}
          >
            <Building2 className="w-4 h-4 text-[#E9A923]" />
            <span>2. Role & Salary</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('contact')}
            className={`flex items-center gap-1.5 pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'contact'
                ? 'border-[#E9A923] text-[#20252B] dark:text-slate-50 font-bold'
                : 'border-transparent text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-slate-200'
            }`}
          >
            <MapPin className="w-4 h-4 text-[#E9A923]" />
            <span>3. Contact & Address</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bank')}
            className={`flex items-center gap-1.5 pb-2.5 px-3 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'bank'
                ? 'border-[#E9A923] text-[#20252B] dark:text-slate-50 font-bold'
                : 'border-transparent text-neutral-500 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-slate-200'
            }`}
          >
            <CreditCard className="w-4 h-4 text-[#E9A923]" />
            <span>4. Bank & Statutory</span>
          </button>
        </div>

        {validationError && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300 flex items-center gap-2 shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Form Content */}
        <form id="edit-employee-form" onSubmit={handleSubmit} noValidate className="overflow-y-auto space-y-4 text-xs pr-1 flex-1">
          
          {/* TAB 1: PERSONAL INFO */}
          {activeTab === 'personal' && (
            <div className="space-y-4">
              <div>
                <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Full Employee Name *</label>
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) => handleChange('full_name', e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                  placeholder="e.g. Alok Verma"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Father's Name</label>
                  <input
                    type="text"
                    value={formData.father_name}
                    onChange={(e) => handleChange('father_name', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                    placeholder="Father Name"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={formData.dob}
                    onChange={(e) => handleChange('dob', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Gender</label>
                  <select
                    value={formData.gender}
                    onChange={(e) => handleChange('gender', e.target.value as any)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Marital Status</label>
                  <select
                    value={formData.marital_status}
                    onChange={(e) => handleChange('marital_status', e.target.value as any)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100"
                  >
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Divorced">Divorced</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Blood Group</label>
                  <input
                    type="text"
                    value={formData.blood_group}
                    onChange={(e) => handleChange('blood_group', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                    placeholder="e.g. O+, B+"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: EMPLOYMENT & ROLE */}
          {activeTab === 'employment' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Department *</label>
                  <select
                    value={formData.department_id}
                    onChange={(e) => handleChange('department_id', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100"
                  >
                    {hasCustomDept && (
                      <option value={formData.department_id}>{formData.department_id}</option>
                    )}
                    {departments.map(d => (
                      <option key={d.id} value={d.name}>{d.name} ({d.code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Designation Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.designation_id}
                    onChange={(e) => handleChange('designation_id', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                    placeholder="e.g. Senior Solar Site Engineer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Employment Status *</label>
                  <select
                    value={formData.employment_status}
                    onChange={(e) => handleChange('employment_status', e.target.value as EmploymentStatus)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100"
                  >
                    <option value="Active">Active</option>
                    <option value="On Probation">On Probation</option>
                    <option value="Notice Period">Notice Period</option>
                    <option value="Archived">Archived</option>
                    <option value="Exited">Exited</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Primary Work Location *</label>
                  <input
                    type="text"
                    required
                    value={formData.work_location}
                    onChange={(e) => handleChange('work_location', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                    placeholder="e.g. HQ - Faridabad / Cavendish 6MW Site"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Joining Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.joining_date}
                    onChange={(e) => handleChange('joining_date', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Reporting Manager</label>
                  <input
                    type="text"
                    value={formData.reporting_manager}
                    onChange={(e) => handleChange('reporting_manager', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                    placeholder="Manager Name"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Current Gross Salary (₹)</label>
                  <input
                    type="number"
                    value={formData.current_gross_salary}
                    onChange={(e) => handleChange('current_gross_salary', parseFloat(e.target.value) || 0)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none font-semibold text-emerald-800 dark:text-emerald-400"
                    placeholder="45000"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">
                  Update Employee Portal Password <span className="font-normal text-neutral-400">(optional — leave blank to keep current password)</span>
                </label>
                <input
                  type="text"
                  value={formData.password || ''}
                  onChange={(e) => handleChange('password', e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                  placeholder="Leave blank to keep existing password"
                />
              </div>
            </div>
          )}

          {/* TAB 3: CONTACT & ADDRESS */}
          {activeTab === 'contact' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => handleChange('email', e.target.value.toLowerCase())}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                    placeholder="employee@flashsolar.in"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                    placeholder="+91 98765 43210"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Emergency Contact Person</label>
                  <input
                    type="text"
                    value={formData.emergency_contact_name}
                    onChange={(e) => handleChange('emergency_contact_name', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                    placeholder="e.g. Ramesh Verma (Father)"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Emergency Phone Number</label>
                  <input
                    type="text"
                    value={formData.emergency_contact_phone}
                    onChange={(e) => handleChange('emergency_contact_phone', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                    placeholder="+91 98111 22233"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Current Address</label>
                <textarea
                  rows={2}
                  value={formData.current_address}
                  onChange={(e) => handleChange('current_address', e.target.value)}
                  className="w-full px-3.5 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                  placeholder="Local residential address..."
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Permanent Hometown Address</label>
                <textarea
                  rows={2}
                  value={formData.permanent_address}
                  onChange={(e) => handleChange('permanent_address', e.target.value)}
                  className="w-full px-3.5 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                  placeholder="Permanent village / town address..."
                />
              </div>
            </div>
          )}

          {/* TAB 4: BANK & STATUTORY */}
          {activeTab === 'bank' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Bank Name</label>
                  <input
                    type="text"
                    value={formData.bank_name}
                    onChange={(e) => handleChange('bank_name', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none"
                    placeholder="e.g. State Bank of India"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">Account Number</label>
                  <input
                    type="text"
                    value={formData.bank_account_number}
                    onChange={(e) => handleChange('bank_account_number', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none font-mono"
                    placeholder="30981234567"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">IFSC Code</label>
                  <input
                    type="text"
                    value={formData.ifsc_code}
                    onChange={(e) => handleChange('ifsc_code', e.target.value.toUpperCase())}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none font-mono"
                    placeholder="SBIN0001234"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">PAN Number</label>
                  <input
                    type="text"
                    value={formData.pan_number}
                    onChange={(e) => handleChange('pan_number', e.target.value.toUpperCase())}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none font-mono"
                    placeholder="ABCDE1234F"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">PF UAN Number</label>
                  <input
                    type="text"
                    value={formData.pf_uan_number}
                    onChange={(e) => handleChange('pf_uan_number', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none font-mono"
                    placeholder="100918273645"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-800 dark:text-slate-200 mb-1">ESI Insurance No.</label>
                  <input
                    type="text"
                    value={formData.esi_number}
                    onChange={(e) => handleChange('esi_number', e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:ring-2 focus:ring-[#E9A923] outline-none font-mono"
                    placeholder="1234567890"
                  />
                </div>
              </div>
            </div>
          )}

        </form>

        {/* Footer */}
        <div className="pt-4 border-t border-neutral-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="submit"
            form="edit-employee-form"
            className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4 text-[#20252B]" />
            <span>Save & Update Profile</span>
          </button>
        </div>

      </div>
    </div>
  );
};
