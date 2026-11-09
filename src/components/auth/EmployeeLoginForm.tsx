import React, { useState } from 'react';
import { X, User, Lock, ArrowRight, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { db } from '../../services/db';

interface EmployeeLoginFormProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
  onOpenRegistration?: () => void;
}

export const EmployeeLoginForm: React.FC<EmployeeLoginFormProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  onOpenRegistration
}) => {
  const [emailOrId, setEmailOrId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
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
      } else {
        setError(res.error || 'Invalid credentials. Please verify your employee ID/email and password.');
      }
    }, 400);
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
              <User className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#F6C65B]">
                Staff Self-Service
              </div>
              <h3 className="font-outfit font-bold text-lg text-white">
                Employee Portal Login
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

        {/* Security Sub-banner */}
        <div className="px-6 py-2.5 bg-[#FFF9EB] border-b border-[#E9A923]/30 text-[11px] text-[#20252B] flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-[#236B48] shrink-0" />
          <span className="font-medium">Confidential access for confirmed Flash Solar employees.</span>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-red-600 mt-1.5 shrink-0" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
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
              <p className="text-[10px] text-neutral-400 mt-1">
                Enter your company-issued email or employee badge ID.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-neutral-700">
                  Account Password
                </label>
                <span className="text-[10px] text-[#236B48] font-medium hover:underline cursor-pointer">
                  Forgot Password?
                </span>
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
              <p className="text-[10px] text-neutral-400 mt-1">
                Passwords are case-sensitive and end-to-end encrypted.
              </p>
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

          {/* Security Notice */}
          <div className="pt-3 border-t border-neutral-100 text-center">
            <p className="text-[11px] text-neutral-500 leading-relaxed">
              Protected by Flash Solar Identity & Access Management. Unauthorized access attempts are logged with system origin.
            </p>
          </div>

          {onOpenRegistration && (
            <div className="pt-1 text-center text-xs text-neutral-600">
              New employee joining the company?{' '}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRegistration();
                }}
                className="text-[#E9A923] font-bold hover:underline"
              >
                Submit Employee Registration
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
