# SmartHire REST API Documentation

Base URL: `http://localhost:8080/api`  
Interactive OpenAPI / Swagger UI: `http://localhost:8080/swagger-ui.html`

Authentication uses JWT delivered via **HttpOnly cookies** (`smarthire_access_token`, `smarthire_refresh_token`) and/or `Authorization: Bearer <token>`.

---

## 1. Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register `STUDENT` or `RECRUITER` account (BCrypt password hashing) |
| POST | `/api/auth/login` | Public | Authenticate user and issue JWT access + refresh tokens |
| POST | `/api/auth/refresh` | Public | Rotate access token using HttpOnly refresh cookie |
| POST | `/api/auth/logout` | Public | Clear authentication cookies |
| POST | `/api/auth/forgot-password` | Public | Issue a 6-digit verification code (emailed via SMTP when configured) |
| POST | `/api/auth/reset-password` | Public | Verify 6-digit code and set a new BCrypt-hashed password |
| GET | `/api/auth/me` | Authenticated | Return current user summary |

## 2. Public Discovery (`/api/public`, `/api/jobs`, `/api/companies`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/public/stats` | Live counts of active jobs, companies, students, and applications |
| GET | `/api/jobs` | Paginated search with `keyword`, `location`, `skill`, `workMode`, `employmentType`, `experienceLevel`, `minSalary`, `sortBy` |
| GET | `/api/jobs/featured` | Top 6 active job listings |
| GET | `/api/jobs/{id}` | Job details (increments views, logs recently viewed for students, returns match & campus eligibility breakdown) |
| GET | `/api/jobs/{id}/interview-prep` | Role-specific technical/behavioral interview questions & prep checklist |
| GET | `/api/companies/top` | Top verified companies |
| GET | `/api/skills?q=` | Search normalized skill taxonomy |

## 3. Student Endpoints (`/api/student` — `ROLE_STUDENT`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/student/dashboard` | Personalized stats, profile strength, recommended jobs, applications, interviews |
| GET / PUT | `/api/student/profile` | Fetch or update personal, academic, skills, education, and experience details |
| POST | `/api/student/resumes` | Multipart upload (`.pdf` / `.docx`) + automatic skill/education extraction |
| POST | `/api/student/resumes/{id}/confirm-skills` | Confirm extracted skills from parsed resume into profile |
| PATCH | `/api/student/resumes/{id}/default` | Mark resume as default |
| DELETE | `/api/student/resumes/{id}` | Delete uploaded resume |
| GET | `/api/student/recommended-jobs` | Active jobs sorted by transparent skill-match percentage |
| GET / POST | `/api/student/saved-jobs` / `/{jobId}` | List or toggle saved jobs |
| GET | `/api/student/recently-viewed` | Recently viewed jobs |
| POST / GET | `/api/student/applications` | Submit application (duplicate-guarded) or list my applications |
| GET | `/api/student/interviews` | List scheduled interviews |
| POST | `/api/student/ats-analyze` | Scan resume or custom text against a target job description for ATS score & missing keywords |

## 4. Recruiter Endpoints (`/api/recruiter` — `ROLE_RECRUITER`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/recruiter/dashboard` | Active jobs, applicants, shortlisted, interviews, job performance |
| GET / PUT | `/api/recruiter/profile` | View or update recruiter profile |
| PUT | `/api/recruiter/company` | Create or update company profile |
| GET / POST | `/api/recruiter/jobs` | List recruiter jobs or publish a new job |
| PUT / DELETE | `/api/recruiter/jobs/{id}` | Edit or delete owned job listing |
| GET | `/api/recruiter/applicants` | Filter applicants by `jobId`, `status`, and `search` |
| PATCH | `/api/recruiter/applicants/{id}/status` | Update status (`APPLIED`, `UNDER_REVIEW`, `SHORTLISTED`, `INTERVIEW_SCHEDULED`, `SELECTED`, `REJECTED`) & notes |
| GET / POST | `/api/recruiter/interviews` | List or schedule interview (notifies student) |
| PATCH | `/api/recruiter/interviews/{id}` | Update interview schedule/status |

## 5. Admin Endpoints (`/api/admin` — `ROLE_ADMIN`)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/dashboard` | Platform KPIs, 6-month trends, application & job type breakdowns |
| GET | `/api/admin/users` | Search/filter users by role |
| PATCH | `/api/admin/users/{id}/toggle-active` | Activate or deactivate user accounts |
| GET / PATCH | `/api/admin/companies` / `/{id}/toggle-verify` | List and verify/unverify companies |
| GET / PATCH / DELETE | `/api/admin/jobs` | Moderate job statuses or delete listings |
| GET / PATCH | `/api/admin/reports` / `/{id}` | Review and resolve/dismiss reported content |

## 6. Shared Endpoints (Authenticated)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/notifications` & `/unread-count` | Fetch user notifications and unread badge count |
| PATCH | `/api/notifications/{id}/read` & `/read-all` | Mark notification(s) as read |
| GET | `/api/resumes/{id}/download` | Download resume PDF/DOCX (owner, hiring recruiter, or admin) |
| POST | `/api/reports` | Report job, company, or user |
| GET / POST | `/api/applications/{id}/messages` | Read or send in-app messages between the hiring recruiter and candidate |
