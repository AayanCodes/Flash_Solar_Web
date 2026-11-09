import React, { useState } from 'react';
import { X, Shield, Lock, ArrowRight, AlertTriangle, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { db } from '../../services/db';

interface ManagerLoginFormProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
  initialEmail?: string;
}

export const ManagerLoginForm: React.FC<ManagerLoginFormProps> = ({
  isOpen,
  onClose,
  onLoginSuccess
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please provide your authorized managerial email address.');
      return;
    }

    if (!password) {
      setError('Please provide your administrative security password.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const res = db.loginManager(trimmedEmail, password);
      setLoading(false);
      if (res.success) {
        onLoginSuccess();
        onClose();
        // Reset form
        setEmail('');
        setPassword('');
        setShowPassword(false);
      } else {
        setError(res.error || 'Access denied: Unauthorized manager credentials.');
      }
    }, 450);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div 
        className="relative bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-neutral-200 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-[#20252B] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E9A923] text-[#20252B] flex items-center justify-center shadow-sm">
              <Shield className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#F6C65B]">
                Enterprise Console
              </div>
              <h3 className="font-outfit font-bold text-lg text-white">
                Manager & Executive Login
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

        {/* Security Warning Notice */}
        <div className="px-6 py-3 bg-[#FFF9EB] border-b border-[#E9A923]/40 flex items-start gap-2.5 text-xs text-[#20252B]">
          <ShieldAlert className="w-4 h-4 text-[#E9A923] shrink-0 mt-0.5" />
          <p className="leading-tight text-[11px]">
            <strong>Restricted Access:</strong> Access to the Company Management ERP is restricted to appointed directors, officers, and department heads.
          </p>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed font-medium">{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Authorized Manager Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  autoFocus
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="manager@flashsolar.in"
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 focus:bg-white transition-all font-mono placeholder:font-sans"
                />
              </div>
              <p className="text-[10px] text-neutral-400 mt-1">
                Enter your company-assigned managerial or executive address.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-neutral-700">
                  Security Password / Token
                </label>
                <span className="text-[10px] text-neutral-400 font-mono">
                  AES-256 Auth
                </span>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your administrative password"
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
                Session token is validated against the active Board roster.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-xl shadow-md transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <span>Authenticating Manager Token...</span>
                ) : (
                  <>
                    <span>Sign In to ERP Console</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Compliance & Security Audit Footnote */}
          <div className="pt-3 border-t border-neutral-100 text-center space-y-1">
            <p className="text-[11px] text-neutral-500 leading-relaxed">
              All management access attempts, IP origins, and active administrative actions are logged in the immutable corporate audit trail.
            </p>
            <p className="text-[10px] text-neutral-400 font-mono">
              Secured by Flash Solar IT Infrastructure · ISO/IEC 27001
            </p>
          </div>

        </div>
      </div>
    </div>
  );
};
