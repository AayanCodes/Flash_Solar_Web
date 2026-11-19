import React from 'react';
import { X, AlertTriangle, Archive, Trash2, ShieldAlert } from 'lucide-react';
import { EmployeeDetails } from '../../types';

interface DeleteEmployeeModalProps {
  employee: EmployeeDetails;
  isOpen: boolean;
  onClose: () => void;
  onArchive: (id: string) => void;
  onDelete: (id: string) => void;
}

export const DeleteEmployeeModal: React.FC<DeleteEmployeeModalProps> = ({
  employee,
  isOpen,
  onClose,
  onArchive,
  onDelete
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white dark:bg-[#131B2B] rounded-2xl max-w-md w-full p-6 space-y-5 border border-neutral-200 dark:border-slate-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-neutral-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <span className="font-mono text-xs font-bold text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 px-2 py-0.5 rounded">
                {employee.employee_id}
              </span>
              <h3 className="font-outfit font-bold text-lg text-neutral-900 dark:text-slate-50 mt-0.5">
                Remove Employee Record
              </h3>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-neutral-400 dark:text-slate-400 hover:text-neutral-700 dark:hover:text-slate-200 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Info Box */}
        <div className="p-4 bg-neutral-50 dark:bg-[#1A2438] rounded-xl border border-neutral-200 dark:border-slate-800 text-xs space-y-2">
          <div className="font-bold text-neutral-900 dark:text-slate-100 text-sm">{employee.full_name}</div>
          <div className="text-neutral-600 dark:text-slate-300">Department: <strong className="text-neutral-900 dark:text-slate-100">{employee.department_id}</strong></div>
          <div className="text-neutral-600 dark:text-slate-300">Designation: <strong className="text-neutral-900 dark:text-slate-100">{employee.designation_id}</strong></div>
          <div className="text-neutral-500 dark:text-slate-400 text-[11px]">Joining Date: {employee.joining_date}</div>
        </div>

        <p className="text-xs text-neutral-600 dark:text-slate-400 leading-relaxed">
          Please select an action for employee <strong className="text-neutral-900 dark:text-slate-100">{employee.full_name}</strong>:
        </p>

        {/* Action Choice Buttons */}
        <div className="space-y-3">
          
          {/* Option 1: Archive (Soft Delete) */}
          <button
            type="button"
            onClick={() => onArchive(employee.id)}
            className="w-full flex items-center justify-between p-3.5 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-950/60 border border-amber-200/80 dark:border-amber-800/60 rounded-xl transition-colors text-left group cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-500 text-black flex items-center justify-center shrink-0 font-bold">
                <Archive className="w-4 h-4" />
              </div>
              <div>
                <strong className="text-amber-950 dark:text-amber-200 font-semibold block text-xs">
                  Archive Profile (Recommended)
                </strong>
                <span className="text-[11px] text-amber-800 dark:text-amber-300/80">
                  Sets status to 'Archived'. Preserves attendance & statutory payroll history.
                </span>
              </div>
            </div>
          </button>

          {/* Option 2: Permanent Delete */}
          <button
            type="button"
            onClick={() => onDelete(employee.id)}
            className="w-full flex items-center justify-between p-3.5 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/60 border border-red-200/80 dark:border-red-900/60 rounded-xl transition-colors text-left group cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center shrink-0 font-bold">
                <Trash2 className="w-4 h-4" />
              </div>
              <div>
                <strong className="text-red-950 dark:text-red-200 font-semibold block text-xs">
                  Permanently Delete Employee Record
                </strong>
                <span className="text-[11px] text-red-800 dark:text-red-300/80">
                  Permanently removes employee from the system. This action cannot be undone.
                </span>
              </div>
            </div>
          </button>

        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-neutral-100 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white bg-neutral-100 dark:bg-slate-800 hover:bg-neutral-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>

      </div>
    </div>
  );
};
