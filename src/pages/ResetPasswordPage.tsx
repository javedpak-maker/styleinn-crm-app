import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { confirmPasswordReset, updatePassword } from 'firebase/auth';
import { Eye, EyeOff, KeyRound, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { auth, isFirebaseConfigured } from '../lib/firebase';

export const ResetPasswordPage: React.FC = () => {
  const { showToast } = useCRM();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const oobCode = searchParams.get('oobCode');

  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPass) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (!isFirebaseConfigured || !auth) {
      setErrorMsg('Firebase is not configured in this environment.');
      return;
    }

    setLoading(true);
    try {
      if (oobCode) {
        await confirmPasswordReset(auth, oobCode, password);
      } else if (auth.currentUser) {
        await updatePassword(auth.currentUser, password);
      } else {
        setErrorMsg('Reset link expired or missing. Please request a new password reset email from Login.');
        return;
      }

      setDone(true);
      showToast('Password updated! Redirecting to login...', 'success');
      window.setTimeout(() => {
        navigate('/login', { replace: true });
      }, 1500);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update password.';
      setErrorMsg(message);
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4">
      <div className="bg-white border border-[#E7E2DA] rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-editorial">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-xl bg-[#0F766E]/10 text-[#0F766E] flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold text-[#141619]">Set New Password</h1>
            <p className="text-xs text-[#5B616A]">Choose a strong password for your StyleInn CRM account.</p>
          </div>
        </div>

        {done ? (
          <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 space-y-2 text-center">
            <CheckCircle2 className="w-8 h-8 text-[#0F766E] mx-auto" />
            <div className="font-heading font-bold text-[#141619]">Password Updated</div>
            <p className="text-xs text-[#5B616A]">Redirecting you cleanly to the login screen...</p>
          </div>
        ) : (
          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#5B616A] mb-1.5">New Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full h-11 pl-3.5 pr-11 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-[#5B616A]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5B616A] mb-1.5">Confirm New Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-[#DC2626]">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
            >
              {loading ? 'Updating Password...' : 'Update Password & Continue'}
            </button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-[#E7E2DA] text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B616A] hover:text-[#141619]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Login
          </Link>
        </div>
      </div>
    </div>
  );
};
