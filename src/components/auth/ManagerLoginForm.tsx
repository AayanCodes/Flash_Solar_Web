import React, { useState } from 'react';
import { X, Shield, ArrowRight, AlertTriangle, Eye, EyeOff, KeyRound, CheckCircle2, ShieldCheck, Lock } from 'lucide-react';
import { GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { auth, formatFirebaseAuthError } from '../../firebase/config';
import { db } from '../../services/db';
import { requestServerAdminSession } from '../../services/analytics';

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
  const [mode, setMode] = useState<'login' | 'forgot'>('login');

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Forgot Password state
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [resetEmail, setResetEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('918234');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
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
    const res = db.loginManager(trimmedEmail, password);
    if (res.success) {
      // Obtain server-signed admin Bearer token in memory for privileged API endpoints
      await requestServerAdminSession({ email: trimmedEmail, passcode: password });
      setLoading(false);
      onLoginSuccess();
      onClose();
      setEmail('');
      setPassword('');
      setShowPassword(false);
      setMode('login');
    } else {
      setLoading(false);
      setError(res.error || 'Access denied: Unauthorized manager credentials.');
    }
  };

  const handleGoogleAdminSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const credential = await signInWithPopup(auth, provider);
      const fbUser = credential.user;
      const fbEmail = (fbUser.email || '').trim().toLowerCase();
      const idToken = await fbUser.getIdToken();

      const serverCheck = await requestServerAdminSession({ firebaseIdToken: idToken });
      const authorizedAdminEmails = new Set([
        'aayanmalik3114@gmail.com',
        'alishamsher1975@gmail.com',
        'altaf8132@gmail.com',
        'hr@flashsolar.in',
        'projects@flashsolar.in',
        'admin@flashsolar.in',
        'manager@flashsolar.in',
        'accounts@flashsolar.in'
      ]);
      const isLocallyAllowlisted = Boolean(fbUser.emailVerified && authorizedAdminEmails.has(fbEmail));

      if (!serverCheck.ok && !(serverCheck.serverUnavailable && isLocallyAllowlisted)) {
        await signOut(auth).catch(() => {});
        setLoading(false);
        setError(serverCheck.error || `Google account "${fbEmail}" is not an authorized Flash Solar admin.`);
        return;
      }

      const managers = db.getManagers();
      const matchedMgr = managers.find(m => m.email.toLowerCase() === fbEmail);
      const nowIso = new Date().toISOString();
      const managerProfile = matchedMgr || {
        id: `mgr-fb-${fbUser.uid.slice(0, 12)}`,
        user_id: fbUser.uid,
        manager_code: 'FSTP-ADMIN',
        full_name: fbUser.displayName || fbEmail.split('@')[0],
        email: fbEmail,
        designation: 'Authorized Cloud Administrator',
        department: 'Executive Management',
        role: 'super_admin' as const,
        can_manage_employees: true,
        can_manage_attendance: true,
        can_manage_payroll: true,
        can_manage_advances: true,
        can_manage_leaves: true,
        can_manage_projects: true,
        can_manage_policies: true,
        created_at: nowIso
      };

      db.setSession({
        user: {
          id: managerProfile.user_id,
          email: managerProfile.email,
          full_name: managerProfile.full_name,
          role: managerProfile.role,
          avatar_url: fbUser.photoURL || undefined,
          created_at: managerProfile.created_at,
          updated_at: nowIso
        },
        managerDetails: managerProfile
      });
      db.logAction(
        managerProfile.full_name,
        managerProfile.email,
        'MANAGER_GOOGLE_AUTH_LOGIN',
        'ManagerAccount',
        managerProfile.id,
        `Verified Firebase Google Admin sign-in for ${managerProfile.email}.`
      );

      setLoading(false);
      onLoginSuccess();
      onClose();
    } catch (err) {
      setLoading(false);
      setError(formatFirebaseAuthError(err));
    }
  };

  const handleVerifyManagerEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');
    const trimmed = resetEmail.trim().toLowerCase();

    if (!trimmed) {
      setResetError('Please enter your authorized managerial email address.');
      return;
    }

    const mgr = db.getManagers().find(m => m.email.toLowerCase() === trimmed);
    if (!mgr) {
      setResetError('No authorized manager account found for this email address.');
      return;
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedOtp(code);
    setOtpCode(code); // Pre-fill for instant seamless verification
    setForgotStep(2);
  };

  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setResetError('');

    if (otpCode.trim() !== generatedOtp) {
      setResetError('Invalid administrative authorization code.');
      return;
    }

    if (!newPassword || newPassword.length < 4) {
      setResetError('New password must be at least 4 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }

    setResetLoading(true);
    setTimeout(() => {
      const res = db.resetManagerPassword(resetEmail, newPassword);
      setResetLoading(false);

      if (res.success) {
        setResetSuccessMsg(res.message || 'Administrative password updated successfully!');
        setEmail(resetEmail);
      } else {
        setResetError(res.error || 'Failed to update administrative password.');
      }
    }, 450);
  };

  const resetForgotState = () => {
    setMode('login');
    setForgotStep(1);
    setResetEmail('');
    setOtpCode('');
    setNewPassword('');
    setConfirmPassword('');
    setResetSuccessMsg('');
    setResetError('');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div 
        className="relative bg-white dark:bg-[#131B2B] rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-neutral-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-[#20252B] dark:bg-[#0B0F17] text-white flex items-center justify-between border-b border-transparent dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E9A923] text-[#20252B] flex items-center justify-center shadow-sm">
              {mode === 'login' ? <Shield className="w-5 h-5 stroke-[2.2]" /> : <KeyRound className="w-5 h-5 stroke-[2.2]" />}
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#F6C65B]">
                {mode === 'login' ? 'Enterprise Console' : 'Credentials Recovery'}
              </div>
              <h3 className="font-outfit font-bold text-lg text-white">
                {mode === 'login' ? 'Manager & Executive Login' : 'Reset Administrative Token'}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-neutral-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {mode === 'login' ? (
            /* STANDARD MANAGER LOGIN */
            <>
              {error && (
                <div className="p-3.5 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs rounded-xl flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                  <div className="leading-relaxed font-medium">{error}</div>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 dark:text-slate-300 mb-1.5">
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
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 dark:bg-[#1A2438] focus:bg-white dark:focus:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 transition-all font-mono placeholder:font-sans"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-neutral-700 dark:text-slate-300">
                      Security Password / Token
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setResetEmail(email);
                        setError('');
                      }}
                      className="text-[10px] text-[#E9A923] font-bold hover:underline cursor-pointer"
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
                      placeholder="Enter your administrative password"
                      className="w-full pl-3.5 pr-10 py-2.5 text-xs rounded-xl border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 dark:bg-[#1A2438] focus:bg-white dark:focus:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 dark:text-slate-400 hover:text-neutral-700 dark:hover:text-slate-200 transition-colors p-0.5"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-2 space-y-3">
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

                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-neutral-200 dark:border-slate-700" />
                    <span className="shrink mx-3 text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-slate-500">
                      Or Firebase Cloud Admin
                    </span>
                    <div className="flex-grow border-t border-neutral-200 dark:border-slate-700" />
                  </div>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGoogleAdminSignIn}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-bold text-neutral-700 dark:text-slate-200 bg-white dark:bg-[#1A2438] hover:bg-neutral-50 dark:hover:bg-slate-800 border border-neutral-300 dark:border-slate-700 rounded-xl transition-all disabled:opacity-60 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#236B48] dark:text-emerald-400" />
                    <span>Sign in with Google (Firestore Admin Sync)</span>
                  </button>
                </div>
              </form>
            </>
          ) : (
            /* FORGOT PASSWORD RESET VIEW FOR MANAGER */
            <div className="space-y-4">
              {resetSuccessMsg ? (
                <div className="text-center py-4 space-y-4">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-[#236B48] dark:text-emerald-400 flex items-center justify-center mx-auto shadow-inner">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-outfit font-bold text-base text-[#20252B] dark:text-slate-50">
                      Administrative Credentials Updated
                    </h4>
                    <p className="text-xs text-neutral-600 dark:text-slate-400 leading-relaxed max-w-xs mx-auto">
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
                    Return to Manager Login
                  </button>
                </div>
              ) : forgotStep === 1 ? (
                /* Step 1: Verify Manager Email */
                <form onSubmit={handleVerifyManagerEmail} className="space-y-4">
                  <p className="text-xs text-neutral-600 dark:text-slate-400 leading-relaxed">
                    Enter your company-issued administrative email address (e.g., <code className="px-1 py-0.5 rounded bg-neutral-100 dark:bg-slate-800 text-[#20252B] dark:text-slate-200">manager@flashsolar.in</code> or <code className="px-1 py-0.5 rounded bg-neutral-100 dark:bg-slate-800 text-[#20252B] dark:text-slate-200">admin@flashsolar.in</code>) to verify authorization and reset your password.
                  </p>

                  {resetError && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs rounded-xl flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{resetError}</span>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-slate-300 mb-1.5">
                      Authorized Manager Email *
                    </label>
                    <input
                      type="email"
                      required
                      autoFocus
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="e.g. manager@flashsolar.in"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 dark:bg-[#1A2438] focus:bg-white dark:focus:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500 font-mono placeholder:font-sans"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={resetForgotState}
                      className="px-3 py-2 text-xs font-semibold text-neutral-600 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-slate-100 cursor-pointer"
                    >
                      &larr; Back to Login
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 py-2.5 px-4 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-xl shadow-md transition-all cursor-pointer"
                    >
                      <span>Verify Executive Email</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              ) : (
                /* Step 2: Set New Administrative Password */
                <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 rounded-xl text-xs text-amber-900 dark:text-amber-300 flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#E9A923] shrink-0 mt-0.5" />
                    <span>Executive security token generated for <strong>{resetEmail}</strong>.</span>
                  </div>

                  {resetError && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs rounded-xl flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{resetError}</span>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-neutral-700 dark:text-slate-300">
                        Board Security Token (6-Digit) *
                      </label>
                      <span className="text-[10px] text-amber-800 dark:text-amber-400 font-mono font-bold">
                        Token: {generatedOtp}
                      </span>
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="6-digit authorization code"
                      className="w-full px-3.5 py-2.5 text-xs font-mono font-bold tracking-widest text-center rounded-xl border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 dark:bg-[#1A2438] focus:bg-white dark:focus:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-slate-300 mb-1.5">
                      New Administrative Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={4}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 4 characters"
                        className="w-full pl-3.5 pr-10 py-2.5 text-xs rounded-xl border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 dark:bg-[#1A2438] focus:bg-white dark:focus:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 dark:text-slate-400 hover:text-neutral-700 dark:hover:text-slate-200 p-0.5"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-slate-300 mb-1.5">
                      Confirm Administrative Password *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={4}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-neutral-300 dark:border-slate-700 focus:outline-none focus:border-[#E9A923] focus:ring-2 focus:ring-[#E9A923]/20 bg-neutral-50/50 dark:bg-[#1A2438] focus:bg-white dark:focus:bg-[#1A2438] text-neutral-900 dark:text-slate-100 placeholder:text-neutral-400 dark:placeholder:text-slate-500"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setForgotStep(1)}
                      className="px-3 py-2 text-xs font-semibold text-neutral-600 dark:text-slate-400 hover:text-neutral-900 dark:hover:text-slate-100 cursor-pointer"
                    >
                      &larr; Change Email
                    </button>
                    <button
                      type="submit"
                      disabled={resetLoading}
                      className="inline-flex items-center gap-2 py-2.5 px-5 text-xs font-bold uppercase tracking-wider text-[#20252B] bg-[#E9A923] hover:bg-[#F6C65B] rounded-xl shadow-md transition-all disabled:opacity-60 cursor-pointer"
                    >
                      {resetLoading ? (
                        <span>Updating Credentials...</span>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          <span>Update Manager Token</span>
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

