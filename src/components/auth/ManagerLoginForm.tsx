import React, { useState } from 'react';
import { X, Shield, Lock, ArrowRight, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { db } from '../../services/db';

interface ManagerLoginFormProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
}

export const ManagerLoginForm: React.FC<ManagerLoginFormProps> = ({
  isOpen,
  onClose,
  onLoginSuccess
}) => {
  const [email, setEmail] = useState('admin@flashsolar.in');
  const [password, setPassword] = useState('Admin@FSTP2026');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email) {
      setError('Please provide your authorized managerial email.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const res = db.loginManager(email, password);
      setLoading(false);
      if (res.success) {
        onLoginSuccess();
        onClose();
      } else {
        setError(res.error || 'Access denied: Unauthorized manager credentials.');
      }
    }, 450);
  };

  const handleSelectManager = (mgrEmail: string) => {
    setEmail(mgrEmail);
    setPassword('Manager@FSTP2026');
    setError('');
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
            <div className="w-10 h-10 rounded-lg bg-[#E9A923] text-[#20252B] flex items-center justify-center">
              <Shield className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#F6C65B]">
                ERP Administrative Access
              </div>
              <h3 className="font-outfit font-bold text-lg text-white">
                Manager & Executive Login
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Security Warning Notice */}
        <div className="px-6 py-3 bg-amber-50 border-b border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="leading-tight">
            <strong>Restricted Access:</strong> Manager registration is strictly closed to the public. Accounts are provisioned solely by the Board of Directors.
          </p>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Authorized Manager Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="manager@flashsolar.in"
                className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-1 focus:ring-[#E9A923]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Security Password / Token
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-1 focus:ring-[#E9A923]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-lg shadow-sm transition-all"
            >
              {loading ? (
                <span>Authenticating Manager...</span>
              ) : (
                <>
                  <span>Sign In to ERP Console</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          {/* Preset Authorized Manager Accounts for Instant Testing */}
          <div className="pt-4 border-t border-neutral-100">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider block mb-2">
              Authorized Test Manager Credentials:
            </span>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleSelectManager('admin@flashsolar.in')}
                className="w-full text-left p-2.5 rounded-lg border border-neutral-200 hover:border-[#E9A923] hover:bg-[#FFF9EB] text-xs transition-colors flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-neutral-900">Vikramaditya Rao (Super Admin / GM)</div>
                  <div className="text-neutral-500 text-[11px]">admin@flashsolar.in · Full Permissions</div>
                </div>
                <CheckCircle2 className="w-4 h-4 text-[#236B48]" />
              </button>

              <button
                type="button"
                onClick={() => handleSelectManager('hr@flashsolar.in')}
                className="w-full text-left p-2.5 rounded-lg border border-neutral-200 hover:border-[#E9A923] hover:bg-[#FFF9EB] text-xs transition-colors flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-neutral-900">Meenakshi Sundaram (HR Lead)</div>
                  <div className="text-neutral-500 text-[11px]">hr@flashsolar.in · Recruitment Approvals</div>
                </div>
                <CheckCircle2 className="w-4 h-4 text-[#236B48]" />
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
