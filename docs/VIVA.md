# Viva Questions and Answers

**1. What is your project about?**
A web portal for a college where the admin manages students, teachers, classes and notices, teachers mark attendance and enter marks, and students view their attendance, marks and download a report card.

**2. What is the MERN stack?**
MongoDB (database), Express (backend framework), React (frontend library) and Node.js (JavaScript runtime on the server).

**3. Why did you choose MERN?**
One language (JavaScript) for frontend and backend, JSON everywhere, large community, and free hosting options (Atlas M0, AWS free tier).

**4. What is the difference between SQL and NoSQL? Why MongoDB?**
SQL databases use tables with fixed schemas and joins. MongoDB stores flexible JSON-like documents. It fits well with JavaScript objects, and Mongoose still gives us schema validation.

**5. What is Mongoose?**
An ODM (Object Data Modeling) library for MongoDB. It defines schemas, validates data, and provides methods like `find`, `create` and `populate`.

**6. How did you design the attendance collection?**
One document per class + subject + date with an array of `{ student, status }`. This keeps the collection small (about 3,300 documents instead of 150,000) and fits easily in the 512 MB Atlas free tier.

**7. What is `populate` in Mongoose?**
It replaces an ObjectId reference with the actual document from another collection, like a join. For example a subject's `classRoom` id becomes the full class object.

**8. What is JWT?**
JSON Web Token. A signed token that contains the user id and role. The server signs it at login; the client sends it with every request in the `Authorization` header. The server verifies the signature, so it does not need to store sessions.

**9. Where is the JWT stored on the client?**
In `localStorage`. An Axios interceptor adds it to every request. On logout we remove it.

**10. How are passwords stored?**
Hashed with bcrypt (bcryptjs) using a salt. The plain password is never stored. At login we use `bcrypt.compare`.

**11. What is the difference between authentication and authorization?**
Authentication checks who you are (login, JWT). Authorization checks what you are allowed to do (role check like admin only).

**12. How does role-based access work in your backend?**
Two middlewares: `protect` verifies the JWT and loads the user; `allow('admin')` checks that the user's role is in the allowed list, otherwise it returns 403.

**13. How do you protect routes in React?**
A `Protected` component checks the logged-in user from `AuthContext`. If not logged in it redirects to `/login`; if the role does not match it redirects to the user's own dashboard. The backend still checks roles, because frontend checks can be bypassed.

**14. What is middleware in Express?**
A function that runs between the request and the route handler. It can read or change `req`/`res`, end the request, or call `next()`. Examples: `cors`, `express.json`, `protect`, the error handler.

**15. How do you handle errors?**
Routes throw an `HttpError` with a status code. Express 5 passes errors from async handlers to a central error middleware, which also converts Mongoose validation errors, duplicate keys and invalid ids into clear 400/409 messages.

**16. What is CORS and why is it needed?**
Cross-Origin Resource Sharing. The browser blocks requests from one origin (S3 website) to another (EC2 API) unless the server allows it. We use the `cors` package with `CLIENT_URL` from `.env`.

**17. What are environment variables? Why use `.env`?**
Configuration values outside the code, like the database URL and JWT secret. They keep secrets out of Git and let the same code run locally and on AWS. `.env.example` shows which variables are needed.

**18. What is REST?**
An API style where URLs represent resources and HTTP methods represent actions: GET (read), POST (create), PUT (update), DELETE (remove). Responses are JSON with status codes.

**19. Explain some HTTP status codes you used.**
200 OK, 201 Created, 400 Bad Request (validation), 401 Unauthorized (no or bad token), 403 Forbidden (wrong role), 404 Not Found, 409 Conflict (duplicate email), 500 Server Error.

**20. How is pagination implemented?**
The client sends `page` and `limit`. The server uses `skip((page-1)*limit).limit(limit)` and also returns `total` and `pages` using `countDocuments`.

**21. How does search and filter work?**
Search uses a case-insensitive regular expression on name, roll no and email (special characters are escaped). Filters add exact matches on course, year and section.

**22. How is attendance percentage calculated?**
An aggregation pipeline unwinds the records array, matches the student, groups by subject and counts present vs total. Percentage = present / total × 100. Below 75% is shown in red.

**23. What is the aggregation pipeline?**
A sequence of stages (`$match`, `$unwind`, `$group`, `$lookup`, `$sort`) that MongoDB runs on the server to compute summaries like averages and counts.

**24. How are total, percentage and grade calculated?**
Total = internal (20) + mid (30) + final (50), out of 100. Percentage equals the total. Grade: O ≥ 90, A+ ≥ 80, A ≥ 70, B+ ≥ 60, B ≥ 50, C ≥ 40, else F. It is computed on the server when saving so it cannot be faked.

**25. How is the report card PDF generated?**
In the browser using jsPDF and jspdf-autotable. The student's marks come from the API and are drawn into a table, then saved as a PDF. No server work is needed.

**26. What validation do you have?**
Frontend: required fields, email format, 10-digit Indian mobile numbers, marks range, date checks. Backend: required fields, Mongoose schema rules (enum, min/max, regex, unique), ownership checks (teacher can only mark own subjects), no future attendance dates.

**27. What are React hooks you used?**
`useState` for state, `useEffect` for loading data and side effects, `useContext` for auth and toasts, `useMemo` and `useCallback` to avoid recalculating, and a custom `useFetch` hook.

**28. What is Vite?**
A modern build tool and dev server for frontend projects. It starts quickly and builds optimized static files into `dist/` for deployment.

**29. How did you deploy the project?**
Database on MongoDB Atlas M0 (AWS Mumbai). Backend on one free-tier EC2 Ubuntu instance with Node.js and PM2. Frontend built with Vite and hosted on S3 static website hosting. Everything in region ap-south-1 with a zero-spend budget alert.

**30. What is PM2 and why use it?**
A process manager for Node.js. It keeps the API running in the background, restarts it if it crashes, and with `pm2 startup` + `pm2 save` starts it again after the server reboots.

## Extra questions on the advanced features

**31. How are SGPA and CGPA calculated?**
Each grade has points (O 10, A+ 9, A 8, B+ 7, B 6, C 5, F 0). SGPA = sum(points × credits) / sum(credits) for one semester. CGPA uses the same formula over every semester. Both are computed on the server in `utils/academic.js`.

**32. How do semesters and promotion work?**
A class stores its current semester (1-8); year is derived as ceil(semester / 2). Subjects belong to a semester. "Promote" moves the class to the next semester; old subjects and marks stay, so results history is kept.

**33. How do you support more than one lecture of a subject per day?**
Attendance has a `period` field (lecture 1-8) and the unique index is subject + date + period, so a teacher can save lecture 1 and lecture 2 separately.

**34. How does bulk import work?**
The admin uploads a CSV. It is parsed in the browser and sent as JSON rows. The server validates every row (class exists, unique email and roll no, phone and date format), inserts the valid ones and returns the line number and reason for every rejected row.

**35. How do targeted notices work?**
A notice has an audience: all, teachers, students or one class. The server builds a filter for the logged-in user, so a student only receives notices for everyone, for students, or for their own class.

**36. How is password reset handled without email?**
The admin resets a user to the default password and the user is flagged `mustChangePassword`. After login the app forces them to the change-password page before anything else.

**37. Why do the three roles look different?**
Each role has its own layout and colour theme (admin indigo with a dark sidebar, teacher teal with a light sidebar, student violet with a top navbar and mobile tabs), set through CSS variables on `<html data-theme>`. Each dashboard shows charts that matter to that role.

**38. How does the parent login work?**
A parent is a User with role `parent` and the guardian phone as login (email is optional, both are unique sparse indexes). Each Student stores a `parent` reference, so one parent can have several children. Every `/api/parent` route looks the child up with `{ _id, parent: req.user._id }`, so a parent asking for someone else's child gets a 404. The admin creates the login from the guardian details; it starts with the default password and must be changed at first login.
