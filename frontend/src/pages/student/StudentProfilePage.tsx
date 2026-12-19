import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  GraduationCap,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { PageLoader } from '../../components/LoadingSkeleton';
import { studentApi } from '../../api/services';
import type { Education, Experience, Resume, StudentProfile } from '../../types';
import { useToast } from '../../context/ToastContext';
import { buildApiUrl, extractErrorMessage } from '../../api/client';

export const StudentProfilePage: React.FC = () => {
  const { showToast } = useToast();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Editable form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [university, setUniversity] = useState('');
  const [degree, setDegree] = useState('');
  const [fieldOfStudy, setFieldOfStudy] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [cgpa, setCgpa] = useState('');
  const [location, setLocation] = useState('');
  const [experienceYears, setExperienceYears] = useState('0');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [openToWork, setOpenToWork] = useState(true);
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [educations, setEducations] = useState<Education[]>([]);
  const [experiences, setExperiences] = useState<Experience[]>([]);

  // Resume review banner
  const [parsedReview, setParsedReview] = useState<{ resume: Resume; selectedSkills: string[] } | null>(null);

  const hydrateForm = (p: StudentProfile) => {
    setProfile(p);
    setFullName(p.fullName || '');
    setPhone(p.phone || '');
    setHeadline(p.headline || '');
    setBio(p.bio || '');
    setUniversity(p.university || '');
    setDegree(p.degree || '');
    setFieldOfStudy(p.fieldOfStudy || '');
    setGraduationYear(p.graduationYear ? String(p.graduationYear) : '');
    setCgpa(p.cgpa !== undefined && p.cgpa !== null ? String(p.cgpa) : '');
    setLocation(p.location || '');
    setExperienceYears(String(p.experienceYears ?? 0));
    setLinkedinUrl(p.linkedinUrl || '');
    setGithubUrl(p.githubUrl || '');
    setPortfolioUrl(p.portfolioUrl || '');
    setOpenToWork(p.openToWork);
    setSkills(p.skills || []);
    setEducations(p.educations || []);
    setExperiences(p.experiences || []);
  };

  useEffect(() => {
    studentApi
      .getProfile()
      .then(hydrateForm)
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const addSkill = () => {
    const clean = skillInput.trim();
    if (!clean) return;
    if (!skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSkills([...skills, clean]);
    }
    setSkillInput('');
  };

  const removeSkill = (name: string) => setSkills(skills.filter((s) => s !== name));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await studentApi.updateProfile({
        fullName,
        phone,
        headline,
        bio,
        university,
        degree,
        fieldOfStudy,
        graduationYear: graduationYear ? Number(graduationYear) : undefined,
        cgpa: cgpa ? Number(cgpa) : undefined,
        location,
        experienceYears: Number(experienceYears) || 0,
        linkedinUrl,
        githubUrl,
        portfolioUrl,
        openToWork,
        skills,
        educations,
        experiences,
      });
      hydrateForm(updated);
      showToast('Profile saved to MySQL!', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save profile'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const resume = await studentApi.uploadResume(file);
      showToast(`Parsed ${resume.parsedSkills.length} skills from ${resume.fileName}!`, 'success');
      setParsedReview({ resume, selectedSkills: [...resume.parsedSkills] });
      const fresh = await studentApi.getProfile();
      hydrateForm(fresh);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Resume upload failed'), 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleConfirmParsedSkills = async () => {
    if (!parsedReview) return;
    try {
      const updated = await studentApi.confirmParsedSkills(parsedReview.resume.id, parsedReview.selectedSkills);
      hydrateForm(updated);
      setParsedReview(null);
      showToast('Extracted skills confirmed and added to your profile!', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleSetDefaultResume = async (id: number) => {
    try {
      await studentApi.setDefaultResume(id);
      const fresh = await studentApi.getProfile();
      hydrateForm(fresh);
      showToast('Default resume updated.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteResume = async (id: number) => {
    try {
      await studentApi.deleteResume(id);
      const fresh = await studentApi.getProfile();
      hydrateForm(fresh);
      showToast('Resume deleted.', 'info');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  if (loading || !profile) {
    return (
      <DashboardLayout title="Profile & Resume">
        <PageLoader />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      title="Profile & Resume Management"
      subtitle={`Profile completion: ${profile.profileCompletion}% • Keep your skills & resume updated for higher match scores`}
    >
      <div className="space-y-6">
        {/* Resume Upload & Parser Card */}
        <section className="card-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-600" />
                Smart Resume Upload &amp; Parser (PDF / DOCX)
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Upload your resume to automatically extract technical skills and education details using Apache PDFBox &amp; POI.
              </p>
            </div>
            <label className="btn-primary cursor-pointer">
              <Upload className="h-4 w-4" />
              {uploading ? 'Uploading & Parsing...' : 'Upload PDF / DOCX'}
              <input type="file" accept=".pdf,.docx" onChange={handleResumeUpload} className="hidden" disabled={uploading} />
            </label>
          </div>

          {/* Extracted Info Review Box */}
          {parsedReview && (
            <div className="mt-5 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 animate-slide-up">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-indigo-950">Review Extracted Information — {parsedReview.resume.fileName}</h3>
                  {parsedReview.resume.parsedEducation && (
                    <p className="mt-1 text-xs text-indigo-800">
                      <strong>Detected Education:</strong> {parsedReview.resume.parsedEducation}
                    </p>
                  )}
                </div>
                <button onClick={() => setParsedReview(null)} className="text-indigo-400 hover:text-indigo-700">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-xs font-semibold text-slate-700">
                Click skills to toggle, then confirm to merge into your profile:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {parsedReview.resume.parsedSkills.length === 0 ? (
                  <span className="text-xs text-slate-500">No standard keywords detected; you can add skills manually below.</span>
                ) : (
                  parsedReview.resume.parsedSkills.map((sk) => {
                    const selected = parsedReview.selectedSkills.includes(sk);
                    return (
                      <button
                        key={sk}
                        type="button"
                        onClick={() =>
                          setParsedReview({
                            ...parsedReview,
                            selectedSkills: selected
                              ? parsedReview.selectedSkills.filter((x) => x !== sk)
                              : [...parsedReview.selectedSkills, sk],
                          })
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-indigo-600 bg-indigo-600 text-white'
                            : 'border-slate-300 bg-white text-slate-600'
                        }`}
                      >
                        {sk}
                      </button>
                    );
                  })
                )}
              </div>
              {parsedReview.resume.parsedSkills.length > 0 && (
                <div className="mt-4 flex justify-end">
                  <button type="button" onClick={handleConfirmParsedSkills} className="btn-primary text-xs">
                    <CheckCircle2 className="h-4 w-4" /> Confirm &amp; Add Selected Skills
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Uploaded Resumes List */}
          {profile.resumes.length > 0 && (
            <div className="mt-5 space-y-2.5">
              {profile.resumes.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-5 w-5 text-indigo-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">{r.fileName}</p>
                        {r.isDefault && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {r.fileType} • {(r.fileSize / 1024).toFixed(0)} KB • Extracted skills: {r.parsedSkills.join(', ') || 'None'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!r.isDefault && (
                      <button type="button" onClick={() => handleSetDefaultResume(r.id)} className="btn-secondary px-2.5 py-1.5 text-xs">
                        Set Default
                      </button>
                    )}
                    <a
                      href={buildApiUrl(`/resumes/${r.id}/download`)}
                      className="btn-secondary px-2.5 py-1.5 text-xs"
                      title="Download"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleDeleteResume(r.id)}
                      className="rounded-xl border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                      title="Delete resume"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Main Profile Form */}
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <div className="card-surface p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-slate-900">Personal &amp; Academic Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
                <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
                <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-field" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Professional Headline</label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g. MCA Graduate | Java Spring Boot & React Developer"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Current City / Location</label>
                <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Bengaluru, India" className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Experience (Years)</label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Primary University / College</label>
                <input type="text" value={university} onChange={(e) => setUniversity(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Highest Degree</label>
                <input type="text" value={degree} onChange={(e) => setDegree(e.target.value)} placeholder="MCA / B.Tech" className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Field of Study</label>
                <input type="text" value={fieldOfStudy} onChange={(e) => setFieldOfStudy(e.target.value)} placeholder="Computer Science" className="input-field" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Grad Year</label>
                  <input type="number" value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} placeholder="2026" className="input-field" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">CGPA</label>
                  <input type="number" step="0.01" max="10" value={cgpa} onChange={(e) => setCgpa(e.target.value)} placeholder="8.9" className="input-field" />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">Bio / Summary</label>
                <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">LinkedIn URL</label>
                <input type="url" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">GitHub URL</label>
                <input type="url" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Portfolio URL</label>
                <input type="url" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} className="input-field" />
              </div>
              <div className="flex items-center gap-2.5 pt-6">
                <input
                  id="openToWork"
                  type="checkbox"
                  checked={openToWork}
                  onChange={(e) => setOpenToWork(e.target.checked)}
                  className="h-4 w-4 rounded text-indigo-600"
                />
                <label htmlFor="openToWork" className="text-sm font-medium text-slate-700">
                  Open to new job &amp; internship opportunities
                </label>
              </div>
            </div>
          </div>

          {/* Skills Section */}
          <div className="card-surface p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">Technical &amp; Professional Skills</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="Add a skill (e.g. Spring Boot, React, MySQL)..."
                className="input-field"
              />
              <button type="button" onClick={addSkill} className="btn-secondary shrink-0">
                <Plus className="h-4 w-4" /> Add Skill
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
                >
                  {s}
                  <button type="button" onClick={() => removeSkill(s)} className="text-indigo-400 hover:text-indigo-900">
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
              {skills.length === 0 && <p className="text-xs text-slate-400">No skills added yet.</p>}
            </div>
          </div>

          {/* Education & Experience Entries */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card-surface p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                  <GraduationCap className="h-4.5 w-4.5 text-indigo-600" /> Education History
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setEducations([
                      ...educations,
                      { institution: '', degree: '', fieldOfStudy: '', startYear: 2022, endYear: 2026, grade: '' },
                    ])
                  }
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
              {educations.map((ed, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                  <div className="flex justify-between gap-2">
                    <input
                      type="text"
                      required
                      value={ed.institution}
                      onChange={(e) => {
                        const copy = [...educations];
                        copy[idx].institution = e.target.value;
                        setEducations(copy);
                      }}
                      placeholder="Institution"
                      className="input-field text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setEducations(educations.filter((_, i) => i !== idx))}
                      className="text-rose-500 hover:text-rose-700 px-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={ed.degree}
                      onChange={(e) => {
                        const copy = [...educations];
                        copy[idx].degree = e.target.value;
                        setEducations(copy);
                      }}
                      placeholder="Degree (e.g. MCA)"
                      className="input-field text-xs"
                    />
                    <input
                      type="text"
                      value={ed.grade || ''}
                      onChange={(e) => {
                        const copy = [...educations];
                        copy[idx].grade = e.target.value;
                        setEducations(copy);
                      }}
                      placeholder="CGPA / %"
                      className="input-field text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="card-surface p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900">Work &amp; Internship Experience</h2>
                <button
                  type="button"
                  onClick={() =>
                    setExperiences([
                      ...experiences,
                      { title: '', companyName: '', location: '', startDate: '', endDate: '', description: '' },
                    ])
                  }
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
              {experiences.map((ex, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                  <div className="flex justify-between gap-2">
                    <input
                      type="text"
                      required
                      value={ex.title}
                      onChange={(e) => {
                        const copy = [...experiences];
                        copy[idx].title = e.target.value;
                        setExperiences(copy);
                      }}
                      placeholder="Role Title"
                      className="input-field text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setExperiences(experiences.filter((_, i) => i !== idx))}
                      className="text-rose-500 hover:text-rose-700 px-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={ex.companyName}
                      onChange={(e) => {
                        const copy = [...experiences];
                        copy[idx].companyName = e.target.value;
                        setExperiences(copy);
                      }}
                      placeholder="Company Name"
                      className="input-field text-xs"
                    />
                    <input
                      type="text"
                      value={ex.startDate || ''}
                      onChange={(e) => {
                        const copy = [...experiences];
                        copy[idx].startDate = e.target.value;
                        setExperiences(copy);
                      }}
                      placeholder="Dates (e.g. May-Aug 2025)"
                      className="input-field text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={ex.description || ''}
                    onChange={(e) => {
                      const copy = [...experiences];
                      copy[idx].description = e.target.value;
                      setExperiences(copy);
                    }}
                    placeholder="Key impact & tech stack..."
                    className="input-field text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary px-8 py-3">
              <Save className="h-4 w-4" />
              {saving ? 'Saving Changes...' : 'Save Full Profile'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};
