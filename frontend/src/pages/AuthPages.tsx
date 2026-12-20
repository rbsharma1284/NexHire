import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, GraduationCap, Lock, Mail, Phone, Shield, User } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/client';
import type { Role } from '../types';

interface AuthPageProps {
  mode: 'login' | 'register';
  defaultRole: Role;
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode, defaultRole }) => {
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from;

  const [role, setRole] = useState<Role>(defaultRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [designation, setDesignation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setRole(defaultRole);
    setErrorMsg('');
  }, [defaultRole, mode]);

  const redirectByRole = (userRole: Role) => {
    if (fromPath) {
      navigate(fromPath, { replace: true });
      return;
    }
    if (userRole === 'STUDENT') navigate('/student/dashboard', { replace: true });
    else if (userRole === 'RECRUITER') navigate('/recruiter/dashboard', { replace: true });
    else navigate('/admin/dashboard', { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (mode === 'register' && fullName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.includes('@')) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && role === 'RECRUITER' && !companyName.trim()) {
      setErrorMsg('Please enter your company name.');
      return;
    }

    setSubmitting(true);
    try {
      const user =
        mode === 'login'
          ? await login(email, password)
          : await register({
              fullName,
              email,
              password,
              phone: phone || undefined,
              role,
              companyName: role === 'RECRUITER' ? companyName : undefined,
              designation: role === 'RECRUITER' ? designation : undefined,
            });
      showToast(`Welcome${mode === 'register' ? ' to NexHire' : ' back'}, ${user.fullName}!`, 'success');
      redirectByRole(user.role);
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Authentication failed. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoRole: Role) => {
    setRole(demoRole);
    if (demoRole === 'STUDENT') {
      setEmail('student@nexhire.io');
      setPassword('Student@123');
    } else if (demoRole === 'RECRUITER') {
      setEmail('recruiter@nexhire.io');
      setPassword('Recruiter@123');
    } else {
      setEmail('admin@nexhire.io');
      setPassword('Admin@123');
    }
  };

  const currentLoginPath =
    defaultRole === 'ADMIN'
      ? '/admin/login'
      : role === 'RECRUITER'
      ? '/recruiter/login'
      : '/student/login';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="flex justify-center mb-6">
          <BrandLogo />
        </div>

        <div className="card-surface p-7 sm:p-8 shadow-card">
          <div className="text-center mb-6">
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              {defaultRole === 'ADMIN'
                ? 'Admin Security Console'
                : mode === 'login'
                ? 'Sign in to NexHire'
                : 'Create your NexHire account'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              {defaultRole === 'ADMIN'
                ? 'Restricted platform governance and analytics portal'
                : role === 'RECRUITER'
                ? 'Manage job listings, screen candidates & schedule interviews'
                : 'Discover skill-matched roles and track your applications'}
            </p>
          </div>

          {defaultRole !== 'ADMIN' && (
            <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setRole('STUDENT')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-all ${
                  role === 'STUDENT' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GraduationCap className="h-4 w-4" /> Student / Candidate
              </button>
              <button
                type="button"
                onClick={() => setRole('RECRUITER')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-all ${
                  role === 'RECRUITER' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Building2 className="h-4 w-4" /> Recruiter
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Aarav Patel"
                    className="input-field pl-10"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-700">Password</label>
                {mode === 'login' && (
                  <Link
                    to="/forgot-password"
                    state={{ email, loginPath: currentLoginPath }}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Forgot password?
                  </Link>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="input-field pl-10"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Phone Number (Optional)</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="input-field pl-10"
                  />
                </div>
              </div>
            )}

            {mode === 'register' && role === 'RECRUITER' && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Company Name</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. NovaTech Systems"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Your Designation</label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="e.g. Technical Recruiter"
                    className="input-field"
                  />
                </div>
              </>
            )}

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {mode === 'login' && (
            <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 mb-2">
                Quick Demo Credentials (Seeded in MySQL)
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('STUDENT')}
                  className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-400"
                >
                  Student Demo
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('RECRUITER')}
                  className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-400"
                >
                  Recruiter Demo
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('ADMIN')}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-slate-500"
                >
                  <Shield className="h-3 w-3 text-indigo-600" /> Admin Demo
                </button>
              </div>
            </div>
          )}

          {defaultRole !== 'ADMIN' && (
            <p className="mt-6 text-center text-xs text-slate-500">
              {mode === 'login' ? (
                <>
                  Don&apos;t have an account?{' '}
                  <Link
                    to={role === 'RECRUITER' ? '/recruiter/register' : '/student/register'}
                    className="font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Register now
                  </Link>
                </>
              ) : (
                <>
                  Already registered?{' '}
                  <Link
                    to={role === 'RECRUITER' ? '/recruiter/login' : '/student/login'}
                    className="font-semibold text-indigo-600 hover:text-indigo-700"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
