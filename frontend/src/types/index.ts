export type Role = 'STUDENT' | 'RECRUITER' | 'ADMIN';
export type WorkMode = 'REMOTE' | 'HYBRID' | 'ONSITE';
export type EmploymentType = 'FULL_TIME' | 'INTERNSHIP' | 'PART_TIME' | 'CONTRACT';
export type ExperienceLevel = 'FRESHER' | 'JUNIOR' | 'MID' | 'SENIOR';
export type JobStatus = 'ACTIVE' | 'PAUSED' | 'CLOSED';
export type ApplicationStatus =
  | 'APPLIED'
  | 'UNDER_REVIEW'
  | 'SHORTLISTED'
  | 'INTERVIEW_SCHEDULED'
  | 'SELECTED'
  | 'REJECTED';
export type InterviewMode = 'ONLINE' | 'ONSITE' | 'PHONE';
export type InterviewStatus = 'SCHEDULED' | 'RESCHEDULED' | 'COMPLETED' | 'CANCELLED';
export type NotificationType = 'APPLICATION_UPDATE' | 'INTERVIEW_SCHEDULED' | 'JOB_MATCH' | 'SYSTEM' | 'REPORT';
export type ReportTargetType = 'JOB' | 'COMPANY' | 'USER';
export type ReportStatus = 'OPEN' | 'RESOLVED' | 'DISMISSED';

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface UserSummary {
  id: number;
  email: string;
  fullName: string;
  phone?: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface AuthResponse {
  tokenType: string;
  accessToken: string;
  user: UserSummary;
}

export interface ForgotPasswordResponse {
  message: string;
  emailSent: boolean;
  previewCode?: string | null;
  expiresInMinutes: number;
}

export interface Company {
  id: number;
  name: string;
  slug: string;
  industry?: string;
  companySize?: string;
  website?: string;
  hrEmail?: string;
  headquarters?: string;
  description?: string;
  logoUrl?: string;
  foundedYear?: number;
  verified: boolean;
  activeJobsCount: number;
  createdAt: string;
}

export interface JobSkill {
  name: string;
  required: boolean;
}

export interface Job {
  id: number;
  title: string;
  description: string;
  responsibilities?: string;
  requirements?: string;
  location: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  minExperienceYears: number;
  maxExperienceYears: number;
  salaryMin?: number;
  salaryMax?: number;
  currency: string;
  openings: number;
  minCgpa?: number | null;
  eligibleGradYear?: number | null;
  deadline?: string;
  status: JobStatus;
  viewsCount: number;
  applicantsCount: number;
  externalApplyUrl?: string | null;
  sourceType?: string;
  company: Company;
  recruiterId: number;
  recruiterName: string;
  skills: JobSkill[];
  matchPercentage?: number | null;
  matchedSkills: string[];
  missingSkills: string[];
  eligible?: boolean | null;
  eligibilityReason?: string | null;
  saved: boolean;
  applied: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Education {
  id?: number;
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  startYear?: number;
  endYear?: number;
  grade?: string;
}

export interface Experience {
  id?: number;
  title: string;
  companyName: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  currentlyWorking?: boolean;
  description?: string;
}

export interface Resume {
  id: number;
  fileName: string;
  fileType: string;
  fileSize: number;
  parsedSkills: string[];
  parsedEducation?: string;
  parsedSummary?: string;
  isDefault: boolean;
  uploadedAt: string;
}

export interface StudentProfile {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phone?: string;
  headline?: string;
  bio?: string;
  university?: string;
  degree?: string;
  fieldOfStudy?: string;
  graduationYear?: number;
  cgpa?: number;
  location?: string;
  experienceYears: number;
  portfolioUrl?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  openToWork: boolean;
  profileCompletion: number;
  skills: string[];
  educations: Education[];
  experiences: Experience[];
  resumes: Resume[];
}

export interface CandidateSummary {
  studentProfileId: number;
  userId: number;
  fullName: string;
  email: string;
  phone?: string;
  headline?: string;
  university?: string;
  degree?: string;
  graduationYear?: number;
  cgpa?: number;
  location?: string;
  experienceYears: number;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  skills: string[];
}

export interface Application {
  id: number;
  jobId: number;
  jobTitle: string;
  jobLocation: string;
  companyName: string;
  companyLogoUrl?: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  status: ApplicationStatus;
  matchScore: number;
  coverLetter?: string;
  recruiterNotes?: string;
  resumeId?: number;
  resumeFileName?: string;
  candidate: CandidateSummary;
  appliedAt: string;
  updatedAt: string;
}

export interface Interview {
  id: number;
  applicationId: number;
  jobId: number;
  jobTitle: string;
  companyName: string;
  candidateName: string;
  candidateEmail: string;
  scheduledDate: string;
  startTime: string;
  durationMinutes: number;
  mode: InterviewMode;
  meetingLink?: string;
  locationAddress?: string;
  interviewerName?: string;
  notes?: string;
  status: InterviewStatus;
  createdAt: string;
}

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: NotificationType;
  referenceId?: number;
  isRead: boolean;
  createdAt: string;
}

export interface StudentDashboard {
  profile: StudentProfile;
  totalApplications: number;
  shortlistedCount: number;
  interviewCount: number;
  savedJobsCount: number;
  unreadNotifications: number;
  recentApplications: Application[];
  upcomingInterviews: Interview[];
  recommendedJobs: Job[];
  savedJobs: Job[];
  recentlyViewedJobs: Job[];
}

export interface RecruiterProfile {
  id: number;
  userId: number;
  fullName: string;
  email: string;
  phone?: string;
  designation?: string;
  department?: string;
  bio?: string;
  linkedinUrl?: string;
  verified: boolean;
  company?: Company | null;
}

export interface JobPerformance {
  jobId: number;
  title: string;
  status: JobStatus;
  viewsCount: number;
  applicantsCount: number;
}

export interface RecruiterDashboard {
  profile: RecruiterProfile;
  activeJobsCount: number;
  totalJobsCount: number;
  totalApplicants: number;
  shortlistedCount: number;
  scheduledInterviewsCount: number;
  unreadNotifications: number;
  jobPerformance: JobPerformance[];
  recentApplications: Application[];
}

export interface PublicStats {
  totalJobs: number;
  totalCompanies: number;
  totalStudents: number;
  totalApplications: number;
}

export interface MonthlyTrendPoint {
  label: string;
  users: number;
  jobs: number;
  applications: number;
}

export interface AdminDashboard {
  totalUsers: number;
  totalStudents: number;
  totalRecruiters: number;
  activeJobs: number;
  totalJobs: number;
  totalCompanies: number;
  totalApplications: number;
  scheduledInterviews: number;
  openReports: number;
  applicationStatusBreakdown: Record<string, number>;
  jobTypeBreakdown: Record<string, number>;
  monthlyTrends: MonthlyTrendPoint[];
}

export interface ReportedContent {
  id: number;
  reporterUserId: number;
  reporterName: string;
  targetType: ReportTargetType;
  targetId: number;
  targetSummary: string;
  reason: string;
  details?: string;
  status: ReportStatus;
  adminNotes?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface AtsAnalysis {
  jobId: number;
  jobTitle: string;
  companyName: string;
  resumeName: string;
  atsScore: number;
  keywordMatchRate: number;
  wordCount: number;
  hasQuantifiedImpact: boolean;
  hasActionVerbs: boolean;
  matchedKeywords: string[];
  missingKeywords: string[];
  suggestions: string[];
}

export interface PrepQuestion {
  category: string;
  topic: string;
  question: string;
  hint: string;
}

export interface InterviewPrep {
  jobId: number;
  jobTitle: string;
  companyName: string;
  focusTopics: string[];
  questions: PrepQuestion[];
  checklist: string[];
}

export interface ApplicationMessage {
  id: number;
  applicationId: number;
  senderUserId: number;
  senderName: string;
  senderRole: Role;
  content: string;
  createdAt: string;
}
