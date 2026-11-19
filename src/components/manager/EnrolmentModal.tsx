import React, { useState } from 'react';
import { X, CheckCircle2, UserCheck, Shield, AlertTriangle, ArrowRight } from 'lucide-react';
import { db } from '../../services/db';
import { JobApplication, Department, Designation, SalaryStructure, EmploymentStatus } from '../../types';

interface EnrolmentModalProps {
  application: JobApplication;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (empId: string) => void;
  departments: Department[];
  designations: Designation[];
  salaryStructures: SalaryStructure[];
  managerName: string;
}

export const EnrolmentModal: React.FC<EnrolmentModalProps> = ({
  application,
  isOpen,
  onClose,
  onSuccess,
  departments,
  designations,
  salaryStructures,
  managerName
}) => {
  // Pre-calculate next employee ID
  const employees = db.getEmployees();
  let maxIdNum = 100;
  employees.forEach(e => {
    const match = e.employee_id.match(/FSTP-EMP-(\d+)/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxIdNum) maxIdNum = num;
    }
  });
  const generatedId = `FSTP-EMP-${maxIdNum + 1}`;

  // Form State
  const [employeeId, setEmployeeId] = useState(generatedId);
  const [departmentId, setDepartmentId] = useState(departments[0]?.id || 'dept-1');
  const [designationId, setDesignationId] = useState(designations[0]?.id || 'desig-1');
  const [reportingManager, setReportingManager] = useState(managerName || 'Vikramaditya Rao');
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().split('T')[0]);
  const [salaryStructureId, setSalaryStructureId] = useState(salaryStructures[0]?.id || 'sal-1');
  const [employmentStatus, setEmploymentStatus] = useState<EmploymentStatus>('Active');
  const [workLocation, setWorkLocation] = useState('HQ - Sector 58 Faridabad');
  const [initialGrossSalary, setInitialGrossSalary] = useState(application.expected_salary || 40000);
  const [initialPassword, setInitialPassword] = useState('FlashSolar@123');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleEnrol = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Duplicate check
    if (application.status === 'Joined' || application.enrolled_employee_id) {
      setError(`Application has already been enrolled as Employee ID ${application.enrolled_employee_id}.`);
      return;
    }

    const existingWithEmail = db.getEmployees().find(emp => emp.email.toLowerCase() === application.email.toLowerCase());
    if (existingWithEmail) {
      setError(`An employee profile with email ${application.email} already exists (${existingWithEmail.employee_id}).`);
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      const res = db.enrollApplication({
        applicationId: application.id,
        departmentId,
        designationId,
        reportingManager,
        joiningDate,
        salaryStructureId,
        employmentStatus,
        workLocation,
        initialGrossSalary: Number(initialGrossSalary),
        password: initialPassword,
        enrolledBy: managerName
      });

      setIsSubmitting(false);
      if (res.success && res.employee) {
        onSuccess(res.employee.employee_id);
        onClose();
      } else {
        setError(res.error || 'Failed to complete candidate enrolment.');
      }
    }, 350);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="relative bg-white dark:bg-[#131B2B] rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-neutral-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-[#20252B] dark:bg-[#0B0F17] text-white flex items-center justify-between shrink-0 border-b border-transparent dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#E9A923] text-[#20252B] flex items-center justify-center font-bold">
              <UserCheck className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#F6C65B]">
                Official Enrolment Confirmation
              </div>
              <h3 className="font-outfit font-bold text-lg text-white">
                Enrol Candidate into All Employees
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Candidate Summary Strip */}
        <div className="px-6 py-3 bg-[#FFF9EB] dark:bg-[#E9A923]/10 border-b border-[#E9A923]/30 flex flex-wrap items-center justify-between text-xs text-neutral-800 dark:text-slate-200 gap-2">
          <div>
            Candidate: <strong className="text-neutral-900 dark:text-slate-50">{application.full_name}</strong> · App #: <span className="font-mono font-bold text-[#20252B] dark:text-[#F6C65B]">{application.application_number}</span>
          </div>
          <div className="text-neutral-600 dark:text-slate-300">
            Preferred: <strong className="text-neutral-900 dark:text-slate-100">{application.preferred_position}</strong>
          </div>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleEnrol} className="p-6 sm:p-8 overflow-y-auto space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs rounded-lg flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">
                Auto-Generated Unique Employee ID *
              </label>
              <input
                type="text"
                readOnly
                value={employeeId}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-neutral-100 dark:bg-[#0F1623] font-mono font-bold text-neutral-800 dark:text-slate-200 focus:outline-none"
              />
              <span className="text-[10px] text-neutral-500 dark:text-slate-400 mt-0.5 block">Format: FSTP-EMP-XXX (Official Company ID)</span>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">
                Initial Employment Status *
              </label>
              <select
                value={employmentStatus}
                onChange={(e) => setEmploymentStatus(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-[#E9A923]"
              >
                <option value="Active">Active (Confirmed Staff)</option>
                <option value="On Probation">On Probation (6 Months)</option>
                <option value="Notice Period">Notice Period</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">
                Assign Department *
              </label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-[#E9A923]"
              >
                {departments.filter(d => !d.is_archived).map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">
                Assign Official Designation *
              </label>
              <select
                value={designationId}
                onChange={(e) => setDesignationId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-[#E9A923]"
              >
                {designations.filter(d => !d.is_archived).map(d => (
                  <option key={d.id} value={d.id}>{d.title} ({d.department_name})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">
                Reporting Manager *
              </label>
              <input
                type="text"
                required
                value={reportingManager}
                onChange={(e) => setReportingManager(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">
                Official Joining Date *
              </label>
              <input
                type="date"
                required
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">
                Initial Salary Structure *
              </label>
              <select
                value={salaryStructureId}
                onChange={(e) => setSalaryStructureId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-[#E9A923]"
              >
                {salaryStructures.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} (Basic {s.basic_salary_percentage ?? `₹${s.basic_salary?.toLocaleString()}`}{s.hra_percentage ? `, HRA ${s.hra_percentage}%` : ''})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">
                Approved Gross Monthly Salary (₹) *
              </label>
              <input
                type="number"
                step="1000"
                min="15000"
                required
                value={initialGrossSalary}
                onChange={(e) => setInitialGrossSalary(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-[#E9A923] font-semibold"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-medium text-neutral-700 dark:text-slate-300 mb-1">
                Initial Employee Portal Password *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={initialPassword}
                  onChange={(e) => setInitialPassword(e.target.value)}
                  placeholder="e.g. FlashSolar@123"
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] focus:outline-none focus:border-[#E9A923] font-mono font-bold text-[#20252B] dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500"
                />
              </div>
            </div>
          </div>

          <div className="p-3.5 bg-[#FFF9EB] dark:bg-[#E9A923]/10 rounded-xl border border-[#E9A923]/40 text-xs space-y-1.5 text-neutral-700 dark:text-slate-300">
            <div className="font-semibold text-neutral-900 dark:text-slate-100 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-[#236B48] dark:text-emerald-400" />
              <span>Employee Access Credentials Summary:</span>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
              <div>Employee ID: <strong className="text-neutral-900 dark:text-slate-100">{employeeId}</strong></div>
              <div>Login Email: <strong className="text-neutral-900 dark:text-slate-100">{application.email}</strong></div>
              <div>Initial Password: <strong className="text-[#236B48] dark:text-emerald-400">{initialPassword}</strong></div>
              <div>Status: <strong className="text-emerald-700 dark:text-emerald-400">Enrolled Staff</strong></div>
            </div>
          </div>

          <div className="pt-4 border-t border-neutral-100 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-slate-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <span>Enrolling Staff Member...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#20252B]" />
                  <span>Confirm Enrolment & Activate ID</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
