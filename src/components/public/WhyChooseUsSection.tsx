import React from 'react';
import { ShieldCheck, Zap, Award, Clock, Wrench, BarChart3 } from 'lucide-react';
import { CompanyInformation } from '../../types';

interface WhyChooseUsSectionProps {
  companyInfo: CompanyInformation;
}

export const WhyChooseUsSection: React.FC<WhyChooseUsSectionProps> = ({ companyInfo }) => {
  const points = [
    {
      icon: <ShieldCheck className="w-6 h-6 text-[#236B48]" />,
      title: 'Institutional Safety & Zero Rooftop Leaks',
      desc: 'Our custom non-penetrative aluminum fixtures preserve factory roofing warranties while our double-lanyard lifeline protocols ensure zero site incidents.'
    },
    {
      icon: <Award className="w-6 h-6 text-[#E9A923]" />,
      title: 'Tier-1 Component Guarantee',
      desc: 'We procure exclusively Tier-1 monocrystalline modules and industrial string/central inverters with 25-year linear performance warranties.'
    },
    {
      icon: <Clock className="w-6 h-6 text-[#E9A923]" />,
      title: 'Accelerated Statutory Clearances',
      desc: 'Our specialized liaison division fast-tracks CEIG inspections, net-metering synchronization, and DISCOM permissions with zero bureaucratic delays.'
    },
    {
      icon: <Zap className="w-6 h-6 text-[#E9A923]" />,
      title: 'High-Voltage Engineering In-House',
      desc: 'From 11kV/33kV substations to zero-export controllers and capacitor banks, our electrical crews handle entire HT/LT grid integration.'
    },
    {
      icon: <BarChart3 className="w-6 h-6 text-[#236B48]" />,
      title: 'Guaranteed 80%+ Performance Ratio',
      desc: 'PVsyst simulations backed by actual monitored plant metrics ensure maximal kilowatt-hour output per square meter of industrial shed area.'
    },
    {
      icon: <Wrench className="w-6 h-6 text-[#E9A923]" />,
      title: 'Rapid Response O&M Support',
      desc: 'Automated remote SCADA alarms coupled with local regional service depots across NCR, Rajasthan, and Uttarakhand provide instant dispatch.'
    }
  ];

  return (
    <section className="py-20 bg-slate-50/80 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl mb-14">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0274B3] mb-2">
            <span>Competitive Edge</span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="text-[#15803D]">Why Flash Solar</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-outfit text-slate-900 tracking-tight">
            Why Industrial Conglomerates Partner With Us
          </h2>
          <p className="mt-3 text-base text-neutral-600">
            Industrial solar requires rigorous engineering, unwavering structural integrity, and strict adherence to heavy manufacturing operating protocols.
          </p>
        </div>

        {/* 6-box Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {points.map((p, idx) => (
            <div
              key={idx}
              className="p-8 rounded-xl bg-white border border-neutral-200 shadow-sm hover:border-[#E9A923] transition-all"
            >
              <div className="w-12 h-12 rounded-lg bg-[#FFF9EB] border border-neutral-200 flex items-center justify-center mb-5">
                {p.icon}
              </div>
              <h3 className="font-outfit font-bold text-lg text-[#20252B] mb-2">
                {p.title}
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed">
                {p.desc}
              </p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
