import { apiClient } from './client';
import type {
  AdminDashboard,
  Application,
  ApplicationMessage,
  ApplicationStatus,
  AtsAnalysis,
  AuthResponse,
  Company,
  EmploymentType,
  ExperienceLevel,
  ForgotPasswordResponse,
  Interview,
  InterviewMode,
  InterviewPrep,
  InterviewStatus,
  Job,
  JobSkill,
  JobStatus,
  Notification,
  PageResponse,
  PublicStats,
  RecruiterDashboard,
  RecruiterProfile,
  ReportStatus,
  ReportTargetType,
  ReportedContent,
  Resume,
  Role,
  StudentDashboard,
  StudentProfile,
  UserSummary,
  WorkMode,
} from '../types';

export const authApi = {
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    role: Role;
    companyName?: string;
    designation?: string;
  }) => apiClient.post<AuthResponse>('/auth/register', payload).then((r) => r.data),

  login: (payload: { email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/login', payload).then((r) => r.data),

  refresh: () => apiClient.post<AuthResponse>('/auth/refresh').then((r) => r.data),

  logout: () => apiClient.post('/auth/logout').then((r) => r.data),

  forgotPassword: (email: string) =>
    apiClient.post<ForgotPasswordResponse>('/auth/forgot-password', { email }).then((r) => r.data),

  resetPassword: (payload: { email: string; code: string; newPassword: string }) =>
    apiClient.post<{ message: string }>('/auth/reset-password', payload).then((r) => r.data),

  me: () => apiClient.get<UserSummary>('/auth/me').then((r) => r.data),
};

export const publicApi = {
  stats: () => apiClient.get<PublicStats>('/public/stats').then((r) => r.data),
  topCompanies: () => apiClient.get<Company[]>('/companies/top').then((r) => r.data),
  companies: (params?: { search?: string; page?: number; size?: number }) =>
    apiClient.get<PageResponse<Company>>('/companies', { params }).then((r) => r.data),
  skills: (q?: string) => apiClient.get<string[]>('/skills', { params: { q } }).then((r) => r.data),
};

export const jobsApi = {
  search: (params: {
    keyword?: string;
    location?: string;
    skill?: string;
    workMode?: WorkMode | '';
    employmentType?: EmploymentType | '';
    experienceLevel?: ExperienceLevel | '';
    minSalary?: number | '';
    page?: number;
    size?: number;
    sortBy?: string;
  }) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    return apiClient.get<PageResponse<Job>>('/jobs', { params: cleanParams }).then((r) => r.data);
  },
  featured: () => apiClient.get<Job[]>('/jobs/featured').then((r) => r.data),
  getById: (id: number | string) => apiClient.get<Job>(`/jobs/${id}`).then((r) => r.data),
  interviewPrep: (id: number | string) => apiClient.get<InterviewPrep>(`/jobs/${id}/interview-prep`).then((r) => r.data),
};

export const studentApi = {
  dashboard: () => apiClient.get<StudentDashboard>('/student/dashboard').then((r) => r.data),
  getProfile: () => apiClient.get<StudentProfile>('/student/profile').then((r) => r.data),
  updateProfile: (payload: Partial<StudentProfile>) =>
    apiClient.put<StudentProfile>('/student/profile', payload).then((r) => r.data),
  uploadResume: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient
      .post<Resume>('/student/resumes', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  confirmParsedSkills: (resumeId: number, skills: string[]) =>
    apiClient.post<StudentProfile>(`/student/resumes/${resumeId}/confirm-skills`, skills).then((r) => r.data),
  setDefaultResume: (resumeId: number) =>
    apiClient.patch<Resume>(`/student/resumes/${resumeId}/default`).then((r) => r.data),
  deleteResume: (resumeId: number) => apiClient.delete(`/student/resumes/${resumeId}`).then((r) => r.data),
  recommendedJobs: () => apiClient.get<Job[]>('/student/recommended-jobs').then((r) => r.data),
  savedJobs: (page = 0, size = 12) =>
    apiClient.get<PageResponse<Job>>('/student/saved-jobs', { params: { page, size } }).then((r) => r.data),
  toggleSaveJob: (jobId: number) =>
    apiClient.post<{ jobId: number; saved: boolean }>(`/student/saved-jobs/${jobId}`).then((r) => r.data),
  recentlyViewed: () => apiClient.get<Job[]>('/student/recently-viewed').then((r) => r.data),
  apply: (payload: { jobId: number; resumeId?: number | null; coverLetter?: string }) =>
    apiClient.post<Application>('/student/applications', payload).then((r) => r.data),
  applications: (page = 0, size = 12) =>
    apiClient.get<PageResponse<Application>>('/student/applications', { params: { page, size } }).then((r) => r.data),
  interviews: (page = 0, size = 12) =>
    apiClient.get<PageResponse<Interview>>('/student/interviews', { params: { page, size } }).then((r) => r.data),
  analyzeAts: (payload: { jobId: number; resumeId?: number | null; customResumeText?: string }) =>
    apiClient.post<AtsAnalysis>('/student/ats-analyze', payload).then((r) => r.data),
};

export const messagesApi = {
  list: (applicationId: number) =>
    apiClient.get<ApplicationMessage[]>(`/applications/${applicationId}/messages`).then((r) => r.data),
  send: (applicationId: number, content: string) =>
    apiClient.post<ApplicationMessage>(`/applications/${applicationId}/messages`, { content }).then((r) => r.data),
};

export interface JobUpsertPayload {
  title: string;
  description: string;
  responsibilities?: string;
  requirements?: string;
  location: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  minExperienceYears?: number;
  maxExperienceYears?: number;
  salaryMin?: number | null;
  salaryMax?: number | null;
  currency?: string;
  openings?: number;
  minCgpa?: number | null;
  eligibleGradYear?: number | null;
  deadline?: string | null;
  status?: JobStatus;
  externalApplyUrl?: string | null;
  skills: JobSkill[];
}

export const recruiterApi = {
  dashboard: () => apiClient.get<RecruiterDashboard>('/recruiter/dashboard').then((r) => r.data),
  getProfile: () => apiClient.get<RecruiterProfile>('/recruiter/profile').then((r) => r.data),
  updateProfile: (payload: {
    fullName?: string;
    phone?: string;
    designation?: string;
    department?: string;
    bio?: string;
    linkedinUrl?: string;
  }) => apiClient.put<RecruiterProfile>('/recruiter/profile', payload).then((r) => r.data),
  updateCompany: (payload: {
    name: string;
    industry?: string;
    companySize?: string;
    website?: string;
    hrEmail?: string;
    headquarters?: string;
    description?: string;
    logoUrl?: string;
    foundedYear?: number | null;
  }) => apiClient.put<Company>('/recruiter/company', payload).then((r) => r.data),
  sendTestEmail: () =>
    apiClient
      .post<{ smtpReady: boolean; sent: boolean; recipient: string; message: string }>('/recruiter/company/test-email')
      .then((r) => r.data),
  myJobs: (page = 0, size = 12) =>
    apiClient.get<PageResponse<Job>>('/recruiter/jobs', { params: { page, size } }).then((r) => r.data),
  createJob: (payload: JobUpsertPayload) => apiClient.post<Job>('/recruiter/jobs', payload).then((r) => r.data),
  updateJob: (id: number, payload: JobUpsertPayload) =>
    apiClient.put<Job>(`/recruiter/jobs/${id}`, payload).then((r) => r.data),
  deleteJob: (id: number) => apiClient.delete(`/recruiter/jobs/${id}`).then((r) => r.data),
  applicants: (params: {
    jobId?: number | '';
    status?: ApplicationStatus | '';
    search?: string;
    page?: number;
    size?: number;
  }) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    return apiClient.get<PageResponse<Application>>('/recruiter/applicants', { params: cleanParams }).then((r) => r.data);
  },
  updateApplicantStatus: (id: number, payload: { status: ApplicationStatus; recruiterNotes?: string }) =>
    apiClient.patch<Application>(`/recruiter/applicants/${id}/status`, payload).then((r) => r.data),
  interviews: (page = 0, size = 12) =>
    apiClient.get<PageResponse<Interview>>('/recruiter/interviews', { params: { page, size } }).then((r) => r.data),
  scheduleInterview: (payload: {
    applicationId: number;
    scheduledDate: string;
    startTime: string;
    durationMinutes?: number;
    mode: InterviewMode;
    meetingLink?: string;
    locationAddress?: string;
    interviewerName?: string;
    notes?: string;
  }) => apiClient.post<Interview>('/recruiter/interviews', payload).then((r) => r.data),
  updateInterview: (
    id: number,
    payload: {
      scheduledDate?: string;
      startTime?: string;
      durationMinutes?: number;
      mode?: InterviewMode;
      meetingLink?: string;
      locationAddress?: string;
      interviewerName?: string;
      notes?: string;
      status?: InterviewStatus;
    }
  ) => apiClient.patch<Interview>(`/recruiter/interviews/${id}`, payload).then((r) => r.data),
};

export const notificationsApi = {
  list: (page = 0, size = 15) =>
    apiClient.get<PageResponse<Notification>>('/notifications', { params: { page, size } }).then((r) => r.data),
  unreadCount: () => apiClient.get<{ unreadCount: number }>('/notifications/unread-count').then((r) => r.data),
  markRead: (id: number) => apiClient.patch<Notification>(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => apiClient.patch<{ markedRead: number }>('/notifications/read-all').then((r) => r.data),
};

export const reportsApi = {
  submit: (payload: { targetType: ReportTargetType; targetId: number; reason: string; details?: string }) =>
    apiClient.post<ReportedContent>('/reports', payload).then((r) => r.data),
};

export const adminApi = {
  dashboard: () => apiClient.get<AdminDashboard>('/admin/dashboard').then((r) => r.data),
  users: (params: { role?: Role | ''; search?: string; page?: number; size?: number }) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    return apiClient.get<PageResponse<UserSummary>>('/admin/users', { params: cleanParams }).then((r) => r.data);
  },
  toggleUserActive: (id: number) =>
    apiClient.patch<UserSummary>(`/admin/users/${id}/toggle-active`).then((r) => r.data),
  companies: (params: { search?: string; page?: number; size?: number }) =>
    apiClient.get<PageResponse<Company>>('/admin/companies', { params }).then((r) => r.data),
  toggleCompanyVerify: (id: number) =>
    apiClient.patch<Company>(`/admin/companies/${id}/toggle-verify`).then((r) => r.data),
  jobs: (page = 0, size = 12) =>
    apiClient.get<PageResponse<Job>>('/admin/jobs', { params: { page, size } }).then((r) => r.data),
  syncLiveJobs: () =>
    apiClient
      .post<{ syncedCount: number; skippedDuplicates: number; source: string; message: string }>('/admin/jobs/sync-live')
      .then((r) => r.data),
  updateJobStatus: (id: number, status: JobStatus) =>
    apiClient.patch<Job>(`/admin/jobs/${id}/status`, null, { params: { status } }).then((r) => r.data),
  deleteJob: (id: number) => apiClient.delete(`/admin/jobs/${id}`).then((r) => r.data),
  applications: (page = 0, size = 12) =>
    apiClient.get<PageResponse<Application>>('/admin/applications', { params: { page, size } }).then((r) => r.data),
  reports: (params: { status?: ReportStatus | ''; page?: number; size?: number }) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    return apiClient.get<PageResponse<ReportedContent>>('/admin/reports', { params: cleanParams }).then((r) => r.data);
  },
  resolveReport: (id: number, payload: { status: ReportStatus; adminNotes?: string }) =>
    apiClient.patch<ReportedContent>(`/admin/reports/${id}`, payload).then((r) => r.data),
};
