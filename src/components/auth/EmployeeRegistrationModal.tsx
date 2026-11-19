import React, { useState } from 'react';
import { X, UserPlus, CheckCircle2, ShieldCheck, ArrowRight, FileText, Upload, Briefcase, User, MapPin, Search } from 'lucide-react';
import { db } from '../../services/db';

interface EmployeeRegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenTerms: () => void;
  defaultPosition?: string;
  onRegistrationSuccess: (applicationNumber: string) => void;
}

const PREFERRED_POSITIONS = [
  'Solar Installation Technician',
  'Electrical Engineer',
  'Solar Design Engineer',
  'Site Supervisor',
  'Project Manager',
  'Business Development Executive',
  'Site Helper',
  'Office Administrator',
  'Other'
];

export const EmployeeRegistrationModal: React.FC<EmployeeRegistrationModalProps> = ({
  isOpen,
  onClose,
  onOpenTerms,
  defaultPosition,
  onRegistrationSuccess
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [submittedAppNumber, setSubmittedAppNumber] = useState<string | null>(null);

  // Form State
  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [dob, setDob] = useState('1998-05-15');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [currentAddress, setCurrentAddress] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');
  const [sameAddress, setSameAddress] = useState(true);

  // Professional
  const [qualification, setQualification] = useState('B.Tech / Diploma in Electrical / Mechanical / Civil');
  const [technicalSkills, setTechnicalSkills] = useState('');
  const [previousExperience, setPreviousExperience] = useState('');
  const [previousCompany, setPreviousCompany] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState(2);
  const [preferredPosition, setPreferredPosition] = useState(defaultPosition || 'Solar Installation Technician');
  const [expectedSalary, setExpectedSalary] = useState(35000);
  const [resumeFilename, setResumeFilename] = useState('Engineering_Resume.pdf');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !mobile || !email || !fatherName || !currentAddress) {
      setError('Please complete all personal and contact fields.');
      return;
    }
    setError('');
    setStep(2);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!termsAccepted) {
      setError('You must read and accept the Statutory Employment Regulations & Site Safety Standards.');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      try {
        const latestTerms = db.getLatestTerms();
        const newApp = db.createJobApplication({
          full_name: fullName.trim(),
          father_name: fatherName.trim(),
          dob,
          gender,
          phone: mobile.trim(),
          email: email.trim().toLowerCase(),
          current_address: currentAddress.trim(),
          permanent_address: (sameAddress ? currentAddress : permanentAddress).trim(),
          profile_photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          qualification,
          technical_skills: technicalSkills || 'Solar plant engineering and site erection skills',
          previous_experience: previousExperience || 'Industrial solar rooftop / ground mount projects',
          previous_company: previousCompany || 'Renewable Energy EPC',
          years_of_experience: Number(yearsOfExperience),
          preferred_position: preferredPosition,
          expected_salary: Number(expectedSalary),
          resume_url: `https://example.com/resumes/${email.replace(/[@.]/g, '_')}_cv.pdf`,
          resume_filename: resumeFilename,
          terms_accepted: true,
          terms_version_id: latestTerms.id
        });

        setIsSubmitting(false);
        setSubmittedAppNumber(newApp.application_number);
        onRegistrationSuccess(newApp.application_number);
      } catch (err: any) {
        setIsSubmitting(false);
        setError(err.message || 'Failed to submit application. Please check entered details.');
      }
    }, 400);
  };

  const handleResetAndClose = () => {
    setSubmittedAppNumber(null);
    setStep(1);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 dark:bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" onClick={handleResetAndClose}>
      <div 
        className="relative bg-white dark:bg-[#131B2B] rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-neutral-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-[#20252B] dark:bg-[#0B0F17] text-white flex items-center justify-between shrink-0 border-b border-transparent dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#E9A923] text-[#20252B] flex items-center justify-center font-bold">
              <UserPlus className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#F6C65B]">
                Official Talent Enrolment
              </div>
              <h3 className="font-outfit font-bold text-lg text-white">
                Flash Solar Employee Registration
              </h3>
            </div>
          </div>
          <button
            onClick={handleResetAndClose}
            className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Progress / Success View */}
        {!submittedAppNumber ? (
          <div className="px-6 py-3 bg-[#FFF9EB] dark:bg-[#E9A923]/10 border-b border-[#E9A923]/30 flex items-center justify-between text-xs text-neutral-700 dark:text-slate-300">
            <div className="flex items-center gap-4">
              <div className={`flex items-center gap-1.5 font-semibold ${step === 1 ? 'text-[#20252B] dark:text-slate-50' : 'text-neutral-500 dark:text-slate-400'}`}>
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${step === 1 ? 'bg-[#E9A923] text-[#20252B]' : 'bg-neutral-200 dark:bg-slate-700 dark:text-slate-300'}`}>1</span>
                <span>Personal & Contact</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-neutral-400 dark:text-slate-500" />
              <div className={`flex items-center gap-1.5 font-semibold ${step === 2 ? 'text-[#20252B] dark:text-slate-50' : 'text-neutral-500 dark:text-slate-400'}`}>
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${step === 2 ? 'bg-[#E9A923] text-[#20252B]' : 'bg-neutral-200 dark:bg-slate-700 dark:text-slate-300'}`}>2</span>
                <span>Professional & Position</span>
              </div>
            </div>
            <span className="text-[11px] font-medium text-[#236B48] dark:text-emerald-400">Verified EPC Staff Database</span>
          </div>
        ) : null}

        {/* Modal Body */}
        <div className="p-6 sm:p-8 overflow-y-auto flex-1">
          {error && (
            <div className="mb-5 p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs rounded-lg flex items-center gap-2">
              <span>{error}</span>
            </div>
          )}

          {submittedAppNumber ? (
            /* Success confirmation screen */
            <div className="text-center py-6 space-y-5">
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-emerald-950/70 text-[#236B48] dark:text-emerald-400 flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-8 h-8 stroke-[2.2]" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#236B48] dark:text-emerald-400">Application Submitted Successfully</span>
                <h3 className="text-2xl font-outfit font-extrabold text-[#20252B] dark:text-slate-50 mt-1">
                  Welcome to Flash Solar Technical Pipeline
                </h3>
                <p className="text-xs text-neutral-600 dark:text-slate-400 max-w-md mx-auto mt-2">
                  Your credentials and technical profile have been recorded in the company HRMS database. Track your progress or log in using your registered application number.
                </p>
              </div>

              <div className="p-4 bg-[#FFF9EB] dark:bg-[#E9A923]/10 border border-[#E9A923]/40 rounded-xl max-w-sm mx-auto text-left">
                <div className="text-[11px] uppercase tracking-wider text-neutral-500 dark:text-slate-400 font-semibold">Your Application Tracking ID</div>
                <div className="text-2xl font-mono font-bold text-[#20252B] dark:text-slate-50 mt-0.5">{submittedAppNumber}</div>
                <div className="text-xs text-neutral-600 dark:text-slate-300 mt-2 pt-2 border-t border-[#E9A923]/30">
                  Registered Name: <strong className="text-neutral-900 dark:text-slate-100">{fullName}</strong><br />
                  Position: <strong className="text-neutral-900 dark:text-slate-100">{preferredPosition}</strong><br />
                  Status: <span className="text-[#E9A923] font-bold">Submitted (Under Review)</span>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const code = submittedAppNumber;
                    handleResetAndClose();
                    onRegistrationSuccess(code);
                  }}
                  className="px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Search className="w-4 h-4 text-[#20252B]" />
                  <span>Track Live Application Status Now</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="px-5 py-2.5 text-xs font-semibold text-neutral-600 dark:text-slate-300 hover:text-neutral-900 dark:hover:text-white border border-neutral-300 dark:border-slate-700 hover:bg-neutral-50 dark:hover:bg-slate-800 rounded-lg transition-all cursor-pointer"
                >
                  Return to Homepage
                </button>
              </div>
            </div>
          ) : step === 1 ? (
            /* Step 1: Personal & Contact Details */
            <form onSubmit={handleNext} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Candidate Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ramesh Chandra Verma"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#E9A923]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Father's Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fatherName}
                    onChange={(e) => setFatherName(e.target.value)}
                    placeholder="e.g. Shri Anand Verma"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#E9A923]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Date of Birth *
                  </label>
                  <input
                    type="date"
                    required
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-[#E9A923]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Gender *
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-[#E9A923]"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98123 45678"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#E9A923]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Official / Personal Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="candidate@example.com"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#E9A923]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                  Current Residential Address *
                </label>
                <textarea
                  required
                  rows={2}
                  value={currentAddress}
                  onChange={(e) => setCurrentAddress(e.target.value)}
                  placeholder="Plot/Flat, Street, Sector/Area, City, State, PIN"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#E9A923]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="sameAddress"
                  checked={sameAddress}
                  onChange={(e) => setSameAddress(e.target.checked)}
                  className="rounded text-[#E9A923] focus:ring-[#E9A923] dark:bg-[#1A2438] dark:border-slate-700"
                />
                <label htmlFor="sameAddress" className="text-xs text-neutral-600 dark:text-slate-400 cursor-pointer">
                  Permanent address is the same as current address
                </label>
              </div>

              {!sameAddress && (
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Permanent Hometown Address *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={permanentAddress}
                    onChange={(e) => setPermanentAddress(e.target.value)}
                    placeholder="Native village/town address as per Aadhaar card"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#E9A923]"
                  />
                </div>
              )}

              <div className="pt-4 border-t border-neutral-100 dark:border-slate-800 flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all cursor-pointer"
                >
                  <span>Continue to Professional Details</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          ) : (
            /* Step 2: Professional & Position Details */
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Highest Educational Qualification *
                  </label>
                  <input
                    type="text"
                    required
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    placeholder="e.g. B.Tech / Diploma / ITI Electrician"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#E9A923]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Preferred Job Position *
                  </label>
                  <select
                    value={preferredPosition}
                    onChange={(e) => setPreferredPosition(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-[#E9A923] font-medium"
                  >
                    {PREFERRED_POSITIONS.map(pos => (
                      <option key={pos} value={pos}>{pos}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Previous Employer / Company
                  </label>
                  <input
                    type="text"
                    value={previousCompany}
                    onChange={(e) => setPreviousCompany(e.target.value)}
                    placeholder="e.g. Sterling & Wilson / CleanMax Solar"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#E9A923]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Total Work Experience (Years)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="40"
                    value={yearsOfExperience}
                    onChange={(e) => setYearsOfExperience(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-[#E9A923]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Key Technical Skills & Certifications
                  </label>
                  <input
                    type="text"
                    value={technicalSkills}
                    onChange={(e) => setTechnicalSkills(e.target.value)}
                    placeholder="e.g. PVsyst, HT Switchyards, 33kV terminations, Solar MMS Purlin Clamping, AutoCAD SLD"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#E9A923]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Expected Monthly Gross Salary (₹)
                  </label>
                  <input
                    type="number"
                    step="1000"
                    min="15000"
                    value={expectedSalary}
                    onChange={(e) => setExpectedSalary(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 focus:outline-none focus:border-[#E9A923]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                    Attach Curriculum Vitae / Resume
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={resumeFilename}
                      onChange={(e) => setResumeFilename(e.target.value)}
                      placeholder="Candidate_Resume.pdf"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#E9A923]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-slate-300 mb-1">
                  Brief Summary of Solar / Engineering Experience
                </label>
                <textarea
                  rows={2}
                  value={previousExperience}
                  onChange={(e) => setPreviousExperience(e.target.value)}
                  placeholder="Mention key mw/kwp projects, rooftop types handled, or software proficiency"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-neutral-300 dark:border-slate-700 bg-white dark:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#E9A923]"
                />
              </div>

              {/* Statutory Terms & Conditions Acceptance */}
              <div className="p-4 bg-[#FFF9EB] dark:bg-[#E9A923]/10 rounded-xl border border-[#E9A923]/40 space-y-2">
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="termsAccept"
                    required
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-0.5 rounded text-[#E9A923] focus:ring-[#E9A923] dark:bg-[#1A2438] dark:border-slate-700"
                  />
                  <label htmlFor="termsAccept" className="text-xs text-neutral-800 dark:text-slate-200 leading-relaxed cursor-pointer">
                    I hereby declare that all information submitted is true and verifiable. I have read and agree to comply with the{' '}
                    <button
                      type="button"
                      onClick={onOpenTerms}
                      className="text-[#20252B] dark:text-[#F6C65B] font-bold underline hover:text-[#236B48] dark:hover:text-[#E9A923] cursor-pointer"
                    >
                      Flash Solar Statutory Employment Regulations & Site Safety Standards (v2.0)
                    </button>.
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-100 dark:border-slate-800 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-slate-100 cursor-pointer"
                >
                  &larr; Back to Personal
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? (
                    <span>Submitting Application...</span>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#20252B]" />
                      <span>Submit Official Application</span>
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
