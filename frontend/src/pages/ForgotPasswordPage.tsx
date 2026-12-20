import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, KeyRound, Lock, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { authApi } from '../api/services';
import { extractErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';

interface LocationState {
  email?: string;
  loginPath?: string;
}

export const ForgotPasswordPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const state = (location.state as LocationState | null) || {};
  const loginPath = state.loginPath || '/student/login';

  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [email, setEmail] = useState(state.email || '');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [serverMessage, setServerMessage] = useState('');
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim().includes('@')) {
      setErrorMsg('Please enter a valid registered email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      setServerMessage(res.message);
      setEmailSent(res.emailSent);
      setPreviewCode(res.previewCode ?? null);
      setStep('reset');
      showToast(res.emailSent ? 'Verification code sent to your email.' : 'Verification code generated.', 'success');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Unable to start password reset.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!/^\d{6}$/.test(code.trim())) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.resetPassword({
        email: email.trim(),
        code: code.trim(),
        newPassword,
      });
      setServerMessage(res.message);
      setStep('done');
      showToast('Password updated! You can now sign in.', 'success');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Failed to reset password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword(email.trim());
      setServerMessage(res.message);
      setEmailSent(res.emailSent);
      setPreviewCode(res.previewCode ?? null);
      showToast('A fresh verification code has been issued.', 'info');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Unable to resend verification code.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="flex justify-center mb-6">
          <BrandLogo />
        </div>

        <div className="card-surface p-7 sm:p-8 shadow-card">
          <div className="text-center mb-6">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              {step === 'done' ? <CheckCircle2 className="h-6 w-6 text-emerald-600" /> : <KeyRound className="h-6 w-6" />}
            </div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              {step === 'done' ? 'Password Reset Complete' : 'Reset your password'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              {step === 'request'
                ? 'Enter your NexHire account email to receive a 6-digit verification code'
                : step === 'reset'
                ? `Verify the 6-digit code for ${email.trim()}`
                : 'Your NexHire credentials have been updated securely'}
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          {step === 'request' && (
            <form onSubmit={handleRequestCode} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Registered Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@nexhire.io"
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                {submitting ? 'Sending code...' : 'Send Verification Code'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {step === 'reset' && (
            <div className="space-y-4">
              {serverMessage && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                    emailSent
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-indigo-200 bg-indigo-50/70 text-indigo-900'
                  }`}
                >
                  <p className="font-medium">{serverMessage}</p>
                  {previewCode && (
                    <div className="mt-2.5 flex items-center justify-between rounded-lg border border-indigo-200 bg-white px-3 py-2">
                      <div>
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Demo Reset Code
                        </span>
                        <span className="font-mono text-lg font-extrabold tracking-widest text-indigo-700">
                          {previewCode}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCode(previewCode)}
                        className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        Use Code
                      </button>
                    </div>
                  )}
                </div>
              )}

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">6-Digit Verification Code</label>
                  <div className="relative">
                    <ShieldCheck className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="input-field pl-10 font-mono tracking-widest"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="input-field pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Confirm New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="input-field pl-10"
                    />
                  </div>
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
                  {submitting ? 'Updating password...' : 'Reset Password'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep('request');
                    setCode('');
                    setPreviewCode(null);
                    setErrorMsg('');
                  }}
                  className="font-medium text-slate-500 hover:text-slate-800"
                >
                  Change email
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleResend}
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Resend code
                </button>
              </div>
            </div>
          )}

          {step === 'done' && (
            <div className="space-y-4 text-center">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                {serverMessage}
              </div>
              <button
                type="button"
                onClick={() => navigate(loginPath, { replace: true })}
                className="btn-primary w-full py-3"
              >
                Continue to Sign In
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="mt-6 text-center">
            <Link
              to={loginPath}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
