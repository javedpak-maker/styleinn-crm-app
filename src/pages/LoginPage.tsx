import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup
} from 'firebase/auth';
import { Eye, EyeOff, ArrowRight, Sparkles, KeyRound, CheckCircle2, Mail, ShieldCheck } from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { auth, googleProvider, isFirebaseConfigured, SUPER_ADMIN_EMAIL } from '../lib/firebase';

export const LoginPage: React.FC = () => {
  const { enterDemoMode, showToast } = useCRM();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Inline Forgot Password state
  const [showResetForm, setShowResetForm] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isFirebaseConfigured || !auth) {
      showToast('Firebase env vars not set — launching Live Demo Mode instead', 'info');
      enterDemoMode();
      navigate('/');
      return;
    }

    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      showToast('Signed in successfully');
      if (cred.user.email?.toLowerCase() === SUPER_ADMIN_EMAIL) {
        navigate('/super-admin');
      } else {
        navigate('/');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid email or password.';
      setErrorMsg(message);
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuperAdminLogin = async () => {
    setErrorMsg('');
    if (!isFirebaseConfigured || !auth) {
      showToast('Firebase is not configured. Please check .env variables.', 'error');
      return;
    }

    setGoogleLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const signedInEmail = cred.user.email?.toLowerCase() || '';
      if (signedInEmail === SUPER_ADMIN_EMAIL) {
        showToast(`Welcome Super Admin (${signedInEmail})!`);
        navigate('/super-admin');
      } else {
        showToast(`Signed in as ${signedInEmail}`);
        navigate('/');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setErrorMsg(message);
      showToast(message, 'error');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = resetEmail.trim();
    if (!targetEmail) return;

    if (!isFirebaseConfigured || !auth) {
      showToast('Configure Firebase credentials in .env to send password reset emails.', 'warning');
      return;
    }

    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, targetEmail, {
        url: `${window.location.origin}/reset-password`
      });
      setResetSent(true);
      showToast(`Password reset link sent to ${targetEmail}`, 'success');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send reset email.';
      showToast(message, 'error');
    } finally {
      setResetLoading(false);
    }
  };

  const handleTryDemo = () => {
    enterDemoMode();
    navigate('/?demo=true');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col justify-between px-4 py-8 sm:px-6">
      <div className="max-w-5xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Editorial Brand Left Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E7E2DA] shadow-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" />
            <span className="text-xs font-semibold tracking-wide text-[#141619]">
              Style Inn • styleinn.co.uk • Firebase Cloud
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#141619] leading-[1.12]">
              Sales &amp; Customer CRM built for fast-moving Pakistani teams.
            </h1>
            <p className="text-sm sm:text-base text-[#5B616A] leading-relaxed max-w-lg">
              Manage every WhatsApp inquiry, site visit, PKR quotation, and rep commission in one calm,
              offline-ready workspace — powered by Style Inn Firebase.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2 max-w-lg">
            <div className="bg-white border border-[#E7E2DA] rounded-2xl p-3.5">
              <div className="font-mono-num text-lg font-bold text-[#0F766E]">1-Tap</div>
              <div className="text-xs text-[#5B616A] mt-0.5">WhatsApp Follow-Ups</div>
            </div>
            <div className="bg-white border border-[#E7E2DA] rounded-2xl p-3.5">
              <div className="font-mono-num text-lg font-bold text-[#141619]">PNG + A4</div>
              <div className="text-xs text-[#5B616A] mt-0.5">Dual-Format Reports</div>
            </div>
            <div className="bg-white border border-[#E7E2DA] rounded-2xl p-3.5">
              <div className="font-mono-num text-lg font-bold text-[#D97706]">Offline</div>
              <div className="text-xs text-[#5B616A] mt-0.5">PWA + Auto Sync</div>
            </div>
          </div>
        </div>

        {/* Auth Card */}
        <div className="lg:col-span-6">
          <div className="bg-white border border-[#E7E2DA] rounded-2xl p-6 sm:p-8 shadow-editorial max-w-md mx-auto w-full">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-heading text-xl font-bold text-[#141619]">
                  {showResetForm ? 'Reset Password' : 'Sign in to StyleInn CRM'}
                </h2>
                <p className="text-xs text-[#5B616A] mt-1">
                  {showResetForm
                    ? 'Enter your account email to receive a secure reset link.'
                    : 'Client login via Email/Password or Super Admin via Gmail.'}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#0F766E] text-[#FAF8F5] flex items-center justify-center font-heading font-extrabold text-sm">
                SI
              </div>
            </div>

            {!showResetForm ? (
              <div className="space-y-4">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#5B616A] mb-1.5">Email Address</label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@company.pk"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-[#5B616A]">Password</label>
                      <button
                        type="button"
                        onClick={() => {
                          setShowResetForm(true);
                          setResetEmail(email);
                          setResetSent(false);
                        }}
                        className="text-xs font-semibold text-[#0F766E] hover:underline"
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
                        placeholder="Enter your password"
                        className="w-full h-11 pl-3.5 pr-11 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-[#5B616A] hover:text-[#141619]"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {errorMsg && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-[#DC2626]">
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    {loading ? 'Signing in...' : 'Sign In'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                {/* Super Admin Gmail Sign-In Button */}
                <button
                  type="button"
                  disabled={googleLoading}
                  onClick={() => void handleGoogleSuperAdminLogin()}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-white hover:bg-[#FAF8F5] border border-[#E7E2DA] text-[#141619] text-sm font-semibold flex items-center justify-center gap-2.5 shadow-sm transition-colors disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0" />
                  <span>
                    {googleLoading
                      ? 'Connecting Gmail...'
                      : `Super Admin Login with Gmail (${SUPER_ADMIN_EMAIL})`}
                  </span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                {resetSent ? (
                  <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#0F766E]">
                      <CheckCircle2 className="w-4 h-4" />
                      Reset Link Dispatched
                    </div>
                    <p className="text-xs text-[#141619]/80 leading-relaxed">
                      We sent a password reset link to <strong className="font-mono-num">{resetEmail}</strong>.
                      Open it to set a new password.
                    </p>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-[#5B616A] mb-1.5">Account Email</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#5B616A] absolute left-3.5 top-3.5" />
                      <input
                        type="email"
                        required
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="owner@company.pk"
                        className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowResetForm(false)}
                    className="flex-1 h-11 rounded-xl border border-[#E7E2DA] text-sm font-semibold text-[#141619] hover:bg-[#FAF8F5]"
                  >
                    Back to Login
                  </button>
                  {!resetSent && (
                    <button
                      type="submit"
                      disabled={resetLoading}
                      className="flex-1 h-11 rounded-xl bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
                    >
                      <KeyRound className="w-4 h-4" />
                      {resetLoading ? 'Sending...' : 'Send Reset Link'}
                    </button>
                  )}
                </div>
              </form>
            )}

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E7E2DA]" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-[#5B616A] font-medium">Instant Interactive Preview</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTryDemo}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#FAF8F5] hover:bg-[#F2ECE3] border-2 border-[#0F766E]/30 text-[#141619] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#0F766E]" />
              Try Live Demo (No Login Needed)
            </button>
            <p className="text-[11px] text-center text-[#5B616A] mt-2">
              Pre-loaded with Al-Fatah Solar &amp; Energy Solutions (Lahore) — 8 leads, 3 reps, Owner PIN: 1234
            </p>
          </div>
        </div>
      </div>

      <footer className="text-center text-xs text-[#5B616A] pt-6">
        © {new Date().getFullYear()} Style Inn (<a href="https://styleinn.co.uk" target="_blank" rel="noreferrer" className="underline hover:text-[#141619]">styleinn.co.uk</a>) — Multi-Tenant Sales CRM
      </footer>
    </div>
  );
};
