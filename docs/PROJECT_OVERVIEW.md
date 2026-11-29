# Project Overview

## 1. Abstract

The Student Management System is a web application for a college. It replaces paper registers and spreadsheets with one online portal. The admin manages students, teachers, classes, subjects and notices. Teachers mark attendance and enter marks. Students see their attendance, marks and notices, and download a report card as a PDF. Students with attendance below 75% are highlighted so that action can be taken early.

The project uses the MERN stack (MongoDB, Express, React, Node.js). It is designed to run free on MongoDB Atlas (M0) and the AWS free tier.

## 2. Features by role

| Role | Features |
|------|----------|
| Admin | Dark-sidebar control centre: college-wide KPIs, 30-day attendance trend, class-wise attendance, students by course, gender ratio, grade spread and the lowest-attendance list. Students CRUD with search/filters, **bulk CSV import**, **password reset** and a full student profile. Teachers CRUD with password reset. Classes with **semester (1-8) and batch**, **promote to next semester**, subjects per semester with credits, teacher assignment. **Reports**: class and department comparison, toppers, CSV export. Notices **targeted** to everyone, teachers, students or one class |
| Teacher | Teal sidebar with a "today" card. Dashboard with to-do list for today, 14-day attendance trend, per-subject cards (attendance, average, pass rate), grade donut and at-risk students. Mark attendance **per lecture (period 1-8)**, **monthly attendance register** with Excel export, enter marks, **class performance** (average, median, topper, fail list, grade spread, below 75%) with Excel/PDF export, **My Students** list with search, sort and at-risk filter, and each student's full profile |
| Student | Top navbar plus mobile bottom tabs. Dashboard with CGPA, attendance ring, "lectures needed to reach 75%", marks vs attendance radar, SGPA trend, recent absences. **Date-wise attendance calendar**, **semester-wise results with SGPA/CGPA** and a report card PDF per semester, own profile, notices |
| Parent | Amber top navbar. Logs in with the **guardian phone** (or email). Read-only view of each linked child: profile, CGPA, attendance, results, day-wise attendance calendar, recent absences and class notices. One parent can switch between several children. The admin creates the login from the Students page (default password, must change at first login) |

Common: JWT login/logout, role-based access on backend and frontend, validation on both sides, loading/empty/error states, responsive layout for mobile.

## 3. Tech stack and why

| Layer | Technology | Why |
|-------|------------|-----|
| Frontend | React + Vite | Component based UI, very fast dev server and build |
| Routing | React Router | Client-side pages and protected routes |
| HTTP | Axios | Simple API calls with interceptors for the JWT token |
| Styling | Tailwind CSS | Fast, consistent, responsive styling without writing much CSS |
| Charts | Recharts | Simple React chart components |
| PDF | jsPDF + autotable | Report card generated in the browser, no server load |
| Icons | lucide-react | Clean SVG icons |
| Backend | Node.js + Express | JavaScript on both sides, simple REST API |
| Database | MongoDB Atlas + Mongoose | Free cloud database, flexible documents, schema validation with Mongoose |
| Auth | JWT + bcrypt (bcryptjs) | Stateless login tokens, hashed passwords |

`bcryptjs` is a pure JavaScript version of bcrypt. It uses the same algorithm but needs no native build tools, so it installs easily on Windows and EC2.

## 4. Architecture

```mermaid
flowchart LR
  U[User browser] -->|HTTPS/HTTP| S3[React app<br/>S3 static website]
  U -->|REST API + JWT| API[Express API<br/>Node.js on EC2, PM2]
  API -->|Mongoose| DB[(MongoDB Atlas M0<br/>ap-south-1)]
```

The React app is a set of static files. It runs in the browser and calls the Express API. The API checks the JWT, checks the role, talks to MongoDB, and returns JSON.

## 5. Folder structure

```
student-management/
├── package.json          # install-all, dev, seed, build scripts
├── client/               # React app (Vite)
│   ├── .env.example      # VITE_API_URL
│   └── src/
│       ├── components/   # Layout, UI kit, SubjectPicker
│       ├── context/      # AuthContext, ToastContext
│       ├── lib/          # api (axios), useFetch, format helpers
│       └── pages/        # Login, Notices, admin/, teacher/, student/
├── server/               # Express API
│   ├── .env.example      # PORT, MONGO_URI, JWT_SECRET, CLIENT_URL
│   ├── seed/seed.js      # demo data generator
│   └── src/
│       ├── index.js      # app setup and route mounting
│       ├── middleware/   # auth (protect, allow), error handler
│       ├── models/       # Mongoose schemas
│       ├── routes/       # REST endpoints
│       └── utils/        # helpers and aggregations
└── docs/
```

## 6. Request flow: login to dashboard

1. User enters email and password on `/login`.
2. React sends `POST /api/auth/login`.
3. Server finds the user, compares the password with the bcrypt hash, and signs a JWT with the user id and role.
4. React saves the token in `localStorage` and redirects to `/admin`, `/teacher` or `/student` based on role.
5. The dashboard page calls for example `GET /api/dashboard/teacher`. Axios adds `Authorization: Bearer <token>`.
6. `protect` middleware verifies the token and loads the user. `allow('teacher')` checks the role.
7. The route runs MongoDB queries and aggregations and returns JSON.
8. React shows the data in cards, tables and charts.
9. If the token is invalid or expired, the API returns 401 and the app sends the user back to login.

## 7. Collections and relationships

| Collection | Main fields | Relationship |
|------------|-------------|--------------|
| users | name, email, password (hash), role, mustChangePassword | one per login |
| students | user, name, rollNo, email, phone, gender, dob, address, city, state, classRoom, course, year, section, guardianName, guardianPhone, admissionDate | 1:1 with users, many students to one class |
| teachers | user, name, email, phone, department, qualification, joiningDate | 1:1 with users |
| classrooms | course, section, batch, semester (1-8), year (= ceil(semester/2)); unique course + batch + section | has many students and subjects |
| subjects | name, code, classRoom, teacher, semester, credits | belongs to one class, taught by one teacher |
| attendances | classRoom, subject, date, period, records: [{ student, status }] | **one document per subject + date + lecture (period)** |
| marks | student, subject, internal, mid, final, total, percentage, grade | one per student + subject |
| notices | title, content, audience (all/teachers/students/class), classRoom, createdBy | created by admin, shown only to its audience |

Storing attendance as one document per class+subject+date (with an array of students) keeps the number of documents small. 500 students × 60 days × 5 subjects would be 150,000 documents the normal way, but here it is only about 3,300. The seeded database is around 10 MB, far below the 512 MB Atlas M0 limit.

## 8. API endpoints

All routes start with `/api`. Every route except login needs `Authorization: Bearer <token>`.

| Method | Route | Role | Purpose |
|--------|-------|------|---------|
| POST | /auth/login | Public | Log in, get JWT (rate limited: 10 failures / 15 min) |
| PUT | /auth/password | Any | Change own password |
| POST | /auth/reset-password/:userId | Admin | Reset a user to the default password |
| GET | /auth/me | Any | Current user and profile |
| GET | /students | Admin | List students (q, course, year, section, page, limit) |
| POST | /students/bulk | Admin | Import many students from CSV rows; returns created count and per-line errors |
| POST | /students | Admin | Create student and login |
| PUT | /students/:id | Admin | Update student |
| DELETE | /students/:id | Admin | Delete student, login, marks, attendance entries |
| GET | /teachers | Admin | List teachers with subject count |
| POST | /teachers | Admin | Create teacher and login |
| PUT | /teachers/:id | Admin | Update teacher |
| DELETE | /teachers/:id | Admin | Delete teacher, unassign subjects |
| GET | /classes | Admin, Teacher | List classes with counts |
| POST | /classes | Admin | Create class |
| PUT | /classes/:id | Admin | Update class |
| POST | /classes/:id/promote | Admin | Move class to the next semester |
| DELETE | /classes/:id | Admin | Delete empty class |
| GET | /subjects | Admin | List subjects (optional classRoom filter) |
| GET | /subjects/mine | Teacher | Subjects assigned to me |
| POST | /subjects | Admin | Create subject |
| PUT | /subjects/:id | Admin | Update subject / assign teacher |
| DELETE | /subjects/:id | Admin | Delete subject and its data |
| GET | /attendance/sheet | Teacher | Student list with status for subject + date |
| POST | /attendance | Teacher | Save attendance for subject + date |
| GET | /attendance/register | Teacher, Admin | Monthly register (subject, month=YYYY-MM) |
| GET | /attendance/me | Student | My subject-wise and overall attendance |
| GET | /attendance/me/log | Student | My date-wise attendance for a month |
| GET | /marks/subject/:id | Teacher | Marks sheet for a subject |
| PUT | /marks/subject/:id | Teacher | Save marks for a subject |
| GET | /profile/me | Student | My profile, attendance and all semester results (SGPA/CGPA) |
| GET | /profile/student/:id | Admin, Teacher | A student's full profile |
| GET | /reports/subject/:id | Teacher, Admin | Marks analysis for one subject |
| GET | /reports/my-students | Teacher | All students in my classes with attendance and marks |
| GET | /reports/overview | Admin | Class and department comparison, toppers |
| GET | /notices | Any | Notices meant for me, newest first |
| POST | /notices | Admin | Create notice |
| PUT | /notices/:id | Admin | Update notice |
| DELETE | /notices/:id | Admin | Delete notice |
| GET | /dashboard/admin | Admin | Totals, attendance trend, grades, students below 75% |
| GET | /dashboard/teacher | Teacher | My subjects, pending attendance today |
| GET | /dashboard/student | Student | My attendance, latest marks, notices |
| GET | /parent/children | Parent | My linked children |
| GET | /parent/children/:id | Parent | Child profile, attendance and results (own child only) |
| GET | /parent/children/:id/attendance-log | Parent | Day-wise attendance for a month |
| GET | /parent/children/:id/absences | Parent | Last 8 absences |
| POST | /students/:id/parent | Admin | Create or link the parent login from guardian phone |
| GET | /health | Public | Health check |

Marks: internal is out of 20, mid out of 30, final out of 50 (total 100). Grades: O ≥ 90, A+ ≥ 80, A ≥ 70, B+ ≥ 60, B ≥ 50, C ≥ 40, F < 40.

## 9. Run locally

1. Install Node.js 20 or newer.
2. Create a free MongoDB Atlas M0 cluster, a database user, and allow your IP (see DEPLOY_AWS.md, Part 2).
3. In the project folder run `npm run install-all`.
4. Copy `server/.env.example` to `server/.env`. Fill `MONGO_URI` and a long random `JWT_SECRET`.
5. Copy `client/.env.example` to `client/.env` (default points to `http://localhost:5000/api`).
6. Run `npm run seed` to load demo data (about 500 students). It takes a few seconds to a couple of minutes depending on your internet.
7. Run `npm run dev`. Open http://localhost:5173 and log in with a demo account from the README.

## 10. AWS deployment summary

- Region: **ap-south-1 (Mumbai)** only. Zero-spend budget alert set first.
- Database: MongoDB Atlas M0 (free) hosted on AWS Mumbai.
- Backend: one free-tier EC2 instance (t2.micro or t3.micro, Ubuntu), Node.js, run with PM2, auto start on reboot.
- Frontend: `npm run build` with `VITE_API_URL` pointing to EC2, upload `client/dist` to an S3 bucket with static website hosting.
- CORS: `CLIENT_URL` in `server/.env` is set to the S3 website URL.

Full click-by-click steps are in [DEPLOY_AWS.md](DEPLOY_AWS.md).

## 11. Limitations and future scope

**Limitations**
- Runs over plain HTTP on AWS (S3 website endpoints and a bare EC2 IP have no HTTPS).
- JWT is stored in localStorage; no refresh tokens.
- No password reset or change-password screen.
- One section per student; no elective subjects.
- Attendance is per subject per day (one lecture a day per subject).

**Future scope**
- HTTPS using a domain, CloudFront and a certificate.
- Change/forgot password with email OTP.
- Timetable, fee management, exam scheduling.
- Bulk student import from CSV/Excel.
- Email/SMS alerts to guardians for low attendance.
- Mobile app using the same API.
