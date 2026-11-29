import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { fakerEN_IN as faker } from '@faker-js/faker';
import User from '../src/models/User.js';
import Student from '../src/models/Student.js';
import Teacher from '../src/models/Teacher.js';
import ClassRoom from '../src/models/ClassRoom.js';
import Subject from '../src/models/Subject.js';
import Attendance from '../src/models/Attendance.js';
import Mark, { computeMark } from '../src/models/Mark.js';
import Notice from '../src/models/Notice.js';

if (!process.env.MONGO_URI) {
  console.error('MONGO_URI is missing. Copy server/.env.example to server/.env and set your MongoDB Atlas URI.');
  process.exit(1);
}

faker.seed(2024);
const DOMAIN = 'college.edu';
const WORKING_DAYS = 60;
const BATCH = 500;

const CLASSES = [
  ['CSE', 1, 'A'], ['CSE', 1, 'B'], ['CSE', 2, 'A'], ['CSE', 3, 'A'],
  ['ECE', 1, 'A'], ['ECE', 2, 'A'], ['ME', 1, 'A'], ['ME', 3, 'A'],
  ['IT', 2, 'A'], ['IT', 4, 'A'],
];

const COMMON = {
  1: ['Engineering Mathematics I', 'Engineering Physics', 'Programming in C', 'Basic Electrical Engineering', 'Communication Skills', 'Engineering Graphics'],
  2: ['Engineering Mathematics II', 'Engineering Chemistry', 'Basic Electronics', 'Engineering Mechanics', 'Environmental Studies'],
};
const BRANCH = {
  CSE: {
    dept: 'Computer Science',
    3: ['Data Structures', 'Discrete Mathematics', 'Digital Logic Design', 'Object Oriented Programming', 'Computer Organization'],
    4: ['Design and Analysis of Algorithms', 'Database Management Systems', 'Operating Systems', 'Probability and Statistics', 'Software Engineering'],
    5: ['Computer Networks', 'Theory of Computation', 'Web Technologies', 'Compiler Design', 'Artificial Intelligence', 'Professional Ethics'],
  },
  ECE: {
    dept: 'Electronics',
    3: ['Signals and Systems', 'Analog Circuits', 'Network Theory', 'Engineering Mathematics III', 'Electromagnetic Theory', 'Digital Electronics'],
  },
  ME: {
    dept: 'Mechanical',
    3: ['Thermodynamics', 'Strength of Materials', 'Manufacturing Processes', 'Engineering Mathematics III', 'Machine Drawing'],
    4: ['Fluid Mechanics', 'Theory of Machines', 'Material Science', 'Numerical Methods', 'Workshop Technology'],
    5: ['Heat Transfer', 'Machine Design', 'Dynamics of Machinery', 'Metrology', 'Industrial Engineering', 'Professional Ethics'],
  },
  IT: {
    dept: 'Information Technology',
    3: ['Data Structures', 'Discrete Mathematics', 'Digital Logic Design', 'Java Programming', 'Computer Organization'],
    4: ['Database Management Systems', 'Operating Systems', 'Design and Analysis of Algorithms', 'Probability and Statistics', 'Web Technologies'],
    5: ['Computer Networks', 'Software Engineering', 'Python Programming', 'Information Theory', 'Human Computer Interaction'],
    6: ['Cloud Computing', 'Mobile Application Development', 'Data Mining', 'Cryptography', 'Professional Ethics'],
    7: ['Machine Learning', 'Information Security', 'Big Data Analytics', 'Internet of Things', 'Project Management'],
  },
};

function departmentOf(name, branchDept) {
  if (/Mathematics|Statistics|Numerical|Discrete|Probability/.test(name)) return 'Mathematics';
  if (/Physics|Chemistry|Electromagnetic|Material Science/.test(name)) return 'Physics';
  if (/Communication|Ethics|Environmental|Management/.test(name)) return 'Humanities';
  if (/Electrical|Electronics|Digital Logic|Signals|Analog|Network Theory/.test(name)) return 'Electronics';
  if (/Graphics|Mechanics|Workshop|Drawing/.test(name)) return 'Mechanical';
  if (name === 'Programming in C') return 'Computer Science';
  return branchDept;
}

const subjectsFor = (course, semester) => (semester <= 2 ? COMMON[semester] : BRANCH[course][semester]);
const creditsFor = (dept) => (dept === 'Humanities' ? 3 : 4);

const DEPARTMENTS = {
  'Computer Science': 5, 'Information Technology': 4, Electronics: 4, Mechanical: 4,
  Mathematics: 3, Physics: 2, Humanities: 2,
};
const QUALIFICATIONS = ['M.Tech', 'Ph.D', 'M.E.', 'M.Sc', 'M.Tech, Ph.D', 'M.A., Ph.D'];

// [title, content, audience]; audience 'class' goes to the first class.
const NOTICES = [
  ['Mid-semester examination schedule released', 'The mid-semester examinations will begin next Monday. The detailed timetable is available with your class coordinator. Carry your ID card to every exam.', 'all'],
  ['Faculty meeting on Saturday', 'All faculty members are requested to attend the department meeting on Saturday at 11 AM in the conference room. Agenda: internal assessment and result analysis.', 'teachers'],
  ['Holiday on account of Guru Nanak Jayanti', 'The college will remain closed on the occasion of Guru Nanak Jayanti. Regular classes will resume the next working day.', 'all'],
  ['Extra lab session for CSE Year 1 - A', 'An extra Programming in C lab session is scheduled on Thursday from 2 PM to 4 PM in Lab 3. Attendance is compulsory.', 'class'],
  ['Annual sports meet registrations open', 'Students interested in athletics, cricket, football, badminton and chess can register with the Physical Education department by Friday.', 'students'],
  ['Attendance shortage warning', 'Students with attendance below 75% will not be allowed to sit for the end-semester examination. Check your attendance on the portal and meet your mentor.', 'students'],
  ['Submit internal marks by Friday', 'Faculty members must enter internal and mid-semester marks for all their subjects on the portal before Friday 5 PM.', 'teachers'],
  ['Campus placement drive: TCS and Infosys', 'Final-year students are requested to update their resumes. The pre-placement talk will be held in the main seminar hall at 10 AM.', 'students'],
  ['Library timings extended', 'The central library will remain open until 9 PM on weekdays during the examination period.', 'all'],
  ['Workshop on Cloud Computing with AWS', 'A two-day hands-on workshop on cloud fundamentals will be conducted by the IT department. Seats are limited to 60 students.', 'students'],
  ['Fee payment last date', 'The last date to pay the semester fee without fine is the 15th of this month. Late payment will attract a fine of Rs. 50 per day.', 'students'],
  ['Blood donation camp', 'The NSS unit is organising a blood donation camp in association with the district hospital. Volunteers can register at the NSS office.', 'all'],
  ['Technical fest "Techno-Vision" announced', 'The annual technical festival will feature coding contests, robotics, paper presentations and a hackathon. Register through your department.', 'all'],
  ['Revised timetable for Year 1', 'Due to faculty rearrangement, the Year 1 timetable has been revised with effect from Monday. Please check the notice board.', 'all'],
  ['Scholarship applications open', 'Eligible students can apply for the state merit-cum-means scholarship. Submit documents to the scholarship cell within two weeks.', 'students'],
];

const SURNAMES = ['Sharma', 'Verma', 'Gupta', 'Singh', 'Kumar', 'Patel', 'Shah', 'Mehta', 'Joshi', 'Iyer', 'Nair', 'Menon',
  'Reddy', 'Rao', 'Naidu', 'Pillai', 'Das', 'Bose', 'Banerjee', 'Chatterjee', 'Mukherjee', 'Ghosh', 'Kulkarni', 'Deshpande',
  'Patil', 'Jadhav', 'Pawar', 'Chopra', 'Malhotra', 'Kapoor', 'Khanna', 'Agarwal', 'Bansal', 'Jain', 'Mishra', 'Tiwari',
  'Pandey', 'Yadav', 'Chauhan', 'Rathore', 'Saxena', 'Srivastava', 'Hegde', 'Shetty', 'Naik', 'Bhat', 'Kaur', 'Gill', 'Khan', 'Qureshi'];

const CITIES = [
  ['Mumbai', 'Maharashtra'], ['Pune', 'Maharashtra'], ['Nagpur', 'Maharashtra'], ['Bengaluru', 'Karnataka'], ['Mysuru', 'Karnataka'],
  ['Chennai', 'Tamil Nadu'], ['Coimbatore', 'Tamil Nadu'], ['Hyderabad', 'Telangana'], ['Warangal', 'Telangana'],
  ['Kolkata', 'West Bengal'], ['Durgapur', 'West Bengal'], ['Lucknow', 'Uttar Pradesh'], ['Kanpur', 'Uttar Pradesh'],
  ['Noida', 'Uttar Pradesh'], ['Jaipur', 'Rajasthan'], ['Udaipur', 'Rajasthan'], ['Ahmedabad', 'Gujarat'], ['Surat', 'Gujarat'],
  ['Bhopal', 'Madhya Pradesh'], ['Indore', 'Madhya Pradesh'], ['Patna', 'Bihar'], ['Kochi', 'Kerala'],
  ['Thiruvananthapuram', 'Kerala'], ['Chandigarh', 'Chandigarh'], ['Ludhiana', 'Punjab'], ['Bhubaneswar', 'Odisha'],
  ['Visakhapatnam', 'Andhra Pradesh'], ['Dehradun', 'Uttarakhand'], ['New Delhi', 'Delhi'], ['Guwahati', 'Assam'],
];
const STREETS = ['MG Road', 'Station Road', 'Gandhi Nagar', 'Nehru Colony', 'Civil Lines', 'Shastri Nagar', 'Rajendra Nagar',
  'Model Town', 'Ashok Vihar', 'Park Street', 'Lake View Road', 'Subhash Marg', 'Sector 12', 'Indira Nagar', 'Tilak Road'];

const rand = (min, max) => faker.number.int({ min, max });
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const surname = () => faker.helpers.arrayElement(SURNAMES);
const dayUTC = (d) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));

function address() {
  const [city, state] = faker.helpers.arrayElement(CITIES);
  const line = faker.helpers.arrayElement([
    () => `${rand(1, 999)}, ${faker.helpers.arrayElement(STREETS)}`,
    () => `Flat ${rand(1, 12)}0${rand(1, 4)}, ${surname()} Residency, ${faker.helpers.arrayElement(STREETS)}`,
    () => `H.No. ${rand(1, 40)}-${rand(1, 300)}, ${faker.helpers.arrayElement(STREETS)}`,
  ])();
  return { address: line, city, state };
}

const usedPhones = new Set();
function phone() {
  let p;
  do p = `${rand(6, 9)}${faker.string.numeric(9)}`; while (usedPhones.has(p));
  usedPhones.add(p);
  return p;
}

const usedEmails = new Set([`admin@${DOMAIN}`, `teacher@${DOMAIN}`, `student@${DOMAIN}`]);
function email(first, last) {
  const base = `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, '');
  let e = `${base}@${DOMAIN}`;
  for (let i = 2; usedEmails.has(e); i++) e = `${base}${i}@${DOMAIN}`;
  usedEmails.add(e);
  return e;
}

function workingDays(count) {
  const days = [];
  const d = new Date();
  d.setDate(d.getDate() - 1);
  while (days.length < count) {
    if (d.getDay() !== 0) days.push(dayUTC(d));
    d.setDate(d.getDate() - 1);
  }
  return days.reverse();
}

async function insertInBatches(Model, docs, label) {
  for (let i = 0; i < docs.length; i += BATCH) {
    await Model.insertMany(docs.slice(i, i + BATCH), { lean: true });
    process.stdout.write(`\r  ${label}: ${Math.min(i + BATCH, docs.length)}/${docs.length}`);
  }
  process.stdout.write('\n');
}

async function main() {
  const started = Date.now();
  console.log('Connecting to MongoDB...');
  await mongoose.connect(process.env.MONGO_URI);

  const models = [User, Student, Teacher, ClassRoom, Subject, Attendance, Mark, Notice];
  console.log('Clearing old data...');
  await Promise.all(models.map((m) => m.deleteMany({})));
  await Promise.all(models.map((m) => m.syncIndexes()));

  const [commonHash, adminHash, teacherHash, studentHash, parentHash] = await Promise.all(
    ['Password@123', 'Admin@123', 'Teacher@123', 'Student@123', 'Parent@123'].map((p) => bcrypt.hash(p, 10))
  );

  console.log('Creating admin...');
  const admin = await User.create({ name: 'College Admin', email: `admin@${DOMAIN}`, password: adminHash, role: 'admin' });

  console.log('Creating teachers...');
  const teacherUsers = [];
  const teacherDocs = [];
  Object.entries(DEPARTMENTS).flatMap(([dept, n]) => Array(n).fill(dept)).forEach((department, i) => {
    const first = faker.person.firstName(faker.person.sexType());
    const last = surname();
    const mail = i === 0 ? `teacher@${DOMAIN}` : email(first, last);
    const name = `${i % 3 === 0 ? 'Dr.' : 'Prof.'} ${first} ${last}`;
    const userId = new mongoose.Types.ObjectId();
    teacherUsers.push({ _id: userId, name, email: mail, password: i === 0 ? teacherHash : commonHash, role: 'teacher' });
    teacherDocs.push({
      user: userId, name, email: mail, phone: phone(), department,
      qualification: faker.helpers.arrayElement(QUALIFICATIONS),
      joiningDate: faker.date.between({ from: '2008-06-01', to: '2024-07-31' }),
    });
  });
  await User.insertMany(teacherUsers, { lean: true });
  const teachers = await Teacher.insertMany(teacherDocs, { lean: true });

  console.log('Creating classes and subjects...');
  const now = new Date();
  const academicStart = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const oddHalf = now.getMonth() >= 6;
  const classes = await ClassRoom.insertMany(
    CLASSES.map(([course, year, section]) => ({
      course, section, year, semester: year * 2 - (oddHalf ? 1 : 0), batch: academicStart - (year - 1),
    }))
  );

  const byDept = {};
  teachers.forEach((t) => (byDept[t.department] ||= []).push(t));
  const pointer = {};
  const nextTeacher = (dept) => {
    const list = byDept[dept];
    pointer[dept] = ((pointer[dept] ?? -1) + 1) % list.length;
    return list[pointer[dept]];
  };

  // Current-semester subjects first so every teacher (including the demo one) gets current classes.
  const subjectDocs = [];
  const addSubjects = (cls, semester) =>
    subjectsFor(cls.course, semester).forEach((name, i) => {
      const dept = departmentOf(name, BRANCH[cls.course].dept);
      subjectDocs.push({
        name, semester, credits: creditsFor(dept), classRoom: cls._id,
        code: `${cls.course}${semester}${String(i + 1).padStart(2, '0')}`,
        teacher: nextTeacher(dept)._id,
      });
    });
  classes.forEach((cls) => addSubjects(cls, cls.semester));
  classes.forEach((cls) => {
    for (let s = 1; s < cls.semester; s++) addSubjects(cls, s);
  });
  const subjects = await Subject.insertMany(subjectDocs);

  console.log('Creating students...');
  const rollCounter = {};
  const studentUsers = [];
  const studentDocs = [];
  const profile = new Map();

  for (const cls of classes) {
    const size = rand(42, 58);
    for (let i = 0; i < size; i++) {
      const sex = faker.helpers.weightedArrayElement([{ value: 'male', weight: 55 }, { value: 'female', weight: 45 }]);
      const first = faker.person.firstName(sex);
      const last = surname();
      const isDemo = studentDocs.length === 0;
      const mail = isDemo ? `student@${DOMAIN}` : email(first, last);
      const key = `${cls.course}${cls.batch}`;
      rollCounter[key] = (rollCounter[key] || 0) + 1;
      const userId = new mongoose.Types.ObjectId();
      const _id = new mongoose.Types.ObjectId();

      studentUsers.push({ _id: userId, name: `${first} ${last}`, email: mail, password: isDemo ? studentHash : commonHash, role: 'student' });
      studentDocs.push({
        _id,
        user: userId,
        name: `${first} ${last}`,
        rollNo: `${key}${String(rollCounter[key]).padStart(3, '0')}`,
        email: mail,
        phone: phone(),
        gender: sex === 'male' ? 'Male' : 'Female',
        dob: faker.date.between({ from: `${cls.batch - 19}-01-01`, to: `${cls.batch - 18}-12-31` }),
        ...address(),
        classRoom: cls._id,
        course: cls.course,
        year: cls.year,
        section: cls.section,
        guardianName: `${faker.person.firstName('male')} ${last}`,
        guardianPhone: phone(),
        admissionDate: faker.date.between({ from: `${cls.batch}-07-10`, to: `${cls.batch}-08-20` }),
      });
      profile.set(String(_id), {
        // ~11% of students get a low attendance rate so the dashboards have something to flag.
        attendRate: faker.number.float() < 0.11 ? faker.number.float({ min: 0.55, max: 0.72 }) : faker.number.float({ min: 0.78, max: 0.96 }),
        ability: clamp(faker.number.float({ min: 0.42, max: 0.97 }) * 0.6 + faker.number.float({ min: 0.2, max: 0.9 }) * 0.4, 0.25, 0.97),
      });
    }
  }
  Object.assign(profile.get(String(studentDocs[0]._id)), { attendRate: 0.88, ability: 0.78 });

  // The demo parent has two children in different classes, so the child switcher has something to switch.
  const demo = studentDocs[0];
  const sibling = studentDocs.find((s) => String(s.classRoom) !== String(demo.classRoom));
  const family = demo.name.split(' ').slice(1).join(' ');
  sibling.name = `${sibling.name.split(' ')[0]} ${family}`;
  studentUsers.find((u) => String(u._id) === String(sibling.user)).name = sibling.name;
  Object.assign(sibling, { guardianName: demo.guardianName, guardianPhone: demo.guardianPhone });

  console.log('Creating parent logins...');
  const parentByPhone = new Map();
  for (const s of studentDocs) {
    if (!parentByPhone.has(s.guardianPhone)) {
      const isDemo = s === demo;
      parentByPhone.set(s.guardianPhone, {
        _id: new mongoose.Types.ObjectId(),
        name: s.guardianName,
        phone: s.guardianPhone,
        ...(isDemo && { email: `parent@${DOMAIN}` }),
        password: isDemo ? parentHash : commonHash,
        role: 'parent',
      });
    }
    s.parent = parentByPhone.get(s.guardianPhone)._id;
  }

  await insertInBatches(User, studentUsers, 'users');
  await insertInBatches(User, [...parentByPhone.values()], 'parents');
  await insertInBatches(Student, studentDocs, 'students');

  const studentsByClass = {};
  studentDocs.forEach((s) => (studentsByClass[String(s.classRoom)] ||= []).push(s._id));
  const semesterOf = Object.fromEntries(classes.map((c) => [String(c._id), c.semester]));

  console.log(`Creating attendance for the last ${WORKING_DAYS} working days (current semester)...`);
  const days = workingDays(WORKING_DAYS);
  const attendanceDocs = [];
  for (const subject of subjects) {
    if (subject.semester !== semesterOf[String(subject.classRoom)]) continue;
    const roster = studentsByClass[String(subject.classRoom)];
    for (const date of days) {
      attendanceDocs.push({
        classRoom: subject.classRoom,
        subject: subject._id,
        date,
        period: 1,
        records: roster.map((student) => ({
          student,
          status: faker.number.float() < profile.get(String(student)).attendRate ? 'present' : 'absent',
        })),
      });
    }
  }
  await insertInBatches(Attendance, attendanceDocs, 'attendance sheets');

  console.log('Creating marks for all semesters...');
  const markDocs = [];
  const drift = {};
  for (const subject of subjects) {
    const difficulty = faker.number.float({ min: -0.08, max: 0.05 });
    for (const student of studentsByClass[String(subject.classRoom)]) {
      const key = `${student}-${subject.semester}`;
      drift[key] ??= faker.number.float({ min: -0.06, max: 0.06 });
      const a = profile.get(String(student)).ability + difficulty + drift[key];
      const part = (max) => Math.round(clamp(a + faker.number.float({ min: -0.15, max: 0.15 }), 0.1, 1) * max);
      markDocs.push({ student, subject: subject._id, ...computeMark({ internal: part(20), mid: part(30), final: part(50) }) });
    }
  }
  await insertInBatches(Mark, markDocs, 'marks');

  console.log('Creating notices...');
  await Notice.collection.insertMany(
    NOTICES.map(([title, content, audience], i) => {
      const createdAt = new Date(Date.now() - (i * 3 + rand(0, 2)) * 86400000 - rand(1, 10) * 3600000);
      return {
        title, content, audience, createdBy: admin._id, createdAt, updatedAt: createdAt,
        ...(audience === 'class' && { classRoom: classes[0]._id }),
      };
    })
  );

  const counts = await Promise.all(models.map((m) => m.estimatedDocumentCount()));
  console.log('\nSeed complete in', ((Date.now() - started) / 1000).toFixed(1), 'seconds');
  console.table(Object.fromEntries(models.map((m, i) => [m.modelName, counts[i]])));
  console.log('Demo logins:');
  console.log(`  Admin   -> admin@${DOMAIN}   / Admin@123`);
  console.log(`  Teacher -> teacher@${DOMAIN} / Teacher@123`);
  console.log(`  Student -> student@${DOMAIN} / Student@123`);
  console.log(`  Parent  -> parent@${DOMAIN}  / Parent@123 (or the guardian phone)`);
  console.log('  Everyone else uses: Password@123 (parents log in with the guardian phone)');
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('\nSeed failed:', err.message);
  await mongoose.disconnect();
  process.exit(1);
});
