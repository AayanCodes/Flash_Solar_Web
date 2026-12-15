import React from 'react';
import { Mail, Phone, MapPin } from 'lucide-react';
import { CompanyInformation } from '../../types';

interface FooterProps {
  companyInfo: CompanyInformation;
  onOpenTerms: () => void;
  onOpenEmployeeAuth: () => void;
  onOpenManagerAuth: () => void;
  onSelectPublicPage?: (page: string) => void;
  onOpenQuoteModal?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  companyInfo,
  onOpenTerms,
  onOpenEmployeeAuth,
  onOpenManagerAuth,
  onSelectPublicPage,
  onOpenQuoteModal
}) => {
  const handleNav = (page: string) => {
    if (onSelectPublicPage) {
      onSelectPublicPage(page);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const phoneHref = `tel:${(companyInfo.primary_phone || '').replace(/[^+\d]/g, '')}`;
  const officeAddress = companyInfo.corporate_office || companyInfo.registered_office;

  const socialItems = [
    { label: 'LinkedIn', href: companyInfo.social_links?.linkedin || 'https://linkedin.com' },
    { label: 'YouTube', href: companyInfo.social_links?.youtube || 'https://youtube.com' },
    { label: 'Facebook', href: companyInfo.social_links?.facebook || 'https://facebook.com' },
    { label: 'WhatsApp', href: companyInfo.social_links?.whatsapp || 'https://wa.me/919876543210' }
  ];

  const navLinks = [
    { label: 'Home', page: 'home' },
    { label: 'About Us', page: 'about' },
    { label: 'Services', page: 'services' },
    { label: 'Clients', page: 'clients' },
    { label: 'Careers', page: 'careers' },
    { label: 'Contact', page: 'contact' }
  ];

  return (
    <footer className="bg-[#181D23] dark:bg-[#070B12] text-neutral-300 border-t border-white/10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-5 space-y-5">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className="flex items-center gap-3 text-left group focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E9A923] rounded-lg cursor-pointer"
            >
              <div className="h-10 w-10 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
                <img
                  src="/logo_emblem.png"
                  alt="Flash Solar Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <span className="font-outfit font-bold text-lg text-white tracking-tight block leading-tight group-hover:text-[#F6C65B] transition-colors">
                  Flash Solar
                </span>
                <span className="text-xs text-neutral-400 block">
                  Technology Projects (OPC) Pvt. Ltd.
                </span>
              </div>
            </button>

            <p className="text-sm text-neutral-400 leading-relaxed max-w-sm">
              Turnkey industrial and commercial solar EPC engineering, procurement, and commissioning across India.
            </p>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-neutral-400 pt-1">
              {socialItems.map((item, idx) => (
                <React.Fragment key={item.label}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#F6C65B] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9A923] rounded py-1"
                  >
                    {item.label}
                  </a>
                  {idx < socialItems.length - 1 && (
                    <span aria-hidden="true" className="text-neutral-600">·</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Company Links */}
          <div className="lg:col-span-2">
            <h3 className="font-outfit font-semibold text-sm text-white mb-4">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm text-neutral-400">
              {navLinks.map((link) => (
                <li key={link.page}>
                  <button
                    type="button"
                    onClick={() => handleNav(link.page)}
                    className="hover:text-[#F6C65B] transition-colors text-left cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9A923] rounded"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Portals & Governance */}
          <div className="lg:col-span-2">
            <h3 className="font-outfit font-semibold text-sm text-white mb-4">
              Quick Access
            </h3>
            <ul className="space-y-2.5 text-sm text-neutral-400">
              {onOpenQuoteModal && (
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenQuoteModal()}
                    className="text-[#F6C65B] hover:text-white font-medium transition-colors text-left cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9A923] rounded"
                  >
                    Request a Quote
                  </button>
                </li>
              )}
              <li>
                <button
                  type="button"
                  onClick={() => onOpenEmployeeAuth()}
                  className="hover:text-[#F6C65B] transition-colors text-left cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9A923] rounded"
                >
                  Employee Portal
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenManagerAuth()}
                  className="hover:text-[#F6C65B] transition-colors text-left cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9A923] rounded"
                >
                  Manager Login
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenTerms()}
                  className="hover:text-[#F6C65B] transition-colors text-left cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9A923] rounded"
                >
                  Terms &amp; Policy
                </button>
              </li>
            </ul>
          </div>

          {/* Contact Column */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-outfit font-semibold text-sm text-white">
              Contact
            </h3>
            <ul className="space-y-3 text-sm text-neutral-400">
              <li>
                <a
                  href={`mailto:${companyInfo.primary_email}`}
                  className="inline-flex items-center gap-2.5 hover:text-white transition-colors break-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9A923] rounded"
                >
                  <Mail className="w-4 h-4 text-[#E9A923] shrink-0" />
                  <span>{companyInfo.primary_email}</span>
                </a>
              </li>
              <li>
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-2.5 hover:text-white transition-colors tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E9A923] rounded"
                >
                  <Phone className="w-4 h-4 text-[#E9A923] shrink-0" />
                  <span>{companyInfo.primary_phone}</span>
                </a>
              </li>
              {officeAddress && (
                <li className="flex items-start gap-2.5 leading-relaxed">
                  <MapPin className="w-4 h-4 text-[#E9A923] shrink-0 mt-0.5" />
                  <span>{officeAddress}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Quiet Bottom Bar */}
        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-400">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} {companyInfo.company_name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 text-neutral-400">
            {companyInfo.total_installed_capacity && (
              <span>{companyInfo.total_installed_capacity} Installed</span>
            )}
            {companyInfo.total_installed_capacity && companyInfo.safety_record_hours && (
              <span aria-hidden="true" className="text-neutral-600">·</span>
            )}
            {companyInfo.safety_record_hours && (
              <span>{companyInfo.safety_record_hours}</span>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
};
