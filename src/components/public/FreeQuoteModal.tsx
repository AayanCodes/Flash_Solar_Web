import React, { useEffect, useRef, useState } from 'react';
import { X, Sun, CheckCircle2, ArrowRight, AlertCircle, Clock } from 'lucide-react';
import { submitPublicEnquiry, visitorAnalytics } from '../../services/analytics';
import { EmailNotificationStatus, LeadSegment } from '../../types';

interface FreeQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  sourcePage?: string;
}

export const FreeQuoteModal: React.FC<FreeQuoteModalProps> = ({ isOpen, onClose, sourcePage = '/' }) => {
  const [formData, setFormData] = useState({
    customerSegment: 'Commercial' as LeadSegment,
    companyName: '',
    contactPerson: '',
    phone: '',
    email: '',
    city: '',
    rooftopAreaSqFt: '25000',
    monthlyElectricityBill: '150000',
    mountingType: 'Industrial Metal Sheet Rooftop',
    notes: ''
  });
  const [honeypot, setHoneypot] = useState('');
  const [formLoadedAt, setFormLoadedAt] = useState<number>(Date.now());
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [registeredLeadId, setRegisteredLeadId] = useState<string>('');
  const [emailStatus, setEmailStatus] = useState<EmailNotificationStatus>('pending_resend_config');
  const [emailDetail, setEmailDetail] = useState<string>('');
  const formStartTrackedRef = useRef(false);

  useEffect(() => {
    if (isOpen) {
      setFormLoadedAt(Date.now());
      setErrorMsg(null);
      formStartTrackedRef.current = false;
      visitorAnalytics.trackEvent('quote_modal_open', '/quote-modal', 'Opened Free Solar Feasibility Quote modal');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const markFormStarted = () => {
    if (!formStartTrackedRef.current) {
      formStartTrackedRef.current = true;
      visitorAnalytics.trackEvent('quote_form_start', '/quote-modal', 'Visitor started filling Free Quote form');
    }
  };

  // Real-time Solar Estimation calculations
  const area = parseFloat(formData.rooftopAreaSqFt) || 0;
  // Approx 100 sq ft per kWp in industrial rooftop setups
  const estimatedCapacityKWp = Math.max(10, Math.round(area / 100));
  const estimatedAnnualUnitsKWh = Math.round(estimatedCapacityKWp * 1400);
  const estimatedAnnualSavingsINR = Math.round(estimatedAnnualUnitsKWh * 8.5);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    const summaryMessage = [
      `Rooftop Area: ${formData.rooftopAreaSqFt || 'N/A'} sq ft`,
      `Avg Monthly Bill: ₹${formData.monthlyElectricityBill || 'N/A'}`,
      `Est. Annual Savings: ₹${estimatedAnnualSavingsINR.toLocaleString()}`,
      formData.notes.trim() ? `Notes: ${formData.notes.trim()}` : ''
    ]
      .filter(Boolean)
      .join(' | ');

    const result = await submitPublicEnquiry({
      enquiryType: 'quote',
      customerSegment: formData.customerSegment,
      customerName: formData.contactPerson,
      email: formData.email,
      phone: formData.phone,
      city: formData.city,
      companyName: formData.companyName,
      projectLocation: formData.city,
      projectType: formData.mountingType,
      requiredCapacity: `~${estimatedCapacityKWp} kWp`,
      sourcePage,
      message: summaryMessage,
      website_url: honeypot,
      formLoadedAt
    });

    setLoading(false);

    if (!result.ok) {
      setErrorMsg(result.error || 'Unable to submit your quote request. Please verify your details and try again.');
      return;
    }

    setRegisteredLeadId(result.lead?.id || '');
    setEmailStatus(result.emailNotificationStatus || 'pending_resend_config');
    setEmailDetail(result.emailNotificationDetail || '');
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setErrorMsg(null);
    setRegisteredLeadId('');
    setHoneypot('');
    setFormData({
      customerSegment: 'Commercial',
      companyName: '',
      contactPerson: '',
      phone: '',
      email: '',
      city: '',
      rooftopAreaSqFt: '25000',
      monthlyElectricityBill: '150000',
      mountingType: 'Industrial Metal Sheet Rooftop',
      notes: ''
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="relative bg-white dark:bg-[#131B2B] rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-neutral-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-[#20252B] dark:bg-[#0B0F17] text-white flex items-center justify-between border-b border-transparent dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E9A923] text-white flex items-center justify-center shadow-sm">
              <Sun className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <h3 className="font-outfit font-bold text-lg text-white">
                Request a Free Solar Feasibility Quote
              </h3>
              <p className="text-xs text-neutral-400">
                Flash Solar Technology Projects Private Limited (OPC)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quote modal"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-neutral-300 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {submitted ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="font-outfit font-extrabold text-2xl text-[#1E293B] dark:text-slate-50">
                Quote Request Registered!
              </h4>
              <p className="text-sm text-neutral-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                Thank you, <strong className="dark:text-white">{formData.contactPerson || 'Sir/Madam'}</strong>. Your enquiry has been saved securely in our engineering desk database. Our team will reach out at <strong className="dark:text-white">{formData.phone}</strong>.
              </p>

              <div className="p-4 bg-neutral-50 dark:bg-[#1A2438] rounded-xl border border-neutral-200 dark:border-slate-700 text-xs text-neutral-700 dark:text-slate-300 text-left max-w-sm mx-auto space-y-1.5">
                {registeredLeadId && (
                  <div className="pb-1.5 mb-1.5 border-b border-neutral-200 dark:border-slate-700 flex items-center justify-between">
                    <span>Reference ID:</span>
                    <strong className="font-mono text-[#20252B] dark:text-white">{registeredLeadId}</strong>
                  </div>
                )}
                <div>Estimated Feasible Capacity: <strong className="text-[#E9A923]">{estimatedCapacityKWp} kWp</strong></div>
                <div>Estimated Annual Generation: <strong className="text-neutral-800 dark:text-slate-100">{estimatedAnnualUnitsKWh.toLocaleString()} kWh Units</strong></div>
                <div>Projected Annual Electricity Savings: <strong className="text-emerald-700 dark:text-emerald-400 font-bold">₹{estimatedAnnualSavingsINR.toLocaleString()}</strong></div>
              </div>

              {emailStatus === 'sent' ? (
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                  Notification dispatched to projects@flashsolar.in.
                </p>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-[11px] text-amber-800 dark:text-amber-300 max-w-md mx-auto">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Saved to Manager Portal leads queue.{emailDetail ? ` (${emailDetail})` : ''}
                  </span>
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-6 py-2.5 rounded-xl bg-[#E9A923] text-[#20252B] font-bold text-xs uppercase tracking-wider hover:bg-[#F6C65B] shadow-sm transition-all"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Honeypot field for bot filtering (hidden from real visitors) */}
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="quote_website_url">Website URL</label>
                <input
                  id="quote_website_url"
                  name="website_url"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Form Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Company / Industry Name *</label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={formData.companyName}
                    onFocus={markFormStarted}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    placeholder="e.g. Apex Industrial Polymers"
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:border-[#E9A923] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Contact Person Name *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={formData.contactPerson}
                    onFocus={markFormStarted}
                    onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                    placeholder="e.g. Rajesh Mehra"
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:border-[#E9A923] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Mobile / WhatsApp Number *</label>
                  <input
                    type="tel"
                    required
                    maxLength={32}
                    value={formData.phone}
                    onFocus={markFormStarted}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:border-[#E9A923] focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Corporate Email Address *</label>
                  <input
                    type="email"
                    required
                    maxLength={254}
                    value={formData.email}
                    onFocus={markFormStarted}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="procurement@company.com"
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:border-[#E9A923] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Approx. Rooftop Area (Sq Ft)</label>
                  <input
                    type="number"
                    step="500"
                    value={formData.rooftopAreaSqFt}
                    onFocus={markFormStarted}
                    onChange={(e) => setFormData({ ...formData, rooftopAreaSqFt: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:border-[#E9A923] focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Avg Monthly Bill (₹)</label>
                  <input
                    type="number"
                    step="1000"
                    value={formData.monthlyElectricityBill}
                    onFocus={markFormStarted}
                    onChange={(e) => setFormData({ ...formData, monthlyElectricityBill: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:border-[#E9A923] focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Plant Location / City</label>
                  <input
                    type="text"
                    maxLength={160}
                    value={formData.city}
                    onFocus={markFormStarted}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g. Haridwar, Bijnor"
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:border-[#E9A923] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Property Segment *</label>
                  <select
                    value={formData.customerSegment}
                    onFocus={markFormStarted}
                    onChange={(e) => setFormData({ ...formData, customerSegment: e.target.value as LeadSegment })}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded-lg focus:border-[#E9A923] focus:outline-none bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100"
                  >
                    <option value="Commercial">Commercial / Industrial</option>
                    <option value="Residential">Residential / Home Solar</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Installation / Shed Type</label>
                  <select
                    value={formData.mountingType}
                    onFocus={markFormStarted}
                    onChange={(e) => setFormData({ ...formData, mountingType: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded-lg focus:border-[#E9A923] focus:outline-none bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100"
                  >
                    <option value="Industrial Metal Sheet Rooftop">Industrial Metal Sheet Rooftop (Purlin Clamp)</option>
                    <option value="RCC Flat Concrete Rooftop">RCC Flat Concrete Rooftop (Ballasted / Piled)</option>
                    <option value="Ground-Mounted Solar Power Plant">Ground-Mounted Mega Solar Power Plant</option>
                    <option value="Solar Carport / EV Charging Shed">Industrial Solar Carport Shed</option>
                    <option value="Residential Rooftop Solar">Residential Rooftop Solar System</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Additional Project Notes (Optional)</label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={formData.notes}
                  onFocus={markFormStarted}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Share sanctioned load, preferred commissioning timeline, or net-metering requirements..."
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:border-[#E9A923] focus:outline-none resize-none"
                />
              </div>

              <p className="text-[11px] text-neutral-500 dark:text-slate-400">
                Your contact details are used solely to prepare your solar feasibility quote and are accessible only to authorized Flash Solar managers.
              </p>

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-xl font-bold text-xs uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] disabled:opacity-60 shadow-md transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <span>Submitting Quote Request...</span>
                  ) : (
                    <>
                      <span>Submit Request For Feasibility DPR & Quote</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

            </form>
          )}
        </div>
      </div>
    </div>
  );
};
