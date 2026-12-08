import React, { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Send,
  CheckCircle2,
  MessageCircle,
  Linkedin,
  Facebook,
  Sun,
  ArrowRight,
  AlertCircle,
  Clock
} from 'lucide-react';
import { CompanyInformation, EmailNotificationStatus, LeadSegment } from '../../types';
import { FreeQuoteModal } from './FreeQuoteModal';
import { submitPublicEnquiry } from '../../services/analytics';

interface ContactSectionProps {
  companyInfo: CompanyInformation;
  onRequestQuote?: () => void;
  sourcePage?: string;
}

export const ContactSection: React.FC<ContactSectionProps> = ({
  companyInfo,
  onRequestQuote,
  sourcePage = '/contact'
}) => {
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);

  // Direct Contact Enquiry Form State
  const [contactForm, setContactForm] = useState({
    customerSegment: 'Commercial' as LeadSegment,
    customerName: '',
    email: '',
    phone: '',
    companyName: '',
    projectLocation: '',
    projectType: 'General Corporate Enquiry',
    message: ''
  });
  const [honeypot, setHoneypot] = useState('');
  const [formLoadedAt] = useState<number>(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSuccess, setContactSuccess] = useState<{
    leadId: string;
    emailStatus: EmailNotificationStatus;
    emailDetail: string;
  } | null>(null);

  const handleOpenQuote = () => {
    if (onRequestQuote) {
      onRequestQuote();
    } else {
      setQuoteModalOpen(true);
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setSubmitting(true);

    const result = await submitPublicEnquiry({
      enquiryType: 'contact',
      customerSegment: contactForm.customerSegment,
      customerName: contactForm.customerName,
      email: contactForm.email,
      phone: contactForm.phone,
      city: contactForm.projectLocation,
      companyName: contactForm.companyName,
      projectLocation: contactForm.projectLocation,
      projectType: contactForm.projectType,
      sourcePage,
      message: contactForm.message,
      website_url: honeypot,
      formLoadedAt
    });

    setSubmitting(false);

    if (!result.ok) {
      setContactError(result.error || 'Could not submit your enquiry. Please check your details and try again.');
      return;
    }

    setContactSuccess({
      leadId: result.lead?.id || '',
      emailStatus: result.emailNotificationStatus || 'pending_resend_config',
      emailDetail: result.emailNotificationDetail || ''
    });
    setContactForm({
      customerSegment: 'Commercial',
      customerName: '',
      email: '',
      phone: '',
      companyName: '',
      projectLocation: '',
      projectType: 'General Corporate Enquiry',
      message: ''
    });
    setHoneypot('');
  };

  const whatsappUrl = `https://wa.me/919548833701?text=Hello%20Flash%20Solar%20Team%2C%20I%20would%20like%20to%20inquire%20about%20an%20industrial%20solar%20EPC%20solution.`;

  return (
    <section id="contact" className="py-20 sm:py-24 bg-white dark:bg-[#0B0F17] border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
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
                      Official Corporate Mail · Projects Desk: projects@flashsolar.in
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

        {/* Direct Contact Enquiry Form */}
        <div className="bg-slate-50 dark:bg-[#131B2B] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-10 shadow-sm">
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#236B48] dark:text-[#E9A923]">
                Direct Project &amp; Corporate Enquiry
              </span>
              <h3 className="font-outfit font-extrabold text-2xl sm:text-3xl text-[#20252B] dark:text-slate-50">
                Send a Message to Our Engineering Desk
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 dark:text-slate-400">
                Have a question about EPC contracting, site surveys, O&amp;M services, or vendor partnerships? Submit your enquiry below.
              </p>
            </div>

            {contactSuccess ? (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#0F172A] border border-emerald-200 dark:border-emerald-800 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-outfit font-bold text-base text-[#20252B] dark:text-white">
                      Enquiry Recorded Successfully
                    </h4>
                    <p className="text-xs text-neutral-600 dark:text-slate-300 leading-relaxed">
                      Your message has been logged in the Flash Solar Manager Portal{contactSuccess.leadId ? ` under reference ${contactSuccess.leadId}` : ''}. Our project desk will contact you shortly.
                    </p>
                    {contactSuccess.emailStatus === 'sent' ? (
                      <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        Email notification sent to projects@flashsolar.in.
                      </p>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-[11px] text-amber-800 dark:text-amber-300">
                        <Clock className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Saved to database.{contactSuccess.emailDetail ? ` ${contactSuccess.emailDetail}` : ''}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => setContactSuccess(null)}
                    className="px-4 py-2 rounded-lg bg-[#20252B] dark:bg-[#E9A923] text-white dark:text-[#20252B] text-xs font-bold hover:opacity-90 transition-opacity"
                  >
                    Submit Another Enquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4 text-xs sm:text-sm">
                {/* Honeypot field */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="contact_website_url">Website</label>
                  <input
                    id="contact_website_url"
                    name="website_url"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {contactError && (
                  <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{contactError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-slate-300 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={contactForm.customerName}
                      onChange={(e) => setContactForm({ ...contactForm, customerName: e.target.value })}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 focus:border-[#E9A923] focus:outline-none text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-slate-300 mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      maxLength={254}
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      placeholder="name@company.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 focus:border-[#E9A923] focus:outline-none text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-slate-300 mb-1">Phone / WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      maxLength={32}
                      value={contactForm.phone}
                      onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 focus:border-[#E9A923] focus:outline-none text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-slate-300 mb-1">Company / Organization</label>
                    <input
                      type="text"
                      maxLength={160}
                      value={contactForm.companyName}
                      onChange={(e) => setContactForm({ ...contactForm, companyName: e.target.value })}
                      placeholder="Optional"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 focus:border-[#E9A923] focus:outline-none text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-slate-300 mb-1">City / Plant Location</label>
                    <input
                      type="text"
                      maxLength={160}
                      value={contactForm.projectLocation}
                      onChange={(e) => setContactForm({ ...contactForm, projectLocation: e.target.value })}
                      placeholder="e.g. Noida, Haridwar"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 focus:border-[#E9A923] focus:outline-none text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-slate-300 mb-1">Customer Segment</label>
                    <select
                      value={contactForm.customerSegment}
                      onChange={(e) => setContactForm({ ...contactForm, customerSegment: e.target.value as LeadSegment })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none text-xs"
                    >
                      <option value="Commercial">Commercial / Industrial</option>
                      <option value="Residential">Residential / Home Solar</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-slate-300 mb-1">Enquiry Category</label>
                    <select
                      value={contactForm.projectType}
                      onChange={(e) => setContactForm({ ...contactForm, projectType: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:border-[#E9A923] focus:outline-none text-xs"
                    >
                      <option value="General Corporate Enquiry">General Corporate Enquiry</option>
                      <option value="Industrial Rooftop EPC">Industrial Rooftop Solar EPC</option>
                      <option value="Ground-Mounted Solar Plant">Ground-Mounted Solar Plant</option>
                      <option value="Residential Rooftop Solar">Residential Rooftop Solar</option>
                      <option value="O&M / Annual Maintenance">O&amp;M &amp; Plant Performance Support</option>
                      <option value="Vendor / Supplier Partnership">Vendor / Material Supplier Partnership</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-slate-300 mb-1">Message / Requirement Details *</label>
                  <textarea
                    required
                    rows={4}
                    maxLength={2000}
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    placeholder="Briefly describe your project requirement, site location, or question..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 focus:border-[#E9A923] focus:outline-none text-xs resize-y"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                    Information submitted here is stored securely and reviewed only by authorized Flash Solar managers.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] disabled:opacity-60 shadow-sm transition-all flex items-center justify-center gap-2 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Submitting...' : 'Send Enquiry'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

      </div>

      {/* Free Quote Feasibility Modal */}
      <FreeQuoteModal
        isOpen={quoteModalOpen}
        onClose={() => setQuoteModalOpen(false)}
        sourcePage={sourcePage}
      />
    </section>
  );
};
