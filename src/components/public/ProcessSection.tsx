import React from 'react';
import { Compass, FileCode2, ShieldAlert, Truck, Wrench, CheckCircle } from 'lucide-react';

export const ProcessSection: React.FC = () => {
  const steps = [
    {
      num: '01',
      title: 'Site Survey & Structural Audit',
      description: 'LiDAR drone mapping, rooftop dead-weight load assessment by licensed structural engineers, and grid feeder capacity analysis.',
      icon: <Compass className="w-5 h-5 text-[#E9A923]" />
    },
    {
      num: '02',
      title: 'Engineering & 3D PVsyst Simulation',
      description: '3D shadow profiling, string sizing, cable loss minimization, and single line diagram (SLD) preparation to maximize kWh yield.',
      icon: <FileCode2 className="w-5 h-5 text-[#E9A923]" />
    },
    {
      num: '03',
      title: 'Statutory Approvals & CEIG Filing',
      description: 'Full liaison with DISCOM, state electricity regulatory commissions, pollution control boards, and Chief Electrical Inspectorate (CEIG).',
      icon: <ShieldAlert className="w-5 h-5 text-[#E9A923]" />
    },
    {
      num: '04',
      title: 'Tier-1 Procurement & Logistics',
      description: 'Factory-tested Tier-1 monocrystalline modules, ABB/Sungrow multi-MPPT inverters, and hot-dip galvanized mounting structures.',
      icon: <Truck className="w-5 h-5 text-[#E9A923]" />
    },
    {
      num: '05',
      title: 'Precision Mechanical & Electrical Erection',
      description: 'Non-penetrative AL-6063-T6 clamping, DC string cabling, HT transformer integration, and certified high-altitude lifeline deployment.',
      icon: <Wrench className="w-5 h-5 text-[#E9A923]" />
    },
    {
      num: '06',
      title: 'Testing, Synchronization & Handover',
      description: 'Pre-commissioning I-V curve tracing, drone thermal scanning, SCADA cloud logger setup, grid synchronization, and commercial COD.',
      icon: <CheckCircle className="w-5 h-5 text-[#236B48] dark:text-emerald-400" />
    }
  ];

  return (
    <section className="py-20 bg-white dark:bg-[#0B0F17] border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-14">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0274B3] dark:text-[#38BDF8] mb-2">
            <span>Engineering Discipline</span>
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">·</span>
            <span className="text-[#15803D] dark:text-emerald-400">Turnkey EPC</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-outfit text-slate-900 dark:text-slate-50 tracking-tight">
            Our Industrial Execution Process
          </h2>
          <p className="mt-3 text-base text-neutral-600 dark:text-slate-300">
            A battle-tested 6-stage engineering and statutory pipeline designed for high-voltage industrial reliability.
          </p>
        </div>

        {/* 6-step Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {steps.map((step) => (
            <div
              key={step.num}
              className="p-6 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] hover:border-[#E9A923] dark:hover:border-[#E9A923] hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-lg bg-[#FFF9EB] dark:bg-[#E9A923]/15 border border-[#E9A923]/30 flex items-center justify-center">
                  {step.icon}
                </div>
                <span className="font-outfit font-extrabold text-2xl text-neutral-300 dark:text-slate-700 tabular-nums">
                  {step.num}
                </span>
              </div>
              <h3 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50 mb-2">
                {step.title}
              </h3>
              <p className="text-sm text-neutral-600 dark:text-slate-300 leading-relaxed">
                {step.description}
              </p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
