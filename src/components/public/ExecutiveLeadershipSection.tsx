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
    <section id="leadership" className="py-20 sm:py-24 bg-[#FFF9EB]/40 border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#E9A923]/40 text-xs font-bold text-[#236B48] uppercase tracking-wider mb-3 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-[#236B48]" />
            <span>Corporate Governance & Direction</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold font-outfit text-[#20252B] tracking-tight">
            Key Executive & Engineering Leadership
          </h2>
          <p className="mt-3 text-sm sm:text-base text-neutral-600 leading-relaxed">
            Led by seasoned solar industry innovators and enterprise engineers delivering turnkey EPC performance, rooftop durability, and precision utility grid integration.
          </p>
        </div>

        {/* 3 Executive Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {executives.map((leader) => (
            <div
              key={leader.id}
              className="bg-white rounded-2xl border border-neutral-200 shadow-sm hover:shadow-xl hover:border-[#E9A923] transition-all duration-300 overflow-hidden flex flex-col justify-between group"
            >
              <div>
                {/* Portrait Image Header with Warm Solar Blend */}
                <div className="relative h-60 sm:h-64 w-full overflow-hidden bg-neutral-900">
                  <img
                    src={leader.image_url}
                    alt={leader.name}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                  {/* Subtle bottom fade to white */}
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white via-white/40 to-transparent pointer-events-none" />
                </div>

                {/* Card Content */}
                <div className="p-6 sm:p-7 space-y-4">
                  {/* Name and Designation */}
                  <div>
                    <h3 className="font-outfit font-extrabold text-xl sm:text-2xl text-[#20252B] tracking-tight">
                      {leader.name}
                    </h3>
                    <span className="text-xs sm:text-sm font-bold text-[#E9A923] tracking-wide block mt-1">
                      {leader.designation}
                    </span>
                  </div>

                  {/* Specialty and Experience */}
                  <div className="space-y-1.5 text-xs text-neutral-600 pt-1 border-t border-neutral-100">
                    <div>
                      <span className="text-neutral-500 font-medium">Specialty: </span>
                      <span className="text-[#20252B] font-semibold">{leader.specialty}</span>
                    </div>
                    <div>
                      <span className="text-neutral-500 font-medium">Experience: </span>
                      <span className="text-[#20252B] font-semibold">{leader.experience}</span>
                    </div>
                  </div>

                  {/* Contact Details */}
                  <div className="space-y-2 text-xs pt-2">
                    <a
                      href={`tel:${leader.phone.replace(/\s+/g, '')}`}
                      className="flex items-center gap-2.5 text-neutral-600 hover:text-[#E9A923] transition-colors font-mono"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#E9A923] shrink-0" />
                      <span>{leader.phone}</span>
                    </a>
                    <a
                      href={`mailto:${leader.email}`}
                      className="flex items-center gap-2.5 text-neutral-600 hover:text-[#E9A923] transition-colors truncate"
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
