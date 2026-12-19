# NexHire — Next-gen talent intelligence

NexHire (formerly SmartHire) is a full-stack recruitment and internship platform built with **React, TypeScript, Tailwind CSS, Java 21, Spring Boot 3, Spring Security (JWT), Hibernate/JPA, and MySQL 8.4**. It connects **Students/Candidates**, **Recruiters**, and **Platform Administrators** with automated PDF/DOCX resume parsing, ATS keyword scoring, blind screening, role-specific interview prep, and real-time messaging.

---

## Key Features

- **Role-Based Access Control (RBAC)**: Dedicated portals and permissions for `STUDENT`, `RECRUITER`, and `ADMIN`.
- **Secure Authentication**: BCrypt password hashing + stateless JWT tokens issued via HttpOnly cookies and Bearer headers.
- **Smart Resume Parsing**: Uploads `.pdf` (Apache PDFBox) and `.docx` (Apache POI) resumes, extracts skills and education lines, and lets candidates review & merge extracted skills into their profile.
- **Transparent Skill Match Engine**: Calculates weighted skill-match percentages and highlights `matchedSkills` vs `missingSkills` on every job card and detail page.
- **End-to-End Recruitment Pipeline**: One-click applications (with DB + service-level duplicate prevention), status progression (`APPLIED -> UNDER_REVIEW -> SHORTLISTED -> INTERVIEW_SCHEDULED -> SELECTED / REJECTED`), interview scheduling with meeting links, and persistent notifications.
- **Admin Governance & Analytics**: Monthly growth charts, pipeline distribution, user activation/deactivation, company verification, job moderation, and reported-content resolution.

---

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Axios, React Router, Lucide Icons
- **Backend**: Java 21, Spring Boot 3.4.5, Spring Security, JWT (`jjwt`), Spring Data JPA, Hibernate, Apache PDFBox, Apache POI, SpringDoc OpenAPI
- **Database**: MySQL 8.4

---

## Project Structure

```text
smarthire/
├── .env.example
├── README.md
├── database/
│   └── schema.sql
├── docs/
│   └── API_DOCUMENTATION.md
├── postman/
│   └── SmartHire_API_Collection.json
├── backend/
│   ├── pom.xml
│   ├── .env.example
│   └── src/main/java/com/smarthire/...
└── frontend/
    ├── package.json
    ├── vite.config.ts
    └── src/...
```

---

## Setup Instructions

### 1. Database Setup (MySQL 8.4)
Run the schema script in MySQL:
```sql
SOURCE database/schema.sql;
```
Or ensure MySQL is running and create a `.env` file in `smarthire/backend/.env` (copy from `backend/.env.example`) with your MySQL credentials (`createDatabaseIfNotExist=true` is enabled in the JDBC URL):
```properties
DB_URL=jdbc:mysql://localhost:3306/smarthire?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata&createDatabaseIfNotExist=true
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
JWT_SECRET=404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970

# Optional: Enable Real SMTP Emails (e.g. Gmail 16-char App Password)
MAIL_ENABLED=true
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=your_email@gmail.com
MAIL_PASSWORD=your_16_char_app_password
MAIL_FROM=your_email@gmail.com
```

### 2. Run the Backend
```bash
cd smarthire/backend
mvn spring-boot:run
```
Backend runs on `http://localhost:8080`. Swagger UI is available at `http://localhost:8080/swagger-ui.html`.

On first boot (when `users` table is empty), `DataSeeder` populates realistic companies, skills, sample jobs, and demo accounts:
- **Student**: `student@smarthire.io` / `Student@123`
- **Recruiter**: `recruiter@smarthire.io` / `Recruiter@123`
- **Admin**: `admin@smarthire.io` / `Admin@123`

### 3. Run the Frontend
```bash
cd smarthire/frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173` and proxies `/api/*` requests directly to `http://localhost:8080`.

### 4. Run Automated Backend Integration Tests
```bash
cd smarthire/backend
mvn test
```

### 5. Import Postman Collection
Import `smarthire/postman/SmartHire_API_Collection.json` into Postman. Running any of the Login requests (`Login Student`, `Login Recruiter`, `Login Admin`) automatically saves the JWT token into the collection variables for all protected endpoints.
