import React from 'react';
import { Phone, Mail, ShieldCheck, Sun, CheckCircle2 } from 'lucide-react';
import { ExecutiveLeader } from '../../types';

interface ExecutiveLeadershipSectionProps {
  executives: ExecutiveLeader[];
  onOpenExecutivePortal?: (email: string) => void;
}

export const ExecutiveLeadershipSection: React.FC<ExecutiveLeadershipSectionProps> = ({
  executives
}) => {
  return (
    <section id="leadership" className="py-20 sm:py-24 bg-white dark:bg-[#0B0F17] border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#0274B3] dark:text-[#38BDF8] mb-3">
            <span>Corporate Governance</span>
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">·</span>
            <span className="text-[#15803D] dark:text-emerald-400">Executive Leadership</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-outfit text-slate-900 dark:text-slate-50 tracking-tight">
            Key Executive & Engineering Leadership
          </h2>
          <p className="mt-3 text-sm sm:text-base text-neutral-600 dark:text-slate-300 leading-relaxed">
            Led by seasoned solar industry innovators and enterprise engineers delivering turnkey EPC performance, rooftop durability, and precision utility grid integration.
          </p>
        </div>

        {/* 3 Executive Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {executives.map((leader) => (
            <div
              key={leader.id}
              className="bg-white dark:bg-[#131B2B] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl hover:border-[#E9A923] dark:hover:border-[#E9A923] transition-all duration-300 overflow-hidden flex flex-col justify-between group"
            >
              <div>
                {/* Portrait Image Header with Balanced Corporate Framing */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
                  <img
                    src={leader.image_url}
                    alt={leader.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[50%_18%] group-hover:scale-105 transition-transform duration-500"
                  />
                  {/* Subtle bottom fade matching card surface */}
                  <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white via-white/35 dark:from-[#131B2B] dark:via-[#131B2B]/35 to-transparent pointer-events-none" />
                </div>

                {/* Card Content */}
                <div className="p-6 sm:p-7 space-y-4">
                  {/* Name and Designation */}
                  <div>
                    <h3 className="font-outfit font-extrabold text-xl sm:text-2xl text-[#20252B] dark:text-slate-50 tracking-tight">
                      {leader.name}
                    </h3>
                    <span className="text-xs sm:text-sm font-bold text-[#E9A923] tracking-wide block mt-1">
                      {leader.designation}
                    </span>
                  </div>

                  {/* Specialty and Experience */}
                  <div className="space-y-1.5 text-xs text-neutral-600 dark:text-slate-300 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <span className="text-neutral-500 dark:text-slate-400 font-medium">Specialty: </span>
                      <span className="text-[#20252B] dark:text-slate-100 font-semibold">{leader.specialty}</span>
                    </div>
                    <div>
                      <span className="text-neutral-500 dark:text-slate-400 font-medium">Experience: </span>
                      <span className="text-[#20252B] dark:text-slate-100 font-semibold">{leader.experience}</span>
                    </div>
                  </div>

                  {/* Contact Details */}
                  <div className="space-y-2 text-xs pt-2">
                    <a
                      href={`tel:${leader.phone.replace(/\s+/g, '')}`}
                      className="flex items-center gap-2.5 text-neutral-600 dark:text-slate-300 hover:text-[#E9A923] transition-colors font-mono"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#E9A923] shrink-0" />
                      <span>{leader.phone}</span>
                    </a>
                    <a
                      href={`mailto:${leader.email}`}
                      className="flex items-center gap-2.5 text-neutral-600 dark:text-slate-300 hover:text-[#E9A923] transition-colors truncate"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#E9A923] shrink-0" />
                      <span className="truncate">{leader.email}</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Action Button: Direct Executive Desk */}
              <div className="px-6 pb-6 sm:px-7 sm:pb-7 pt-2">
                <a
                  href={`mailto:${leader.email}?subject=Executive%20Correspondence%20-%20Flash%20Solar`}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-xs uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] shadow-sm hover:shadow-md transition-all active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-[#E9A923]/50"
                >
                  <Mail className="w-4 h-4 text-[#20252B] shrink-0" />
                  <span>Direct Executive Desk</span>
                </a>
              </div>

            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
