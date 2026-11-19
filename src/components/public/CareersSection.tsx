import React from 'react';
import { HardHat, Briefcase, MapPin, ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { Department } from '../../types';

interface CareersSectionProps {
  departments: Department[];
  onContactClick: () => void;
  onOpenRegistration?: () => void;
}

export const CareersSection: React.FC<CareersSectionProps> = ({ departments, onContactClick, onOpenRegistration }) => {
  return (
    <section id="careers" className="py-20 bg-slate-50/80 dark:bg-[#0F1623] border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-12 gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0274B3] dark:text-[#38BDF8] mb-2">
              <span>Talent & Work Culture</span>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">·</span>
              <span className="text-[#15803D] dark:text-emerald-400">Engineering Excellence</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-outfit text-slate-900 dark:text-slate-50 tracking-tight">
              Our Industrial EPC Workforce & Technical Divisions
            </h2>
            <p className="mt-3 text-base text-neutral-600 dark:text-slate-300">
              Flash Solar Technology Projects employs certified electrical engineers, high-altitude rooftop specialists, and PVsyst design modelers delivering utility-scale industrial solar plants across India.
            </p>
          </div>

          <button
            onClick={onContactClick}
            className="inline-flex items-center gap-2 px-5 py-3 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all shrink-0"
          >
            <Mail className="w-4 h-4" />
            <span>Connect With Talent Division</span>
          </button>
        </div>

        {/* Corporate Technical Divisions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.filter(d => !d.is_archived).map((dept) => (
            <div
              key={dept.id}
              className="p-6 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] hover:border-[#E9A923] dark:hover:border-[#E9A923] hover:shadow-sm transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs font-bold text-[#E9A923] bg-[#FFF9EB] dark:bg-[#E9A923]/15 px-2 py-0.5 rounded border border-[#E9A923]/30">
                    {dept.code}
                  </span>
                  <span className="text-xs font-semibold text-neutral-500 dark:text-slate-400 tabular-nums">
                    {dept.employee_count} Deployed Staff
                  </span>
                </div>

                <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50 mb-2">
                  {dept.name}
                </h3>

                <p className="text-xs text-neutral-600 dark:text-slate-300 leading-relaxed mb-4">
                  {dept.description}
                </p>
              </div>

              <div className="pt-3 border-t border-neutral-100 dark:border-slate-800 flex items-center justify-between text-xs text-neutral-500 dark:text-slate-400">
                <span>Head: <strong className="text-neutral-800 dark:text-slate-200">{dept.head_name || 'Designated Lead'}</strong></span>
                <span className="text-[#236B48] dark:text-emerald-400 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Active Site Unit
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Corporate Employment Banner */}
        <div className="mt-12 p-6 bg-[#FFF9EB] dark:bg-[#E9A923]/10 rounded-xl border border-[#E9A923]/30 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#E9A923] text-[#20252B] flex items-center justify-center font-bold shrink-0">
              <HardHat className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-outfit font-bold text-sm text-[#20252B] dark:text-slate-50">
                Looking to Join Flash Solar's Engineering Team?
              </h4>
              <p className="text-xs text-neutral-600 dark:text-slate-300">
                Submit your credentials and track your application status online via our employee registration portal.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {onOpenRegistration && (
              <button
                onClick={onOpenRegistration}
                className="text-xs font-bold text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] px-4 py-2.5 rounded-lg shadow-sm transition-all"
              >
                Register as Candidate / Employee
              </button>
            )}
            <button
              onClick={onContactClick}
              className="text-xs font-bold text-[#20252B] dark:text-slate-100 bg-white dark:bg-[#131B2B] border border-neutral-300 dark:border-slate-700 px-4 py-2 rounded-lg hover:border-[#E9A923] dark:hover:border-[#E9A923]"
            >
              Contact HR Desk
            </button>
          </div>
        </div>

      </div>
    </section>
  );
};
