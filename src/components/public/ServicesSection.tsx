import React from 'react';
import { Factory, Sun, DraftingCompass, HardHat, Zap, CheckCircle2, ArrowRight } from 'lucide-react';
import { CompanyService } from '../../types';

interface ServicesSectionProps {
  services: CompanyService[];
  onContactClick: () => void;
}

export const ServicesSection: React.FC<ServicesSectionProps> = ({ services, onContactClick }) => {
  // Map icon strings to Lucide components
  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'Factory':
        return <Factory className="w-6 h-6" />;
      case 'Sun':
        return <Sun className="w-6 h-6" />;
      case 'DraftingCompass':
        return <DraftingCompass className="w-6 h-6" />;
      case 'HardHat':
        return <HardHat className="w-6 h-6" />;
      case 'Zap':
        return <Zap className="w-6 h-6" />;
      default:
        return <CheckCircle2 className="w-6 h-6" />;
    }
  };

  return (
    <section id="services" className="py-20 bg-slate-50/80 dark:bg-[#0F1623] border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0274B3] dark:text-[#38BDF8] mb-2">
              <span>Full-Scope Solutions</span>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">·</span>
              <span className="text-[#15803D] dark:text-emerald-400">Turnkey EPC</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-outfit text-slate-900 dark:text-slate-50 tracking-tight">
              Our Industrial Solar EPC Services
            </h2>
            <p className="mt-3 text-base text-neutral-600 dark:text-slate-300">
              End-to-end execution from structural audit and statutory approvals to grid synchronization and long-term asset performance.
            </p>
          </div>
          <button
            onClick={onContactClick}
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#20252B] dark:text-amber-100 bg-[#FFF9EB] dark:bg-[#E9A923]/15 hover:bg-[#F6C65B]/30 dark:hover:bg-[#E9A923]/25 border border-[#E9A923]/50 px-4 py-2.5 rounded-lg transition-colors shrink-0"
          >
            <span>Request EPC Technical Audit</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#E9A923]" />
          </button>
        </div>

        {/* 6 Services Asymmetric/Structured Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service, index) => (
            <div
              key={service.id}
              className="p-8 rounded-xl border border-neutral-200 dark:border-slate-800 bg-white dark:bg-[#131B2B] hover:border-[#E9A923] dark:hover:border-[#E9A923] hover:shadow-md transition-all group flex flex-col justify-between"
            >
              <div>
                {/* Header: Editorial numbering + icon */}
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-lg bg-[#FFF9EB] dark:bg-[#E9A923]/15 border border-[#E9A923]/30 flex items-center justify-center text-[#E9A923] group-hover:scale-105 transition-transform">
                    {getIcon(service.icon)}
                  </div>
                  <span className="font-outfit font-bold text-sm text-neutral-400 dark:text-slate-500 tabular-nums">
                    0{index + 1}.
                  </span>
                </div>

                {/* Service Title & Subtitle */}
                <h3 className="font-outfit font-bold text-xl text-[#20252B] dark:text-slate-50 group-hover:text-[#E9A923] transition-colors">
                  {service.title}
                </h3>
                <div className="text-xs font-medium text-[#236B48] dark:text-emerald-400 mt-1 mb-3">
                  {service.subtitle}
                </div>
                
                {/* Description */}
                <p className="text-sm text-neutral-600 dark:text-slate-300 leading-relaxed mb-6">
                  {service.description}
                </p>

                {/* Deliverables */}
                <div className="pt-4 border-t border-neutral-100 dark:border-slate-800">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-slate-400 mb-2">
                    Key Scope Deliverables
                  </div>
                  <ul className="space-y-1.5">
                    {service.deliverables.map((item: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-neutral-700 dark:text-slate-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#236B48] dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-neutral-100 dark:border-slate-800 flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-slate-400">
                <span>Standard Turnkey Delivery</span>
                <span className="text-[#20252B] dark:text-slate-100 font-semibold group-hover:text-[#E9A923] inline-flex items-center gap-1 transition-colors">
                  EPC Scope Details <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
