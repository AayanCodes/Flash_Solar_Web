import React from 'react';
import { Sun, Mail, Phone, MapPin, Shield, CheckCircle2, ArrowUpRight, MessageCircle, ExternalLink, Globe, Lock, User } from 'lucide-react';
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
          
          {/* Col 1 & 2: Company Brand, Owner Info & Social Links */}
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
                  (OPC) Private Limited · CIN: {companyInfo.cin || 'U35105UP2024OPC212070'}
                </span>
              </div>
            </div>
            
            <p className="text-neutral-400 max-w-md leading-relaxed text-xs sm:text-sm">
              Delivering reliable industrial solar EPC solutions through precision engineering, quality turnkey execution, and institutional safety standards across industrial hubs in India.
            </p>

            {/* Owner & Directors Quick Card */}
            <div className="p-3 bg-neutral-900/80 rounded-xl border border-neutral-800 text-xs space-y-1">
              <span className="text-[10px] text-[#E9A923] uppercase font-bold tracking-wider block">Leadership & Board</span>
              <div className="text-white font-medium">
                <strong>Shamsher Ali</strong> (Founder & Managing Director) · <strong>Aayan Malik</strong> (CTO)
              </div>
              <div className="text-[11px] text-neutral-400">
                Reg: {companyInfo.roc || 'RoC Kanpur (Uttar Pradesh)'} · One Person Company (OPC)
              </div>
            </div>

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

            {/* Social Media Links */}
            <div className="pt-2">
              <span className="text-xs font-semibold text-neutral-400 block mb-2">Connect With Us:</span>
              <div className="flex flex-wrap gap-2 text-xs">
                <a
                  href={companyInfo.social_links?.linkedin || 'https://linkedin.com'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-[#E9A923] hover:text-[#20252B] transition-colors text-neutral-300 font-medium"
                >
                  LinkedIn
                </a>
                <a
                  href={companyInfo.social_links?.twitter || 'https://x.com'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-[#E9A923] hover:text-[#20252B] transition-colors text-neutral-300 font-medium"
                >
                  Twitter/X
                </a>
                <a
                  href={companyInfo.social_links?.youtube || 'https://youtube.com'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-[#E9A923] hover:text-[#20252B] transition-colors text-neutral-300 font-medium"
                >
                  YouTube
                </a>
                <a
                  href={companyInfo.social_links?.facebook || 'https://facebook.com'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-[#E9A923] hover:text-[#20252B] transition-colors text-neutral-300 font-medium"
                >
                  Facebook
                </a>
                <a
                  href={companyInfo.social_links?.whatsapp || 'https://wa.me/919876543210'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded bg-emerald-950 text-emerald-300 hover:bg-emerald-900 border border-emerald-800 transition-colors font-medium flex items-center gap-1"
                >
                  <MessageCircle className="w-3 h-3 text-emerald-400" />
                  <span>WhatsApp</span>
                </a>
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
              Portals & Administration
            </h4>
            <div className="space-y-3 text-xs">
              <button 
                onClick={onOpenEmployeeAuth} 
                className="w-full text-left p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-[#E9A923] transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#E9A923]" />
                  <div>
                    <div className="text-white text-xs font-semibold">Employee Portal</div>
                    <div className="text-[10px] text-neutral-400">Staff Attendance & Payroll</div>
                  </div>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-white" />
              </button>

              <button 
                onClick={onOpenManagerAuth} 
                className="w-full text-left p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-[#E9A923] transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#E9A923]" />
                  <div>
                    <div className="text-white text-xs font-semibold">Manager ERP Console</div>
                    <div className="text-[10px] text-neutral-400">Management & Admin</div>
                  </div>
                </div>
                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#236B48]/30 text-[#8CE3B2] border border-[#236B48]">
                  Restricted
                </span>
              </button>

              <ul className="pt-2 space-y-2 text-neutral-400">
                <li><a href="#careers" className="hover:text-[#E9A923] transition-colors block">Current Job Openings</a></li>
                <li>
                  <button onClick={onOpenTerms} className="hover:text-[#E9A923] transition-colors text-left block">
                    Terms & Governance Policy
                  </button>
                </li>
                <li><a href="#about" className="hover:text-[#E9A923] transition-colors block">Quality & Safety Standards</a></li>
              </ul>
            </div>
          </div>

          {/* Col 5: Contact & Offices */}
          <div className="space-y-3">
            <h4 className="font-outfit font-semibold text-white uppercase tracking-wider text-xs mb-4">
              Offices & Contact
            </h4>
            
            <div className="text-xs space-y-1">
              <span className="text-[10px] uppercase font-bold text-[#E9A923] block">Registered Office</span>
              <div className="flex items-start gap-2 text-neutral-400">
                <MapPin className="w-4 h-4 text-[#E9A923] shrink-0 mt-0.5" />
                <span>{companyInfo.registered_office}</span>
              </div>
            </div>

            <div className="text-xs space-y-1 pt-2 border-t border-neutral-800">
              <span className="text-[10px] uppercase font-bold text-neutral-400 block">Corporate Office</span>
              <p className="text-neutral-400 text-xs pl-6">{companyInfo.corporate_office}</p>
            </div>

            <div className="text-xs space-y-1.5 pt-2 border-t border-neutral-800">
              <div className="flex items-center gap-2 text-neutral-400">
                <Mail className="w-4 h-4 text-[#E9A923] shrink-0" />
                <a href={`mailto:${companyInfo.primary_email}`} className="hover:text-white transition-colors">
                  {companyInfo.primary_email}
                </a>
              </div>
              <div className="flex items-center gap-2 text-neutral-400">
                <Phone className="w-4 h-4 text-[#E9A923] shrink-0" />
                <span>{companyInfo.primary_phone}</span>
              </div>
              <div className="flex items-center gap-2 text-neutral-400">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-mono">{companyInfo.mobile_phone || '+91 98765 43210'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div>
            © {new Date().getFullYear()} {companyInfo.company_name}. CIN: {companyInfo.cin || 'U35105UP2024OPC212070'}. All rights reserved.
          </div>
          <div className="flex items-center gap-6">
            <button onClick={onOpenTerms} className="hover:text-neutral-300 transition-colors">
              Terms & Employment Regulations
            </button>
            <span aria-hidden="true">·</span>
            <span className="text-neutral-400 font-mono">OPC Reg. Solar EPC</span>
            <span aria-hidden="true">·</span>
            <button 
              onClick={onOpenManagerAuth} 
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-900/90 border border-neutral-800 text-neutral-400 hover:text-[#E9A923] hover:border-[#E9A923]/40 transition-colors cursor-pointer"
              title="Authorized Corporate Management & ERP Console"
            >
              <Lock className="w-3 h-3 text-[#E9A923]" />
              <span>Manager Login</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
