# UI/UX slop review

Scope: the 34 `.jsx` files in `client/src`. This pass only lists issues; no code has been changed.
The admin portal was already cleaned up, so most findings are in the login page and the student, teacher and parent portals.

Priority: **H** = clearly looks AI-made, fix first · **M** = noticeable · **L** = optional

## 1. Login page — `pages/Login.jsx`

| # | Line | Problem | Fix |
|---|------|---------|-----|
| 1.1 | 45–46 | Two blurred colour blobs (`blur-3xl`, blue + emerald) behind the left panel. This is the most common AI-template background. | **H** Delete both divs. Keep the plain `bg-slate-900`, or use a solid brand colour. |
| 1.2 | 54 | Headline: "Student records, attendance and results in one place." Generic "all in one place" marketing line. | **M** "IIMT Greater Noida — Student Portal", or the college name alone. |
| 1.3 | 56–67 | A three-item feature list with an icon box on each item. Template look. Users who are logging in don't need a feature pitch. | **M** Remove the list, or keep one plain line: "Sign in with your college email or phone." |
| 1.4 | 82 | "Welcome back" heading. | **L** "Sign in". |

## 2. Student dashboard — `pages/student/Dashboard.jsx`

| # | Line | Problem | Fix |
|---|------|---------|-----|
| 2.1 | 31 | Hero card: `rounded-3xl`, three-colour gradient `brand-700 → brand-600 → fuchsia-600`, `shadow-lg`. The fuchsia gradient is the strongest AI-slop signal in the app. | **H** White card with a border (`rounded-xl border bg-white`), name in dark text, and one solid accent colour. |
| 2.2 | 32 | Decorative blurred circle (`blur-2xl`). | **H** Delete. |
| 2.3 | 35 | `Sparkles` icon with "Good morning/afternoon/evening". | **H** Remove the sparkles icon. The time-based greeting can go too; the name alone is enough. |
| 2.4 | 40, 44 | Glass tiles (`bg-white/15 backdrop-blur`) for CGPA and attendance. | **M** Plain stat blocks, consistent with the admin stats strip. |
| 2.5 | 87 | Card title "SGPA journey". | **M** "SGPA by semester". |
| 2.6 | 41–42, 54 | Uppercase label plus mono number for CGPA (the same pattern was removed from admin). | **L** Normal-case label, tabular sans number (`tabular-nums`). |

## 3. Layouts — `components/layouts/`

| # | File:line | Problem | Fix |
|---|-----------|---------|-----|
| 3.1 | StudentLayout.jsx:30 | Avatar gradient `brand-500 → fuchsia-500`. | **H** Solid `bg-brand-600`. |
| 3.2 | ParentLayout.jsx:27 | Avatar gradient `brand-500 → orange-500`. | **M** Solid amber/brand colour. |
| 3.3 | TeacherLayout.jsx:32 | Gradient promo card in the sidebar with the date, the department and "Take attendance". | **M** Make it a normal primary button at the top of the nav; drop the gradient box. |
| 3.4 | TeacherLayout.jsx:78 | Page background gradient `brand-50/60 → slate-50`. | **L** Flat `bg-slate-50`, the same as admin. |
| 3.5 | Student/Parent/Teacher headers | `bg-white/90 backdrop-blur` on sticky headers. | **L** Fine for a sticky header; can stay. Change it to solid `bg-white` only if you want everything flat. |

## 4. Shared components

| # | File:line | Problem | Fix |
|---|-----------|---------|-----|
| 4.1 | StudentProfileView.jsx:54 | Three-step gradient cover strip above the profile. | **M** Remove the strip, or use a 4px solid brand top border. |
| 4.2 | ui.jsx:77, teacher/Dashboard.jsx:16, ClassPerformance.jsx:17 | Stat numbers in `font-mono`. These were changed in admin but are still mono in the teacher views. | **M** `tabular-nums font-semibold` in the normal font. |
| 4.3 | Many tables | `font-mono` on roll numbers, codes and marks. | **L** Mono on codes and roll numbers is fine. For marks and percentages, `tabular-nums` looks cleaner. |
| 4.4 | student/MyAttendance.jsx:62 | `hover:scale-105` on calendar cells. | **L** Change it to a background tint on hover. |
| 4.5 | student/MyAttendance.jsx:108 | Overall % at `text-5xl font-mono`, oversized. | **L** `text-3xl`, normal font. |

## 5. Copy (empty states)

| # | Where | Problem | Fix |
|---|-------|---------|-----|
| 5.1 | ~10 places | Every empty state says "No X yet". | **L** These are clear and fine. Only "No notices yet" with "New announcements from the college will appear here." could become "No notices." |

## Things that are fine (no change needed)

- Loader `animate-spin`, the modal backdrop blur and the sticky save bars in EnterMarks and MarkAttendance: functional, not decoration.
- No emoji, no "seamless/empower/leverage" style words anywhere in the UI text.
- Uppercase on the course/section/code inputs is a data format, not styling.

## Suggested order

1. 2.1, 2.2, 2.3, 3.1, 1.1: the five **H** items. These alone remove most of the "AI template" look.
2. 1.2, 1.3, 2.4, 2.5, 3.2, 3.3, 4.1, 4.2
3. The **L** items, if you want everything to match the admin style.

## What changed (applied)

High-impact cleanup, logic untouched. The admin dashboard was already the clean reference (plain header, a `divide-x` stats strip, `tabular-nums`, no gradients), so the other portals were brought to the same language.

- **Login** (`Login.jsx`): removed both blurred background blobs. Panel is now flat navy.
- **Student dashboard** (`student/Dashboard.jsx`): replaced the fuchsia gradient hero (with blob + Sparkles icon + mono CGPA + ring) with a plain header and a 4-cell stats strip (Attendance, Lectures attended, CGPA, Status) matching admin. "SGPA journey" → "SGPA by semester". Mono numbers → `tabular-nums`. Removed the now-unused `greeting()`, `ring`, and `Pie/PieChart/Cell` imports.
- **Layouts**: StudentLayout and ParentLayout avatars now use a solid brand colour instead of `brand→fuchsia` / `brand→orange` gradients. TeacherLayout sidebar promo card is solid `brand-700`; page background is flat `bg-slate-50`.
- **StudentProfileView**: three-step gradient cover strip → solid brand bar.
- **Shared `StatCard`**: `rounded-2xl` → `rounded-xl` (matches `Card`), `font-mono` → `tabular-nums`.
- **Teacher stat tiles** (`teacher/Dashboard.jsx`, `ClassPerformance.jsx`) and **MyAttendance** big percentage: `font-mono` → `tabular-nums`; the 75% figure dropped from `text-5xl` to `text-4xl`.

Kept: per-role accent colours (admin blue, teacher teal, student purple, parent amber) — these are the intended design system, not slop. Mono font stays on table data (roll numbers, codes, marks) where it aligns columns. Loaders, the modal backdrop blur, and the sticky save bars are functional, not decoration.

Verified: `npm run build` passes; login page and student dashboard checked in the browser. The project has no test runner, so there were no unit tests to run.
