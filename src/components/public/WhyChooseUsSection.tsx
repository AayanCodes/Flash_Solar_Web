import React from 'react';
import { CompanyInformation } from '../../types';

interface WhyChooseUsSectionProps {
  companyInfo?: CompanyInformation;
}

export const WhyChooseUsSection: React.FC<WhyChooseUsSectionProps> = () => {
  return (
    <section
      id="why-choose-flash-solar"
      className="py-16 lg:py-20 bg-[#F7F7F5] dark:bg-[#0B0F17] border-b border-slate-200 dark:border-slate-800 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Corporate Positioning Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-3 mb-3">
              <span className="w-6 h-[2px] bg-[#E9A923]" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#15803D] dark:text-emerald-400">
                Why Choose Flash Solar?
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold font-outfit text-[#0F172A] dark:text-white tracking-tight leading-[1.15]">
              Your Trusted Partner in Solar Installation Execution
            </h2>
          </div>

          <div className="lg:col-span-5">
            <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Flash Solar Technology Projects Private Limited delivers professional industrial solar installation services through skilled manpower, structured execution, site coordination and quality-focused workmanship.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
