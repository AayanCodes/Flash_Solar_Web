import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send, CheckCircle2, MessageCircle, ExternalLink, Linkedin, Facebook, Sun, ArrowRight } from 'lucide-react';
import { CompanyInformation } from '../../types';
import { FreeQuoteModal } from './FreeQuoteModal';

interface ContactSectionProps {
  companyInfo: CompanyInformation;
  onRequestQuote?: () => void;
}

export const ContactSection: React.FC<ContactSectionProps> = ({ companyInfo, onRequestQuote }) => {
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

  const handleOpenQuote = () => {
    if (onRequestQuote) {
      onRequestQuote();
    } else {
      setQuoteModalOpen(true);
    }
  };

  const whatsappUrl = `https://wa.me/919548833701?text=Hello%20Flash%20Solar%20Team%2C%20I%20would%20like%20to%20inquire%20about%20an%20industrial%20solar%20EPC%20solution.`;

  return (
    <section id="contact" className="py-20 sm:py-24 bg-white dark:bg-[#0B0F17] border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Architectural Solar Grid Card (Themed in Flash Solar Dark Industrial Gold & Charcoal) */}
        <div 
          className="relative rounded-3xl overflow-hidden p-8 sm:p-12 lg:p-14 shadow-2xl border border-[#E9A923]/30"
          style={{
            backgroundColor: '#20252B',
            backgroundImage: `
              linear-gradient(to right, rgba(233, 169, 35, 0.08) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(233, 169, 35, 0.08) 1px, transparent 1px)
            `,
            backgroundSize: '32px 32px'
          }}
        >
          {/* Subtle Ambient Sunlight Glow */}
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#E9A923]/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-[#236B48]/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            
            {/* Left Column: Headlines & Official Corporate Contact */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Badge */}
              <div>
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#E9A923] text-[#20252B] font-bold text-xs shadow-sm uppercase tracking-wider">
                  <Sun className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Get in Touch</span>
                </span>
              </div>

              {/* Headline */}
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-outfit text-white tracking-tight leading-[1.12]">
                Let's power your <br />
                <span className="text-[#E9A923]">next industrial project.</span>
              </h2>

              {/* Subtitle */}
              <p className="text-sm sm:text-base text-neutral-300 max-w-lg leading-relaxed">
                Talk to our senior engineering desk for a complimentary industrial rooftop structural survey, PVsyst DPR, or a turnkey quote for your facility.
              </p>

              {/* Contact Items (with Solar Gold squircle icons) */}
              <div className="space-y-4 pt-2">
                
                {/* 1. Registered Office */}
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-[#E9A923] text-[#20252B] flex items-center justify-center shrink-0 shadow-md">
                    <MapPin className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <h4 className="font-outfit font-bold text-sm text-white">
                      Registered Office & Works
                    </h4>
                    <p className="text-xs text-neutral-300 leading-snug mt-0.5">
                      {companyInfo.registered_office || 'Jagdishpur Urf Bajopur, Najibabad, Bijnor 246763, Uttar Pradesh, India'}
                    </p>
                  </div>
                </div>

                {/* 2. Direct Phone */}
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-[#E9A923] text-[#20252B] flex items-center justify-center shrink-0 shadow-md">
                    <Phone className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <a 
                      href={`tel:${(companyInfo.primary_phone || '+91-9548833701').replace(/\s+/g, '')}`}
                      className="font-outfit font-bold text-sm text-white hover:text-[#E9A923] transition-colors font-mono"
                    >
                      {companyInfo.primary_phone || '+91-9548833701'}
                    </a>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      Managing Director: Shamsher Ali
                    </p>
                  </div>
                </div>

                {/* 3. Official Email */}
                <div className="flex items-start gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-[#E9A923] text-[#20252B] flex items-center justify-center shrink-0 shadow-md">
                    <Mail className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <a 
                      href={`mailto:${companyInfo.primary_email || 'alishamsher1975@gmail.com'}`}
                      className="font-outfit font-bold text-sm text-white hover:text-[#E9A923] transition-colors"
                    >
                      {companyInfo.primary_email || 'alishamsher1975@gmail.com'}
                    </a>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      Official Corporate Mail
                    </p>
                  </div>
                </div>

              </div>
            </div>

            {/* Right Column: Connect with us (Frosted Glass Panel with Flash Solar Styling) */}
            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 sm:p-8 shadow-2xl border border-white/15 space-y-5">
                
                <h3 className="font-outfit font-bold text-white text-base">
                  Connect with us
                </h3>

                {/* 2x2 Grid */}
                <div className="grid grid-cols-2 gap-3.5">
                  
                  {/* WhatsApp */}
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-xl bg-white dark:bg-[#131B2B] border border-transparent dark:border-slate-700/80 hover:border-[#E9A923] hover:shadow-lg transition-all flex items-center gap-3 group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-[#25D366] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                      <MessageCircle className="w-5 h-5 fill-current" />
                    </div>
                    <div>
                      <strong className="block text-xs font-bold text-[#20252B] dark:text-slate-100 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                        WhatsApp
                      </strong>
                      <span className="text-[11px] text-neutral-500 dark:text-slate-400 block">
                        Chat now
                      </span>
                    </div>
                  </a>

                  {/* LinkedIn */}
                  <a
                    href="https://www.linkedin.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-xl bg-white dark:bg-[#131B2B] border border-transparent dark:border-slate-700/80 hover:border-[#E9A923] hover:shadow-lg transition-all flex items-center gap-3 group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/70 text-[#0A66C2] dark:text-sky-400 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                      <Linkedin className="w-4 h-4 fill-current" />
                    </div>
                    <div>
                      <strong className="block text-xs font-bold text-[#20252B] dark:text-slate-100 group-hover:text-blue-700 dark:group-hover:text-sky-400 transition-colors">
                        LinkedIn
                      </strong>
                      <span className="text-[11px] text-neutral-500 dark:text-slate-400 block">
                        Follow us
                      </span>
                    </div>
                  </a>

                  {/* Facebook */}
                  <a
                    href="https://www.facebook.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3.5 rounded-xl bg-white dark:bg-[#131B2B] border border-transparent dark:border-slate-700/80 hover:border-[#E9A923] hover:shadow-lg transition-all flex items-center gap-3 group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-[#1877F2] dark:text-indigo-400 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                      <Facebook className="w-4 h-4 fill-current" />
                    </div>
                    <div>
                      <strong className="block text-xs font-bold text-[#20252B] dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-400 transition-colors">
                        Facebook
                      </strong>
                      <span className="text-[11px] text-neutral-500 dark:text-slate-400 block">
                        Like page
                      </span>
                    </div>
                  </a>

                  {/* Email */}
                  <a
                    href={`mailto:${companyInfo.primary_email || 'alishamsher1975@gmail.com'}`}
                    className="p-3.5 rounded-xl bg-white dark:bg-[#131B2B] border border-transparent dark:border-slate-700/80 hover:border-[#E9A923] hover:shadow-lg transition-all flex items-center gap-3 group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/70 text-[#E9A923] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <strong className="block text-xs font-bold text-[#20252B] dark:text-slate-100 group-hover:text-[#E9A923] transition-colors">
                        Email
                      </strong>
                      <span className="text-[11px] text-neutral-500 dark:text-slate-400 block">
                        Send message
                      </span>
                    </div>
                  </a>

                </div>

                {/* Primary CTA: Request a Free Quote (Solar Gold Primary Theme) */}
                <button
                  type="button"
                  onClick={handleOpenQuote}
                  className="w-full py-3.5 px-5 rounded-xl font-bold text-xs sm:text-sm uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] shadow-md hover:shadow-lg transition-all active:scale-[0.99] text-center flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-[#E9A923]/50"
                >
                  <span>Request a Free Quote</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

              </div>
            </div>

          </div>
        </div>

      </div>

      {/* Free Quote Feasibility Modal */}
      <FreeQuoteModal
        isOpen={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
      />
    </section>
  );
};
