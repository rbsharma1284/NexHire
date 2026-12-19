import React, { useEffect, useState } from 'react';
import { Building2, Mail, Save, Send, UserCircle } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PageLoader } from '../../components/LoadingSkeleton';
import { recruiterApi } from '../../api/services';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';

export const RecruiterCompanyPage: React.FC = () => {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [savingCompany, setSavingCompany] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Recruiter personal fields
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('');
  const [bio, setBio] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');

  // Company fields
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [companySize, setCompanySize] = useState('51-200');
  const [website, setWebsite] = useState('');
  const [hrEmail, setHrEmail] = useState('');
  const [headquarters, setHeadquarters] = useState('');
  const [foundedYear, setFoundedYear] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [description, setDescription] = useState('');
  const [testingEmail, setTestingEmail] = useState(false);

  useEffect(() => {
    recruiterApi
      .getProfile()
      .then((rp) => {
        setFullName(rp.fullName || '');
        setPhone(rp.phone || '');
        setDesignation(rp.designation || '');
        setDepartment(rp.department || '');
        setBio(rp.bio || '');
        setLinkedinUrl(rp.linkedinUrl || '');
        if (rp.company) {
          setCompanyName(rp.company.name || '');
          setIndustry(rp.company.industry || '');
          setCompanySize(rp.company.companySize || '51-200');
          setWebsite(rp.company.website || '');
          setHrEmail(rp.company.hrEmail || '');
          setHeadquarters(rp.company.headquarters || '');
          setFoundedYear(rp.company.foundedYear ? String(rp.company.foundedYear) : '');
          setLogoUrl(rp.company.logoUrl || '');
          setDescription(rp.company.description || '');
        }
      })
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCompany(true);
    try {
      await recruiterApi.updateCompany({
        name: companyName,
        industry,
        companySize,
        website,
        hrEmail: hrEmail || undefined,
        headquarters,
        description,
        logoUrl,
        foundedYear: foundedYear ? Number(foundedYear) : null,
      });
      showToast('Company profile saved!', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSavingCompany(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await recruiterApi.updateProfile({
        fullName,
        phone,
        designation,
        department,
        bio,
        linkedinUrl,
      });
      showToast('Recruiter profile updated!', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTestSmtp = async () => {
    setTestingEmail(true);
    try {
      const res = await recruiterApi.sendTestEmail();
      showToast(res.message, res.sent ? 'success' : 'info');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setTestingEmail(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Company & Recruiter Profile">
        <PageLoader />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Company & Recruiter Profile" subtitle="Keep your organization profile verified and attractive to top candidates.">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Company Form */}
        <form onSubmit={handleSaveCompany} className="card-surface p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building2 className="h-5 w-5 text-indigo-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">Company Information</h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Company Name *</label>
            <input type="text" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Industry</label>
              <input type="text" value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="FinTech / SaaS" className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Company Size</label>
              <select value={companySize} onChange={(e) => setCompanySize(e.target.value)} className="input-field">
                <option value="1-10">1-10 employees</option>
                <option value="11-50">11-50 employees</option>
                <option value="51-200">51-200 employees</option>
                <option value="200-500">200-500 employees</option>
                <option value="500-1000">500-1000 employees</option>
                <option value="1000+">1000+ employees</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Headquarters</label>
              <input type="text" value={headquarters} onChange={(e) => setHeadquarters(e.target.value)} placeholder="Bengaluru, India" className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Founded Year</label>
              <input type="number" value={foundedYear} onChange={(e) => setFoundedYear(e.target.value)} placeholder="2019" className="input-field" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Website URL</label>
            <input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://company.com" className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-indigo-600" />
              Company HR / Careers Email (Receives Candidate Applications &amp; Resumes)
            </label>
            <div className="flex gap-2">
              <input
                type="email"
                value={hrEmail}
                onChange={(e) => setHrEmail(e.target.value)}
                placeholder="careers@company.com"
                className="input-field flex-1"
              />
              <button
                type="button"
                onClick={handleTestSmtp}
                disabled={testingEmail}
                className="btn-secondary shrink-0 text-xs"
                title="Test SMTP Email Delivery"
              >
                <Send className="h-3.5 w-3.5" />
                {testingEmail ? 'Sending...' : 'Test SMTP'}
              </button>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Logo Image URL (Optional)</label>
            <input type="url" value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">About Company</label>
            <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className="input-field" />
          </div>

          <button type="submit" disabled={savingCompany} className="btn-primary w-full">
            <Save className="h-4 w-4" />
            {savingCompany ? 'Saving...' : 'Save Company Profile'}
          </button>
        </form>

        {/* Recruiter Personal Form */}
        <form onSubmit={handleSaveProfile} className="card-surface p-6 space-y-4 h-fit">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <UserCircle className="h-5 w-5 text-indigo-600" />
            <h2 className="font-display text-lg font-bold text-slate-900">Your Recruiter Details</h2>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name *</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Designation</label>
              <input type="text" value={designation} onChange={(e) => setDesignation(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Department</label>
              <input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} className="input-field" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">LinkedIn URL</label>
            <input type="url" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} className="input-field" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Recruiter Bio</label>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="input-field" />
          </div>

          <button type="submit" disabled={savingProfile} className="btn-navy w-full">
            <Save className="h-4 w-4" />
            {savingProfile ? 'Updating...' : 'Update Recruiter Details'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
};
