import React, { useState, useEffect } from 'react';
import { X, User, ArrowRight, Eye, EyeOff, KeyRound, CheckCircle2, ShieldCheck, Lock, Search } from 'lucide-react';
import { db } from '../../services/db';

interface EmployeeLoginFormProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
  onOpenRegistration?: () => void;
  initialMode?: 'login' | 'track' | 'forgot';
  initialTrackingCode?: string;
}

export const EmployeeLoginForm: React.FC<EmployeeLoginFormProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  onOpenRegistration,
  initialMode = 'login',
  initialTrackingCode = ''
}) => {
  const [mode, setMode] = useState<'login' | 'track' | 'forgot'>(initialMode);
  
  // Login State
  const [emailOrId, setEmailOrId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Application Tracking State
  const [trackingCode, setTrackingCode] = useState(initialTrackingCode);
  const [trackingError, setTrackingError] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);

  // Forgot Password State
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('849201');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      if (initialTrackingCode) {
        setTrackingCode(initialTrackingCode);
      }
    }
  }, [isOpen, initialMode, initialTrackingCode]);

  if (!isOpen) return null;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedInput = emailOrId.trim();
    if (!trimmedInput) {
      setError('Please enter your official employee email address or Employee ID.');
      return;
    }

    if (!password) {
      setError('Please enter your employee account password.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const res = db.loginEmployee(trimmedInput, password);
      setLoading(false);
      if (res.success) {
        onLoginSuccess();
        onClose();
        // Reset form
        setEmailOrId('');
        setPassword('');
        setShowPassword(false);
        setMode('login');
      } else {
        setError(res.error || 'Invalid credentials. Please verify your employee ID/email and password.');
      }
    }, 400);
  };

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTrackingError('');

    const trimmed = trackingCode.trim();
    if (!trimmed) {
      setTrackingError('Please enter your Application Tracking Code (e.g. APP-2026-101) or registered email.');
      return;
    }

    setTrackingLoading(true);
    setTimeout(() => {
      const res = db.trackApplication(trimmed);
      setTrackingLoading(false);
      if (res.success) {
        onLoginSuccess();
        onClose();
      } else {
        setTrackingError(res.error || `No application found matching "${trimmed}". Please check your code.`);
      }
    }, 400);
  };

  const handleVerifyIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    const trimmed = resetIdentifier.trim().toLowerCase();

    if (!trimmed) {
      setResetError('Please enter your registered Employee Email or Employee ID.');
      return;
    }

    const empExists = db.getEmployees().some(e => e.email.toLowerCase() === trimmed || e.employee_id.toLowerCase() === trimmed);
    const appExists = db.getJobApplications().some(a => a.email.toLowerCase() === trimmed || a.application_number.toLowerCase() === trimmed);

    if (!empExists && !appExists) {
      setResetError('No active employee record or job application found matching this email or ID.');
      return;
    }

    // Generate simulated security OTP
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(code);
    setOtpCode(code); // Pre-fill for instant seamless verification
    setForgotStep(2);
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');

    if (otpCode.trim() !== generatedOtp) {
      setResetError('Invalid security OTP code. Please enter the 6-digit verification code.');
      return;
    }

    if (!newPassword || newPassword.length < 4) {
      setResetError('New password must be at least 4 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setResetError('New password and confirm password do not match.');
      return;
    }

    setResetLoading(true);
    setTimeout(() => {
      const res = db.resetEmployeePassword(resetIdentifier, newPassword);
      setResetLoading(false);

      if (res.success) {
        setResetSuccessMsg(res.message || 'Password reset successfully! You can now log in.');
        setEmailOrId(resetIdentifier);
      } else {
        setResetError(res.error || 'Failed to reset password. Please try again.');
      }
    }, 450);
  };

  const resetForgotState = () => {
    setMode('login');
    setForgotStep(1);
    setResetIdentifier('');
    setOtpCode('');
    setNewPassword('');
    setConfirmPassword('');
    setResetSuccessMsg('');
    setResetError('');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div 
        className="relative bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-neutral-200 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-[#20252B] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E9A923] text-[#20252B] flex items-center justify-center shadow-sm">
              {mode === 'login' ? <User className="w-5 h-5 stroke-[2.2]" /> : mode === 'track' ? <Search className="w-5 h-5 stroke-[2.2]" /> : <KeyRound className="w-5 h-5 stroke-[2.2]" />}
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#F6C65B]">
                {mode === 'login' ? 'Staff Self-Service' : mode === 'track' ? 'Candidate Enrolment' : 'Password Recovery'}
              </div>
              <h3 className="font-outfit font-bold text-lg text-white">
                {mode === 'login' ? 'Employee Portal Login' : mode === 'track' ? 'Track Application Status' : 'Reset Account Password'}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-neutral-300 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Selector for Login vs Track */}
        {mode !== 'forgot' && (
          <div className="flex border-b border-neutral-200 bg-neutral-50 p-1">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 py-2.5 text-xs font-bold text-center rounded-lg transition-all cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#20252B] shadow-xs' : 'text-neutral-500 hover:text-neutral-900'
              }`}
            >
              Employee Login
            </button>
            <button
              type="button"
              onClick={() => { setMode('track'); setTrackingError(''); }}
              className={`flex-1 py-2.5 text-xs font-bold text-center rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                mode === 'track' ? 'bg-[#E9A923] text-[#20252B] shadow-xs' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              <Search className="w-3.5 h-3.5 text-[#20252B]" />
              <span>Track Application Code</span>
            </button>
          </div>
        )}

        {/* Form Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {mode === 'track' ? (
            /* TRACK APPLICATION VIEW */
            <>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Enter the <strong>Application Tracking Code</strong> (e.g. <code>APP-2026-101</code>) generated when you registered, or your registered Email Address to view your live review status, interview schedule, and HR approvals.
              </p>

              {trackingError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-600 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">{trackingError}</span>
                </div>
              )}

              <form onSubmit={handleTrackSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Application Tracking Code / Email *
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    placeholder="e.g. APP-2026-101 or candidate@email.com"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 focus:bg-white transition-all font-mono placeholder:font-sans font-bold text-[#20252B]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={trackingLoading}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-xl shadow-md transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                  >
                    {trackingLoading ? (
                      <span>Fetching Application Status...</span>
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        <span>Track Live Application Status</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </form>

              {onOpenRegistration && (
                <div className="pt-1 text-center text-xs text-neutral-600 border-t border-neutral-100">
                  Don't have an application code?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenRegistration();
                    }}
                    className="text-[#E9A923] font-bold hover:underline cursor-pointer"
                  >
                    Register Candidate Application
                  </button>
                </div>
              )}
            </>
          ) : mode === 'login' ? (
            /* STANDARD LOGIN VIEW */
            <>
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-600 mt-1.5 shrink-0" />
                  <span className="leading-relaxed">{error}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    Employee Email or ID
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      autoFocus
                      autoComplete="username"
                      value={emailOrId}
                      onChange={(e) => setEmailOrId(e.target.value)}
                      placeholder="e.g. employee@flashsolar.in or FSTP-EMP-101"
                      className="w-full pl-3.5 pr-3.5 py-2.5 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 focus:bg-white transition-all font-mono placeholder:font-sans"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-neutral-700">
                      Account Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setResetIdentifier(emailOrId);
                        setError('');
                      }}
                      className="text-[10px] text-[#236B48] font-bold hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your secure password"
                      className="w-full pl-3.5 pr-10 py-2.5 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 focus:bg-white transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 transition-colors p-0.5"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-xl shadow-md transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? (
                      <span>Authenticating Employee...</span>
                    ) : (
                      <>
                        <span>Sign In to Employee Portal</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </form>

              {onOpenRegistration && (
                <div className="pt-1 text-center text-xs text-neutral-600">
                  New employee joining the company?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenRegistration();
                    }}
                    className="text-[#E9A923] font-bold hover:underline cursor-pointer"
                  >
                    Submit Employee Registration
                  </button>
                </div>
              )}
            </>
          ) : (
            /* FORGOT PASSWORD RESET VIEW */
            <div className="space-y-4">
              {resetSuccessMsg ? (
                <div className="text-center py-4 space-y-4">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-[#236B48] flex items-center justify-center mx-auto shadow-inner">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-outfit font-bold text-base text-[#20252B]">
                      Password Reset Complete
                    </h4>
                    <p className="text-xs text-neutral-600 leading-relaxed max-w-xs mx-auto">
                      {resetSuccessMsg}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setResetSuccessMsg('');
                      setMode('login');
                    }}
                    className="w-full py-2.5 px-4 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-xl shadow transition-all cursor-pointer"
                  >
                    Return to Employee Login
                  </button>
                </div>
              ) : forgotStep === 1 ? (
                /* Step 1: Verify Identifier */
                <form onSubmit={handleVerifyIdentity} className="space-y-4">
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    Enter your official employee email address, Employee ID (e.g., <code>FSTP-EMP-101</code>), or Candidate Application Number to receive a security verification code.
                  </p>

                  {resetError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-600 mt-1.5 shrink-0" />
                      <span className="leading-relaxed">{resetError}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Employee Email / Badge ID / App No. *
                    </label>
                    <input
                      type="text"
                      required
                      autoFocus
                      value={resetIdentifier}
                      onChange={(e) => setResetIdentifier(e.target.value)}
                      placeholder="e.g. employee@flashsolar.in or FSTP-EMP-101"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 focus:bg-white font-mono placeholder:font-sans"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={resetForgotState}
                      className="px-3 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-900 cursor-pointer"
                    >
                      &larr; Back to Login
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 py-2.5 px-4 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-xl shadow-md transition-all cursor-pointer"
                    >
                      <span>Send Security Code</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              ) : (
                /* Step 2: OTP & Set New Password */
                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-[#236B48] flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>Security verification code generated for <strong>{resetIdentifier}</strong>.</span>
                  </div>

                  {resetError && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-600 mt-1.5 shrink-0" />
                      <span className="leading-relaxed">{resetError}</span>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-neutral-700">
                        Security Verification OTP (6-Digit) *
                      </label>
                      <span className="text-[10px] text-emerald-700 font-mono font-bold">
                        OTP: {generatedOtp}
                      </span>
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="6-digit security code"
                      className="w-full px-3.5 py-2.5 text-xs font-mono font-bold tracking-widest text-center rounded-xl border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      New Account Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={4}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 4 characters"
                        className="w-full pl-3.5 pr-10 py-2.5 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 focus:bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 p-0.5"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                      Confirm New Password *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={4}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 focus:bg-white"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setForgotStep(1)}
                      className="px-3 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-900 cursor-pointer"
                    >
                      &larr; Change Email/ID
                    </button>
                    <button
                      type="submit"
                      disabled={resetLoading}
                      className="inline-flex items-center gap-2 py-2.5 px-5 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-xl shadow-md transition-all disabled:opacity-60 cursor-pointer"
                    >
                      {resetLoading ? (
                        <span>Updating Password...</span>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Set New Password</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

