import React, { useState } from 'react';
import { X, Sun, CheckCircle2, ArrowRight, Zap, Building2, Phone, Mail, MapPin } from 'lucide-react';
import { db } from '../../services/db';

interface FreeQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const FreeQuoteModal: React.FC<FreeQuoteModalProps> = ({ isOpen, onClose }) => {
  const [formData, setFormData] = useState({
    companyName: '',
    contactPerson: '',
    phone: '',
    email: '',
    city: '',
    rooftopAreaSqFt: '25000',
    monthlyElectricityBill: '150000',
    mountingType: 'Industrial Metal Sheet Rooftop'
  });

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  // Real-time Solar Estimation calculations
  const area = parseFloat(formData.rooftopAreaSqFt) || 0;
  // Approx 100 sq ft per kWp in industrial rooftop setups
  const estimatedCapacityKWp = Math.max(10, Math.round(area / 100));
  const estimatedAnnualUnitsKWh = Math.round(estimatedCapacityKWp * 1400); // approx 1400 units/kWp/year
  const estimatedAnnualSavingsINR = Math.round(estimatedAnnualUnitsKWh * 8.5); // avg commercial tariff approx Rs 8.5/kWh

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      db.addWebsiteLead({
        companyName: formData.companyName,
        contactPerson: formData.contactPerson,
        phone: formData.phone,
        email: formData.email,
        city: formData.city || 'India',
        rooftopAreaSqFt: formData.rooftopAreaSqFt,
        monthlyElectricityBill: formData.monthlyElectricityBill,
        mountingType: formData.mountingType,
        estimatedCapacityKWp,
        estimatedAnnualSavingsINR,
        status: 'New Inquiry',
        notes: `Submitted feasibility quote request from web modal. Estimated Sizing: ${estimatedCapacityKWp} kWp.`
      });
      db.logVisitorActivity({
        ipAddress: '192.168.1.50',
        browser: typeof navigator !== 'undefined' && navigator.userAgent.includes('Firefox') ? 'Firefox' : 'Chrome 131',
        device: typeof navigator !== 'undefined' && /Mobi|Android/i.test(navigator.userAgent) ? 'Mobile Device' : 'Desktop Browser',
        entryPoint: typeof window !== 'undefined' ? window.location.href : 'flashsolar.in',
        actionType: 'Quotation Request',
        details: `Quote requested by ${formData.companyName} (${formData.contactPerson}) for ${estimatedCapacityKWp} kWp solar plant.`
      });
      setLoading(false);
      setSubmitted(true);
    }, 500);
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
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-neutral-300 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {submitted ? (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="font-outfit font-extrabold text-2xl text-[#1E293B] dark:text-slate-50">
                Quote Request Registered!
              </h4>
              <p className="text-sm text-neutral-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                Thank you, <strong className="dark:text-white">{formData.contactPerson || 'Sir/Madam'}</strong>. Our Senior Technical Project Engineer will connect with you at <strong className="dark:text-white">{formData.phone}</strong> with a detailed DPR and shadow analysis report within 2 business hours.
              </p>
              <div className="p-4 bg-neutral-50 dark:bg-[#1A2438] rounded-xl border border-neutral-200 dark:border-slate-700 text-xs text-neutral-700 dark:text-slate-300 text-left max-w-sm mx-auto space-y-1.5">
                <div>Estimated Feasible Capacity: <strong className="text-[#E9A923]">{estimatedCapacityKWp} kWp</strong></div>
                <div>Estimated Annual Generation: <strong className="text-neutral-800 dark:text-slate-100">{estimatedAnnualUnitsKWh.toLocaleString()} kWh Units</strong></div>
                <div>Projected Annual Electricity Savings: <strong className="text-emerald-700 dark:text-emerald-400 font-bold">₹{estimatedAnnualSavingsINR.toLocaleString()}</strong></div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  onClose();
                }}
                className="px-6 py-2.5 rounded-xl bg-[#E9A923] text-[#20252B] font-bold text-xs uppercase tracking-wider hover:bg-[#F6C65B] shadow-sm transition-all"
              >
                Close Window
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              
              {/* Dynamic Feasibility Estimate Badge */}
              <div className="p-4 rounded-xl bg-[#FFF9EB] dark:bg-[#E9A923]/10 border border-[#E9A923]/40 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Zap className="w-5 h-5 text-[#E9A923] shrink-0" />
                  <div>
                    <span className="font-bold text-[#1E293B] dark:text-slate-100 block">Instant Preliminary Sizing:</span>
                    <span className="text-[11px] text-neutral-600 dark:text-slate-300">Based on {formData.rooftopAreaSqFt} sq ft rooftop area</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono font-bold text-base text-[#E9A923]">~{estimatedCapacityKWp} kWp</span>
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 block font-semibold">Save ~₹{(estimatedAnnualSavingsINR / 100000).toFixed(1)}L / Yr</span>
                </div>
              </div>

              {/* Form Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Company / Industry Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.companyName}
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
                    value={formData.contactPerson}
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
                    value={formData.phone}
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
                    value={formData.email}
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
                    onChange={(e) => setFormData({ ...formData, monthlyElectricityBill: e.target.value })}
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 rounded-lg focus:border-[#E9A923] focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Plant Location / City</label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g. Haridwar, Bijnor"
                    className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 rounded-lg focus:border-[#E9A923] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-slate-300 mb-1">Installation / Shed Type</label>
                <select
                  value={formData.mountingType}
                  onChange={(e) => setFormData({ ...formData, mountingType: e.target.value })}
                  className="w-full px-3 py-2 border border-neutral-300 dark:border-slate-700 rounded-lg focus:border-[#E9A923] focus:outline-none bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100"
                >
                  <option value="Industrial Metal Sheet Rooftop">Industrial Metal Sheet Rooftop (Purlin Clamp)</option>
                  <option value="RCC Flat Concrete Rooftop">RCC Flat Concrete Rooftop (Ballasted / Piled)</option>
                  <option value="Ground-Mounted Solar Power Plant">Ground-Mounted Mega Solar Power Plant</option>
                  <option value="Solar Carport / EV Charging Shed">Industrial Solar Carport Shed</option>
                </select>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 rounded-xl font-bold text-xs uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] shadow-md transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <span>Processing Feasibility Sizing...</span>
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
