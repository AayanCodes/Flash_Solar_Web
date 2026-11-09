import React from 'react';
import { CheckCircle2, Factory, Shield, Cpu, Gauge, Zap } from 'lucide-react';
import { CompanyInformation } from '../../types';

interface AboutSectionProps {
  companyInfo: CompanyInformation;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ companyInfo }) => {
  return (
    <section id="about" className="py-20 bg-[#FFF9EB]/60 border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-14">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#236B48] mb-2">
            <span>Corporate Overview</span>
            <span aria-hidden="true">·</span>
            <span>Industrial Solar EPC</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-outfit text-[#20252B] tracking-tight">
            Engineering Precision in Utility & Industrial Solar
          </h2>
          <p className="mt-4 text-base sm:text-lg text-neutral-600 leading-relaxed">
            {companyInfo.company_name} is an engineering-driven solar Engineering, Procurement, and Construction (EPC) firm dedicated to commercial and industrial (C&I) clients. We transform massive industrial factory sheds and open terrains into high-yield clean energy generators.
          </p>
        </div>

        {/* 3-Column Capability Architecture */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          
          <div className="bg-white p-8 rounded-xl border border-neutral-200 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-lg bg-[#FFF9EB] border border-[#E9A923]/30 flex items-center justify-center text-[#E9A923]">
              <Factory className="w-6 h-6" />
            </div>
            <h3 className="font-outfit font-bold text-xl text-[#20252B]">
              Industrial Scale & Tough Roofs
            </h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              We specialize in complex industrial roof surfaces—from standing seam and trapezoidal sheet metal to RCC slabs. Our engineered non-penetrative AL-6063-T6 clamps ensure zero leaks, zero warranty voiding, and withstand 160 km/h wind shear.
            </p>
            <ul className="space-y-2 pt-2 text-xs text-neutral-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#236B48] shrink-0" />
                <span>Zero roof perforation clamp technology</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#236B48] shrink-0" />
                <span>Structural load cert by licensed civil engineers</span>
              </li>
            </ul>
          </div>

          <div className="bg-white p-8 rounded-xl border border-neutral-200 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-lg bg-[#FFF9EB] border border-[#E9A923]/30 flex items-center justify-center text-[#E9A923]">
              <Cpu className="w-6 h-6" />
            </div>
            <h3 className="font-outfit font-bold text-xl text-[#20252B]">
              Bankable PVsyst & SLD Design
            </h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Our in-house design engineering department executes meticulous 3D shadow analysis, string sizing, cable loss optimization, and electrical switchgear layout to guarantee minimum 80%+ Performance Ratio (PR) throughout the plant lifespan.
            </p>
            <ul className="space-y-2 pt-2 text-xs text-neutral-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#236B48] shrink-0" />
                <span>P50/P90 bankable energy generation modeling</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#236B48] shrink-0" />
                <span>Complete statutory CEIG & DISCOM submittals</span>
              </li>
            </ul>
          </div>

          <div className="bg-white p-8 rounded-xl border border-neutral-200 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-lg bg-[#FFF9EB] border border-[#E9A923]/30 flex items-center justify-center text-[#236B48]">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="font-outfit font-bold text-xl text-[#20252B]">
              Institutional HSE & Fast Commissioning
            </h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Safety is non-negotiable in solar EPC. With over {companyInfo.safety_record_hours}, our site supervisors strictly enforce continuous fall arrest lifelines, daily tool-box talks, certified high-altitude rigging, and standardized HT isolation procedures.
            </p>
            <ul className="space-y-2 pt-2 text-xs text-neutral-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#236B48] shrink-0" />
                <span>ISO 45001 & OSHA workplace standards</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#236B48] shrink-0" />
                <span>Daily Gantt-tracked milestone velocity</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Corporate Trust Banner */}
        <div className="p-6 sm:p-8 bg-white rounded-xl border border-neutral-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Corporate Governance
            </div>
            <div className="font-outfit font-bold text-lg text-[#20252B]">
              {companyInfo.company_name}
            </div>
            <div className="text-xs text-neutral-600">
              CIN / Legal Status: {companyInfo.legal_status} · Operating across {companyInfo.states_operational} Indian States
            </div>
          </div>
          <div className="flex items-center gap-6 text-sm shrink-0">
            <div className="text-right">
              <span className="block text-xs text-neutral-500">Corporate Office</span>
              <span className="font-medium text-[#20252B] text-xs">Sector 44, Gurugram</span>
            </div>
            <div className="h-8 w-px bg-neutral-200" />
            <div className="text-right">
              <span className="block text-xs text-neutral-500">Registered Office</span>
              <span className="font-medium text-[#20252B] text-xs">Sector 58, Faridabad</span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
