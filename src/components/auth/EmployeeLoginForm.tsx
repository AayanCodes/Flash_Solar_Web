import React, { useState } from 'react';
import { X, User, Lock, ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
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
  const [email, setEmail] = useState('arun.verma@example.com');
  const [password, setPassword] = useState('Employee@FSTP2026');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email) {
      setError('Please provide your registered employee email or ID.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      const res = db.loginEmployee(email);
      setLoading(false);
      if (res.success) {
        onLoginSuccess();
        onClose();
      } else {
        setError(res.error || 'Failed to authenticate employee credentials.');
      }
    }, 350);
  };

  const handleQuickFill = (empEmail: string) => {
    setEmail(empEmail);
    setPassword('Employee@FSTP2026');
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
            className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Security Notice */}
        <div className="px-6 py-2.5 bg-[#FFF9EB] border-b border-[#E9A923]/30 text-[11px] text-[#20252B] flex items-center gap-2">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#236B48] shrink-0" />
          <span>Exclusively for confirmed employees of Flash Solar Technology Projects.</span>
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
                Employee Email or ID (e.g. FSTP-EMP-101)
              </label>
              <input
                type="text"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="arun.verma@example.com"
                className="w-full px-3.5 py-2.5 text-xs rounded-lg border border-neutral-300 focus:outline-none focus:border-[#E9A923] focus:ring-1 focus:ring-[#E9A923]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-neutral-700">
                  Password / PIN
                </label>
                <span className="text-[11px] text-[#236B48] hover:underline cursor-pointer">
                  Reset with HR?
                </span>
              </div>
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
                <span>Accessing Portal...</span>
              ) : (
                <>
                  <span>Sign In to Employee Portal</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Pre-fills for Testing */}
          <div className="pt-4 border-t border-neutral-100">
            <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider block mb-2">
              Select Verified Employee to Test Portal:
            </span>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleQuickFill('arun.verma@example.com')}
                className="w-full text-left p-2.5 rounded-lg border border-neutral-200 hover:border-[#E9A923] hover:bg-[#FFF9EB] text-xs transition-colors flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-neutral-900">Arun Kumar Verma (FSTP-EMP-101)</div>
                  <div className="text-neutral-500 text-[11px]">Solar Installation Technician · Cavendish 6MW Site</div>
                </div>
                <CheckCircle2 className="w-4 h-4 text-[#236B48]" />
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('neha.saxena@example.com')}
                className="w-full text-left p-2.5 rounded-lg border border-neutral-200 hover:border-[#E9A923] hover:bg-[#FFF9EB] text-xs transition-colors flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-neutral-900">Neha Saxena (FSTP-EMP-102)</div>
                  <div className="text-neutral-500 text-[11px]">Senior Solar Design Engineer · Gurugram Corporate</div>
                </div>
                <CheckCircle2 className="w-4 h-4 text-[#236B48]" />
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('gurpreet.gill@example.com')}
                className="w-full text-left p-2.5 rounded-lg border border-neutral-200 hover:border-[#E9A923] hover:bg-[#FFF9EB] text-xs transition-colors flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-neutral-900">Gurpreet Singh Gill (FSTP-EMP-103)</div>
                  <div className="text-neutral-500 text-[11px]">Site Operations Supervisor · Honda Cars 1.8MW Site</div>
                </div>
                <CheckCircle2 className="w-4 h-4 text-[#236B48]" />
              </button>

              <button
                type="button"
                onClick={() => handleQuickFill('rahul.sharma.solar@example.com')}
                className="w-full text-left p-2.5 rounded-lg border border-dashed border-[#E9A923] hover:bg-[#FFF9EB] text-xs transition-colors flex items-center justify-between bg-amber-50/50"
              >
                <div>
                  <div className="font-semibold text-amber-900">Rahul Sharma (Applicant: APP-2026-101)</div>
                  <div className="text-neutral-600 text-[11px]">Electrical Engineer Candidate · Interview Scheduled</div>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#E9A923] bg-white px-2 py-0.5 rounded border border-[#E9A923]/40">Tracking</span>
              </button>
            </div>
          </div>

          {onOpenRegistration && (
            <div className="pt-2 text-center text-xs text-neutral-600">
              Not registered as an employee yet?{' '}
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
