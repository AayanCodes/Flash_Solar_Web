import React from 'react';
import { CheckCircle2, Factory, Shield, Cpu, Gauge, Zap } from 'lucide-react';
import { CompanyInformation } from '../../types';

interface AboutSectionProps {
  companyInfo: CompanyInformation;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ companyInfo }) => {
  return (
    <section id="about" className="py-20 bg-slate-50/80 dark:bg-[#0F1623] border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-14">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0274B3] dark:text-[#38BDF8] mb-2">
            <span>Corporate Overview</span>
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">·</span>
            <span className="text-[#15803D] dark:text-emerald-400">Industrial Solar EPC</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-outfit text-slate-900 dark:text-slate-50 tracking-tight">
            Engineering Precision in Utility & Industrial Solar
          </h2>
          <p className="mt-4 text-base sm:text-lg text-neutral-600 dark:text-slate-300 leading-relaxed">
            {companyInfo.company_name} is an engineering-driven solar Engineering, Procurement, and Construction (EPC) firm dedicated to commercial and industrial (C&I) clients. We transform massive industrial factory sheds and open terrains into high-yield clean energy generators.
          </p>
        </div>

        {/* 3-Column Capability Architecture */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          
          <div className="bg-white dark:bg-[#131B2B] p-8 rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-lg bg-[#FFF9EB] dark:bg-[#E9A923]/15 border border-[#E9A923]/30 flex items-center justify-center text-[#E9A923]">
              <Factory className="w-6 h-6" />
            </div>
            <h3 className="font-outfit font-bold text-xl text-[#20252B] dark:text-slate-50">
              Industrial Scale & Tough Roofs
            </h3>
            <p className="text-sm text-neutral-600 dark:text-slate-300 leading-relaxed">
              We specialize in complex industrial roof surfaces—from standing seam and trapezoidal sheet metal to RCC slabs. Our engineered non-penetrative AL-6063-T6 clamps ensure zero leaks, zero warranty voiding, and withstand 160 km/h wind shear.
            </p>
            <ul className="space-y-2 pt-2 text-xs text-neutral-700 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#236B48] dark:text-emerald-400 shrink-0" />
                <span>Zero roof perforation clamp technology</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#236B48] dark:text-emerald-400 shrink-0" />
                <span>Structural load cert by licensed civil engineers</span>
              </li>
            </ul>
          </div>

          <div className="bg-white dark:bg-[#131B2B] p-8 rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-lg bg-[#FFF9EB] dark:bg-[#E9A923]/15 border border-[#E9A923]/30 flex items-center justify-center text-[#E9A923]">
              <Cpu className="w-6 h-6" />
            </div>
            <h3 className="font-outfit font-bold text-xl text-[#20252B] dark:text-slate-50">
              Bankable PVsyst & SLD Design
            </h3>
            <p className="text-sm text-neutral-600 dark:text-slate-300 leading-relaxed">
              Our in-house design engineering department executes meticulous 3D shadow analysis, string sizing, cable loss optimization, and electrical switchgear layout to guarantee minimum 80%+ Performance Ratio (PR) throughout the plant lifespan.
            </p>
            <ul className="space-y-2 pt-2 text-xs text-neutral-700 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#236B48] dark:text-emerald-400 shrink-0" />
                <span>P50/P90 bankable energy generation modeling</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#236B48] dark:text-emerald-400 shrink-0" />
                <span>Complete statutory CEIG & DISCOM submittals</span>
              </li>
            </ul>
          </div>

          <div className="bg-white dark:bg-[#131B2B] p-8 rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-lg bg-[#FFF9EB] dark:bg-emerald-950/60 border border-[#E9A923]/30 dark:border-emerald-700/40 flex items-center justify-center text-[#236B48] dark:text-emerald-400">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="font-outfit font-bold text-xl text-[#20252B] dark:text-slate-50">
              Institutional HSE & Fast Commissioning
            </h3>
            <p className="text-sm text-neutral-600 dark:text-slate-300 leading-relaxed">
              Safety is non-negotiable in solar EPC. With over {companyInfo.safety_record_hours}, our site supervisors strictly enforce continuous fall arrest lifelines, daily tool-box talks, certified high-altitude rigging, and standardized HT isolation procedures.
            </p>
            <ul className="space-y-2 pt-2 text-xs text-neutral-700 dark:text-slate-300">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#236B48] dark:text-emerald-400 shrink-0" />
                <span>ISO 45001 & OSHA workplace standards</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#236B48] dark:text-emerald-400 shrink-0" />
                <span>Daily Gantt-tracked milestone velocity</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Company Owner & Executive Leadership Cards */}
        {companyInfo.owners && companyInfo.owners.length > 0 && (
          <div className="mb-16">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#236B48] dark:text-emerald-400 mb-2">
                  <span>Executive Governance</span>
                  <span aria-hidden="true">·</span>
                  <span>Board of Directors</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-extrabold font-outfit text-[#20252B] dark:text-slate-50 tracking-tight">
                  Company Owner & Leadership
                </h3>
                <p className="text-sm text-neutral-600 dark:text-slate-300 mt-1">
                  Meet the visionary leadership and engineering architects driving industrial solar EPC excellence.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#131B2B] border border-neutral-200 dark:border-slate-800 text-xs text-neutral-600 dark:text-slate-300 shrink-0">
                <span className="w-2 h-2 rounded-full bg-[#236B48] dark:bg-emerald-400" />
                <span className="font-mono text-[11px]">CIN: {companyInfo.cin || 'U35105UP2024OPC212070'}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {companyInfo.owners.map((owner) => (
                <div
                  key={owner.id}
                  className="bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 hover:border-[#E9A923] dark:hover:border-[#E9A923] p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div className="space-y-4">
                    {/* Header Avatar & Role Badge */}
                    <div className="flex items-start justify-between">
                      <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#20252B] to-[#2c333c] text-white flex items-center justify-center font-outfit font-bold text-xl border-2 border-[#E9A923] shadow-sm">
                        {owner.name.split(' ').map((n: string) => n[0]).slice(0, 2).join('')}
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FFF9EB] dark:bg-[#E9A923]/15 text-[#20252B] dark:text-[#F6C65B] border border-[#E9A923]/40">
                        {owner.badge || 'Executive'}
                      </span>
                    </div>

                    {/* Name & Title */}
                    <div>
                      <h4 className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50 group-hover:text-[#E9A923] transition-colors">
                        {owner.name}
                      </h4>
                      <p className="text-xs font-semibold text-[#236B48] dark:text-emerald-400 mt-0.5">
                        {owner.role}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                        {owner.title}
                      </p>
                    </div>

                    {/* Bio */}
                    <p className="text-xs text-neutral-600 dark:text-slate-300 leading-relaxed border-t border-neutral-100 dark:border-slate-800 pt-3">
                      {owner.bio}
                    </p>
                  </div>

                  {/* Contact Info & Actions */}
                  <div className="pt-4 border-t border-neutral-100 dark:border-slate-800 mt-4 space-y-2 text-xs">
                    <div className="text-[11px] text-neutral-500 dark:text-slate-400">
                      <span>Location: </span>
                      <strong className="text-neutral-700 dark:text-slate-200">{owner.location}</strong>
                    </div>

                    <div className="flex flex-col gap-1.5 pt-1">
                      <a
                        href={`mailto:${owner.email}`}
                        className="inline-flex items-center gap-1.5 text-neutral-600 dark:text-slate-300 hover:text-[#20252B] dark:hover:text-[#E9A923] text-[11px] font-medium"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#E9A923]" />
                        <span>{owner.email}</span>
                      </a>
                      <a
                        href={`tel:${owner.phone}`}
                        className="inline-flex items-center gap-1.5 text-neutral-600 dark:text-slate-300 hover:text-[#20252B] dark:hover:text-[#E9A923] text-[11px] font-mono"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#236B48] dark:bg-emerald-400" />
                        <span>{owner.phone}</span>
                      </a>
                    </div>

                    {/* Direct Chat / Social */}
                    <div className="pt-2 flex items-center gap-2">
                      {owner.whatsapp && (
                        <a
                          href={owner.whatsapp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 py-1.5 px-2 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-center rounded text-[11px] font-semibold transition-colors"
                        >
                          WhatsApp Direct
                        </a>
                      )}
                      {owner.linkedin && (
                        <a
                          href={owner.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 py-1.5 px-2 bg-neutral-100 dark:bg-slate-800 text-neutral-700 dark:text-slate-200 hover:bg-neutral-200 dark:hover:bg-slate-700 text-center rounded text-[11px] font-semibold transition-colors"
                        >
                          LinkedIn
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Corporate Trust Banner */}
        <div className="p-6 sm:p-8 bg-white dark:bg-[#131B2B] rounded-xl border border-neutral-200 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-1 max-w-xl">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#236B48] dark:text-emerald-400">
              Statutory Incorporation & Corporate Governance
            </div>
            <div className="font-outfit font-bold text-lg text-[#20252B] dark:text-slate-50">
              {companyInfo.company_name}
            </div>
            <div className="text-xs text-neutral-600 dark:text-slate-300 space-y-1">
              <div>
                <strong className="dark:text-slate-100">CIN:</strong> {companyInfo.cin || 'U35105UP2024OPC212070'} · <strong className="dark:text-slate-100">Registration:</strong> {companyInfo.roc || 'RoC Kanpur, Uttar Pradesh'}
              </div>
              <div className="text-[11px] text-neutral-500 dark:text-slate-400">
                Operating across {companyInfo.states_operational} Indian States · High-Voltage CEIG Certified EPC
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs shrink-0 w-full lg:w-auto border-t lg:border-t-0 pt-4 lg:pt-0 border-neutral-200 dark:border-slate-800">
            <div className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-transparent dark:border-slate-800">
              <span className="block text-[11px] text-neutral-500 dark:text-slate-400 font-medium">Registered Office</span>
              <span className="font-semibold text-[#20252B] dark:text-slate-100 text-xs block mt-0.5">Najibabad, Bijnor (U.P.)</span>
              <span className="text-[10px] text-neutral-400 dark:text-slate-500 block mt-0.5">PIN: 246763</span>
            </div>
            <div className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-transparent dark:border-slate-800">
              <span className="block text-[11px] text-neutral-500 dark:text-slate-400 font-medium">Corporate Office</span>
              <span className="font-semibold text-[#20252B] dark:text-slate-100 text-xs block mt-0.5">Sector 44, Gurugram</span>
              <span className="text-[10px] text-neutral-400 dark:text-slate-500 block mt-0.5">Haryana - 122003</span>
            </div>
            <div className="p-3 bg-neutral-50 dark:bg-[#1A2438] rounded-lg border border-transparent dark:border-slate-800">
              <span className="block text-[11px] text-neutral-500 dark:text-slate-400 font-medium">Industrial Works</span>
              <span className="font-semibold text-[#20252B] dark:text-slate-100 text-xs block mt-0.5">Sector 58, Faridabad</span>
              <span className="text-[10px] text-neutral-400 dark:text-slate-500 block mt-0.5">Haryana - 121004</span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
