import React from 'react';
import {
  Factory,
  Sun,
  Wrench,
  Grid,
  Zap,
  HardHat
} from 'lucide-react';
import { CompanyInformation } from '../../types';

interface WhyChooseUsSectionProps {
  companyInfo?: CompanyInformation;
}

export interface InstallationCapabilityHighlight {
  id: string;
  number: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const INSTALLATION_EXECUTION_HIGHLIGHTS: InstallationCapabilityHighlight[] = [
  {
    id: 'cap-rooftop',
    number: '01',
    title: 'Industrial Rooftop Solar Installation',
    description:
      'Disciplined installation on corrugated metal, standing seam, and RCC factory rooftops with trained technicians and structured rooftop safety compliance.',
    icon: Factory
  },
  {
    id: 'cap-ground',
    number: '02',
    title: 'Ground-Mounted Solar Installation',
    description:
      'Dependable field manpower and site execution for megawatt-scale ground-mounted solar arrays across industrial and utility project sites.',
    icon: Sun
  },
  {
    id: 'cap-mounting',
    number: '03',
    title: 'Mounting Structure Installation',
    description:
      'Accurate assembly and fastening of aluminum rails, purlin clamps, and galvanized steel structures strictly as per approved project drawings.',
    icon: Wrench
  },
  {
    id: 'cap-modules',
    number: '04',
    title: 'Solar Module Installation',
    description:
      'Careful handling, placement, alignment, clamping, and string interconnection of solar PV modules with focus on quality workmanship.',
    icon: Grid
  },
  {
    id: 'cap-electrical',
    number: '05',
    title: 'DC & AC Electrical Installation',
    description:
      'Cable tray routing, DC/AC cable laying, inverter mounting, combiner box termination, and associated electrical installation work as assigned.',
    icon: Zap
  },
  {
    id: 'cap-coordination',
    number: '06',
    title: 'Project Execution & Site Coordination',
    description:
      'Organised workforce allocation, on-site supervision, coordination of materials received for installation, and inspected handover to EPC partners.',
    icon: HardHat
  }
];

export const WhyChooseUsSection: React.FC<WhyChooseUsSectionProps> = () => {
  return (
    <section
      id="why-choose-flash-solar"
      className="py-20 lg:py-28 bg-[#F7F7F5] dark:bg-[#0B0F17] border-b border-slate-200 dark:border-slate-800 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Corporate Positioning Banner */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pb-12 border-b border-slate-200 dark:border-slate-800 items-end">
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

        {/* 6 Core Installation Execution Highlights */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2B]">
          {INSTALLATION_EXECUTION_HIGHLIGHTS.map((item) => {
            const IconComp = item.icon;
            return (
              <div
                key={item.id}
                className="group p-7 sm:p-8 border-r border-b border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-colors hover:bg-[#FAF9F6] dark:hover:bg-[#182236]"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-10 h-10 rounded-sm bg-[#F7F7F5] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-[#0F172A] dark:text-[#E9A923] group-hover:bg-[#0F172A] group-hover:text-[#E9A923] transition-colors">
                      <IconComp className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono font-semibold text-slate-400 dark:text-slate-500">
                      {item.number}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold font-outfit text-[#0F172A] dark:text-white tracking-tight">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div
                  className="mt-6 w-8 h-[2px] bg-[#E9A923]/80 group-hover:w-12 transition-all duration-300"
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
