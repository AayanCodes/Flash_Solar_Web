import React from 'react';
import { Sun, Mail, Phone, MapPin, Shield, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { CompanyInformation } from '../../types';

interface FooterProps {
  companyInfo: CompanyInformation;
  onOpenTerms: () => void;
  onOpenEmployeeAuth: () => void;
  onOpenManagerAuth: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  companyInfo,
  onOpenTerms,
  onOpenEmployeeAuth,
  onOpenManagerAuth
}) => {
  return (
    <footer className="bg-[#20252B] text-neutral-300 pt-16 pb-12 border-t border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-neutral-800 text-sm">
          
          {/* Col 1 & 2: Company Brand & Mission */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#E9A923] flex items-center justify-center text-[#20252B]">
                <Sun className="w-6 h-6 stroke-[2.2]" />
              </div>
              <div>
                <span className="font-outfit font-bold text-lg text-white tracking-tight block">
                  FLASH SOLAR TECHNOLOGY PROJECTS
                </span>
                <span className="text-xs text-neutral-400 uppercase tracking-wider block">
                  Private Limited (OPC)
                </span>
              </div>
            </div>
            
            <p className="text-neutral-400 max-w-md leading-relaxed text-xs sm:text-sm">
              Delivering reliable industrial solar EPC solutions through precision engineering, quality turnkey execution, and institutional safety standards across industrial hubs in India.
            </p>

            <div className="pt-2 flex flex-wrap gap-4 text-xs text-neutral-400">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#E9A923]" />
                <span>{companyInfo.total_installed_capacity} Installed</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#236B48]" />
                <span>{companyInfo.safety_record_hours}</span>
              </div>
            </div>
          </div>

          {/* Col 3: Quick Navigation */}
          <div>
            <h4 className="font-outfit font-semibold text-white uppercase tracking-wider text-xs mb-4">
              EPC Solutions
            </h4>
            <ul className="space-y-2.5 text-xs text-neutral-400">
              <li><a href="#services" className="hover:text-[#E9A923] transition-colors">Industrial Rooftop Solar</a></li>
              <li><a href="#services" className="hover:text-[#E9A923] transition-colors">Ground-Mounted Plants</a></li>
              <li><a href="#services" className="hover:text-[#E9A923] transition-colors">Solar Design & PVsyst</a></li>
              <li><a href="#services" className="hover:text-[#E9A923] transition-colors">Substation & Grid Yards</a></li>
              <li><a href="#services" className="hover:text-[#E9A923] transition-colors">Testing & Commissioning</a></li>
            </ul>
          </div>

          {/* Col 4: Portals & Governance */}
          <div>
            <h4 className="font-outfit font-semibold text-white uppercase tracking-wider text-xs mb-4">
              Portals & Careers
            </h4>
            <ul className="space-y-2.5 text-xs text-neutral-400">
              <li>
                <button onClick={onOpenEmployeeAuth} className="hover:text-[#E9A923] transition-colors text-left flex items-center gap-1">
                  <span>Employee Login & Application</span>
                  <ArrowUpRight className="w-3 h-3 opacity-60" />
                </button>
              </li>
              <li>
                <button onClick={onOpenManagerAuth} className="hover:text-[#E9A923] transition-colors text-left flex items-center gap-1">
                  <span>Manager ERP Dashboard</span>
                  <Shield className="w-3 h-3 text-[#236B48]" />
                </button>
              </li>
              <li><a href="#careers" className="hover:text-[#E9A923] transition-colors">Current Job Openings</a></li>
              <li>
                <button onClick={onOpenTerms} className="hover:text-[#E9A923] transition-colors text-left">
                  Terms & Conditions
                </button>
              </li>
              <li><a href="#about" className="hover:text-[#E9A923] transition-colors">Quality & Safety Policy</a></li>
            </ul>
          </div>

          {/* Col 5: Contact & Offices */}
          <div className="space-y-3">
            <h4 className="font-outfit font-semibold text-white uppercase tracking-wider text-xs mb-4">
              Registered Office
            </h4>
            <div className="flex items-start gap-2 text-xs text-neutral-400">
              <MapPin className="w-4 h-4 text-[#E9A923] shrink-0 mt-0.5" />
              <span>{companyInfo.registered_office}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <Mail className="w-4 h-4 text-[#E9A923] shrink-0" />
              <a href={`mailto:${companyInfo.primary_email}`} className="hover:text-white transition-colors">
                {companyInfo.primary_email}
              </a>
            </div>
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <Phone className="w-4 h-4 text-[#E9A923] shrink-0" />
              <span>{companyInfo.primary_phone}</span>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div>
            © {new Date().getFullYear()} {companyInfo.company_name}. All rights reserved.
          </div>
          <div className="flex items-center gap-6">
            <button onClick={onOpenTerms} className="hover:text-neutral-300 transition-colors">
              Terms & Employment Regulations
            </button>
            <span aria-hidden="true">·</span>
            <span className="text-neutral-400 font-mono">OPC Reg. Solar EPC</span>
            <span aria-hidden="true">·</span>
            <button onClick={onOpenManagerAuth} className="text-neutral-400 hover:text-white transition-colors">
              Staff Access
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
