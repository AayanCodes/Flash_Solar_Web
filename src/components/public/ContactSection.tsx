import React, { useState } from 'react';
import { Mail, Phone, MapPin, Send, CheckCircle2, Clock } from 'lucide-react';
import { CompanyInformation } from '../../types';

interface ContactSectionProps {
  companyInfo: CompanyInformation;
}

export const ContactSection: React.FC<ContactSectionProps> = ({ companyInfo }) => {
  const [formData, setFormData] = useState({
    fullName: '',
    company: '',
    email: '',
    phone: '',
    projectCapacity: '',
    message: ''
  });

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fullName || !formData.email || !formData.phone) return;

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 600);
  };

  return (
    <section id="contact" className="py-20 bg-[#FFF9EB]/60 border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          
          {/* Left Column: Office Details */}
          <div className="lg:col-span-5 space-y-8">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#236B48] mb-2">
                <span>Direct Inquiries</span>
                <span aria-hidden="true">·</span>
                <span>Commercial EPC</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold font-outfit text-[#20252B] tracking-tight">
                Let's Discuss Your Industrial Solar Project
              </h2>
              <p className="mt-3 text-base text-neutral-600 leading-relaxed">
                Connect directly with our senior engineering and business development team for a complimentary rooftop structural feasibility review or DPR consultation.
              </p>
            </div>

            <div className="space-y-6 pt-4 border-t border-neutral-200 text-sm">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-lg bg-white border border-neutral-200 text-[#E9A923] shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-outfit font-bold text-[#20252B]">Registered Office</h4>
                  <p className="text-xs text-neutral-600 mt-1">{companyInfo.registered_office}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-lg bg-white border border-neutral-200 text-[#E9A923] shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-outfit font-bold text-[#20252B]">Corporate Office</h4>
                  <p className="text-xs text-neutral-600 mt-1">{companyInfo.corporate_office}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-lg bg-white border border-neutral-200 text-[#E9A923] shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-outfit font-bold text-[#20252B]">Email Inquiries</h4>
                  <p className="text-xs text-neutral-600 mt-1">
                    Turnkey EPC: <a href={`mailto:${companyInfo.primary_email}`} className="text-[#20252B] font-medium hover:underline">{companyInfo.primary_email}</a>
                  </p>
                  <p className="text-xs text-neutral-600">
                    Careers & HR: <a href={`mailto:${companyInfo.careers_email}`} className="text-[#20252B] font-medium hover:underline">{companyInfo.careers_email}</a>
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-lg bg-white border border-neutral-200 text-[#E9A923] shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-outfit font-bold text-[#20252B]">Direct Desk</h4>
                  <p className="text-xs text-neutral-600 mt-1 font-mono">{companyInfo.primary_phone}</p>
                  <p className="text-[11px] text-neutral-400">Monday to Saturday: 09:00 - 18:30 IST</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Contact & Project Audit Form */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl border border-neutral-200 p-8 sm:p-10 shadow-sm">
              <h3 className="font-outfit font-bold text-2xl text-[#20252B] mb-2">
                Request Technical Proposal
              </h3>
              <p className="text-xs text-neutral-500 mb-6">
                Receive customized PVsyst generation calculations and commercial payback estimates within 48 hours.
              </p>

              {submitted ? (
                <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 text-[#236B48] flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="font-outfit font-bold text-lg text-emerald-950">
                    Inquiry Received Successfully
                  </h4>
                  <p className="text-xs text-emerald-800 max-w-md mx-auto">
                    Thank you, {formData.fullName}. A senior Solar EPC Solutions Engineer will review your facility requirements and contact you at {formData.phone || formData.email}.
                  </p>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setFormData({
                        fullName: '',
                        company: '',
                        email: '',
                        phone: '',
                        projectCapacity: '',
                        message: ''
                      });
                    }}
                    className="mt-3 px-4 py-2 text-xs font-semibold text-emerald-900 bg-white border border-emerald-300 rounded-lg hover:bg-emerald-100"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.fullName}
                        onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                        placeholder="e.g. Rajiv Malhotra"
                        className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-1 focus:ring-[#E9A923]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Company / Industrial Facility
                      </label>
                      <input
                        type="text"
                        value={formData.company}
                        onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                        placeholder="e.g. Auto Ancillaries Ltd."
                        className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-1 focus:ring-[#E9A923]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="corporate@company.com"
                        className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-1 focus:ring-[#E9A923]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-neutral-700 mb-1">
                        Contact Phone *
                      </label>
                      <input
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+91 98XXX XXXXX"
                        className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-1 focus:ring-[#E9A923]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Estimated Solar Project Capacity / Type
                    </label>
                    <select
                      value={formData.projectCapacity}
                      onChange={(e) => setFormData({ ...formData, projectCapacity: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-1 focus:ring-[#E9A923] bg-white"
                    >
                      <option value="">Select Estimated Capacity...</option>
                      <option value="100 kWp - 500 kWp (Factory Rooftop)">100 kWp - 500 kWp (Factory Rooftop)</option>
                      <option value="500 kWp - 1 MWp (Heavy Industrial Shed)">500 kWp - 1 MWp (Heavy Industrial Shed)</option>
                      <option value="1 MWp - 5 MWp (Turnkey Industrial Complex)">1 MWp - 5 MWp (Turnkey Industrial Complex)</option>
                      <option value="5 MWp+ (Ground-Mounted / Captive Solar Park)">5 MWp+ (Ground-Mounted / Captive Solar Park)</option>
                      <option value="Open Access / Third-Party Power Purchase">Open Access / Third-Party Power Purchase</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-700 mb-1">
                      Facility Location & Specific Inquiries
                    </label>
                    <textarea
                      rows={3}
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Specify your plant location, roof type (e.g., standing seam, tin sheet), and current monthly grid power consumption..."
                      className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-1 focus:ring-[#E9A923]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all"
                  >
                    {loading ? (
                      <span>Transmitting Inquiry...</span>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Submit EPC Technical Inquiry</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
