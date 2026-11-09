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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div 
        className="relative bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-neutral-200 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-[#20252B] text-white flex items-center justify-between shrink-0">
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
            className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Candidate Summary Strip */}
        <div className="px-6 py-3 bg-[#FFF9EB] border-b border-[#E9A923]/30 flex flex-wrap items-center justify-between text-xs text-neutral-800 gap-2">
          <div>
            Candidate: <strong className="text-neutral-900">{application.full_name}</strong> · App #: <span className="font-mono font-bold">{application.application_number}</span>
          </div>
          <div className="text-neutral-600">
            Preferred: <strong className="text-neutral-900">{application.preferred_position}</strong>
          </div>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleEnrol} className="p-6 sm:p-8 overflow-y-auto space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Auto-Generated Unique Employee ID *
              </label>
              <input
                type="text"
                readOnly
                value={employeeId}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 bg-neutral-100 font-mono font-bold text-neutral-800 focus:outline-none"
              />
              <span className="text-[10px] text-neutral-500 mt-0.5 block">Format: FSTP-EMP-XXX (Official Company ID)</span>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Initial Employment Status *
              </label>
              <select
                value={employmentStatus}
                onChange={(e) => setEmploymentStatus(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923]"
              >
                <option value="Active">Active (Confirmed Staff)</option>
                <option value="On Probation">On Probation (6 Months)</option>
                <option value="Notice Period">Notice Period</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Assign Department *
              </label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923]"
              >
                {departments.filter(d => !d.is_archived).map(d => (
                  <option key={d.id} value={d.id}>{d.name} ({d.code})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Assign Official Designation *
              </label>
              <select
                value={designationId}
                onChange={(e) => setDesignationId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923]"
              >
                {designations.filter(d => !d.is_archived).map(d => (
                  <option key={d.id} value={d.id}>{d.title} ({d.department_name})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Reporting Manager *
              </label>
              <input
                type="text"
                required
                value={reportingManager}
                onChange={(e) => setReportingManager(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Official Joining Date *
              </label>
              <input
                type="date"
                required
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923]"
              />
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Initial Salary Structure *
              </label>
              <select
                value={salaryStructureId}
                onChange={(e) => setSalaryStructureId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923]"
              >
                {salaryStructures.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} (Basic {s.basic_salary_percentage ?? `₹${s.basic_salary?.toLocaleString()}`}{s.hra_percentage ? `, HRA ${s.hra_percentage}%` : ''})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Approved Gross Monthly Salary (₹) *
              </label>
              <input
                type="number"
                step="1000"
                min="15000"
                required
                value={initialGrossSalary}
                onChange={(e) => setInitialGrossSalary(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923] font-semibold"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-medium text-neutral-700 mb-1">
                Assigned Work Location / Primary Site *
              </label>
              <select
                value={workLocation}
                onChange={(e) => setWorkLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923]"
              >
                <option value="Corporate HQ - Sector 58 Faridabad">Corporate HQ - Sector 58 Faridabad</option>
                <option value="Corporate Office - Sector 44 Gurugram">Corporate Office - Sector 44 Gurugram</option>
                <option value="Cavendish Industries (JK Tyre) 6 MW Site - Laksar">Cavendish Industries (JK Tyre) 6 MW Site - Laksar</option>
                <option value="BHEL 6 MW Site - Haridwar">BHEL 6 MW Site - Haridwar</option>
                <option value="Kai Company 740 kWp Site - Neemrana">Kai Company 740 kWp Site - Neemrana</option>
                <option value="Techno Spring 444 kWp Site - Faridabad">Techno Spring 444 kWp Site - Faridabad</option>
                <option value="DLJM Houseware 578 kWp Site - Khushkara">DLJM Houseware 578 kWp Site - Khushkara</option>
                <option value="YKK India 500 kWp Site - Bawal">YKK India 500 kWp Site - Bawal</option>
                <option value="Honda Cars India 1808 kWp Site - Tapukara">Honda Cars India 1808 kWp Site - Tapukara</option>
              </select>
            </div>
          </div>

          <div className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200 text-xs space-y-1.5 text-neutral-600">
            <div className="font-semibold text-neutral-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#236B48]" />
              <span>Enrolment Lifecycle Guarantees:</span>
            </div>
            <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
              <li>Application #{application.application_number} status will automatically update to <strong>Joined</strong>.</li>
              <li>A new official employee record will be created in the <strong>All Employees</strong> directory.</li>
              <li>Employee portal account will be activated with employee ID <strong>{employeeId}</strong>.</li>
              <li>Approval notification and system audit log will be permanently stored.</li>
            </ul>
          </div>

          <div className="pt-4 border-t border-neutral-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all disabled:opacity-50"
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
