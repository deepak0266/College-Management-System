# Student Management System (MERN)

A web app for a college to manage students, teachers, classes, attendance, marks and notices. It has four roles: **Admin**, **Teacher**, **Student** and **Parent** (read-only).

Highlights: semester-wise results with SGPA/CGPA, per-lecture attendance with a monthly register, class performance analytics, bulk CSV import, class promotion, targeted notices, password change/reset, Excel and PDF exports, and a different layout, theme and dashboard for each role.

Built with MongoDB, Express, React (Vite) and Node.js.

Author: Your Name · Your College

## Setup (5 commands)

You need Node.js 20+ and a free MongoDB Atlas cluster.

```bash
npm run install-all
cp server/.env.example server/.env      # then put your Atlas MONGO_URI and a JWT_SECRET in it
cp client/.env.example client/.env
npm run seed
npm run dev
```

Open http://localhost:5173. The API runs on http://localhost:5000.

On Windows PowerShell use `copy` instead of `cp`.

## Demo logins

| Role    | Email               | Password    |
|---------|---------------------|-------------|
| Admin   | admin@college.edu   | Admin@123   |
| Teacher | teacher@college.edu | Teacher@123 |
| Student | student@college.edu | Student@123 |
| Parent | parent@college.edu or the guardian phone | Parent@123 |

All other seeded users use `Password@123`.

## Documentation

- [Project overview](docs/PROJECT_OVERVIEW.md)
- [Diagrams](docs/DIAGRAMS.md)
- [Viva questions](docs/VIVA.md)
- [Deploy on AWS (free tier)](docs/DEPLOY_AWS.md)
