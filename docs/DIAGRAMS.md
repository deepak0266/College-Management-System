# Diagrams

All diagrams use Mermaid. GitHub and VS Code (with a Mermaid extension) render them directly. You can also paste them into https://mermaid.live to export as images.

## 1. Architecture

```mermaid
flowchart LR
  subgraph Client
    B[Browser]
  end
  subgraph AWS ap-south-1
    S3[S3 static website<br/>React build]
    EC2[EC2 t2/t3.micro<br/>Node.js + Express<br/>PM2]
  end
  subgraph MongoDB Atlas
    DB[(M0 cluster<br/>AWS Mumbai)]
  end
  B -->|loads HTML/JS/CSS| S3
  B -->|REST JSON + JWT| EC2
  EC2 -->|Mongoose| DB
```

## 2. ER diagram

```mermaid
erDiagram
  USER ||--o| STUDENT : "has profile"
  USER ||--o| TEACHER : "has profile"
  USER ||--o{ STUDENT : "parent of"
  USER ||--o{ NOTICE : creates
  CLASSROOM ||--o{ STUDENT : contains
  CLASSROOM ||--o{ SUBJECT : has
  TEACHER ||--o{ SUBJECT : teaches
  SUBJECT ||--o{ ATTENDANCE : "one per date + lecture"
  CLASSROOM ||--o{ ATTENDANCE : for
  ATTENDANCE ||--|{ RECORD : contains
  STUDENT ||--o{ RECORD : "marked in"
  STUDENT ||--o{ MARK : gets
  SUBJECT ||--o{ MARK : for

  USER {
    ObjectId _id
    string name
    string email
    string password
    string role
  }
  STUDENT {
    ObjectId _id
    ObjectId user
    string rollNo
    string name
    string email
    string phone
    date dob
    ObjectId classRoom
    string course
    string section
    string batch
    int semester
    int year
  }
  TEACHER {
    ObjectId _id
    ObjectId user
    string name
    string department
    string qualification
    date joiningDate
  }
  CLASSROOM {
    ObjectId _id
    string course
    int year
    string section
  }
  SUBJECT {
    ObjectId _id
    string name
    string code
    ObjectId classRoom
    ObjectId teacher
    int semester
    int credits
  }
  ATTENDANCE {
    ObjectId _id
    ObjectId classRoom
    ObjectId subject
    date date
    int period
  }
  RECORD {
    ObjectId student
    string status
  }
  MARK {
    ObjectId _id
    ObjectId student
    ObjectId subject
    int internal
    int mid
    int final
    int total
    string grade
  }
  NOTICE {
    ObjectId _id
    string title
    string content
    string audience
    ObjectId classRoom
    ObjectId createdBy
  }
```

`RECORD` is an embedded array inside each attendance document, not a separate collection.

## 3. DFD Level 0 (context diagram)

```mermaid
flowchart LR
  A([Admin]) -->|students, teachers, classes, subjects, notices| SMS((Student<br/>Management<br/>System))
  SMS -->|dashboards, reports| A
  T([Teacher]) -->|attendance, marks| SMS
  SMS -->|class lists, pending tasks, notices| T
  S([Student]) -->|login| SMS
  SMS -->|attendance %, marks, report card, notices| S
```

## 4. DFD Level 1

```mermaid
flowchart TB
  A([Admin])
  T([Teacher])
  S([Student])

  P1((1.0<br/>Authenticate))
  P2((2.0<br/>Manage<br/>Records))
  P3((3.0<br/>Mark<br/>Attendance))
  P4((4.0<br/>Manage<br/>Marks))
  P5((5.0<br/>Notices))
  P6((6.0<br/>Dashboards<br/>& Reports))

  D1[(D1 Users)]
  D2[(D2 Students / Teachers)]
  D3[(D3 Classes / Subjects)]
  D4[(D4 Attendance)]
  D5[(D5 Marks)]
  D6[(D6 Notices)]

  A & T & S -->|email, password| P1
  P1 <--> D1
  P1 -->|JWT token| A & T & S

  A -->|student/teacher/class data| P2
  P2 <--> D1
  P2 <--> D2
  P2 <--> D3

  T -->|present/absent list| P3
  D3 --> P3
  D2 --> P3
  P3 --> D4

  T -->|internal, mid, final| P4
  P4 --> D5

  A -->|notice| P5
  P5 <--> D6
  D6 -->|notices| T & S

  D4 --> P6
  D5 --> P6
  D2 --> P6
  P6 -->|charts, low attendance| A
  P6 -->|pending today| T
  P6 -->|attendance %, report card| S
```

## 5. Use case diagram

```mermaid
flowchart LR
  Admin([Admin])
  Teacher([Teacher])
  Student([Student])

  subgraph System[Student Management System]
    UC1(Log in / Log out)
    UC2(Manage students)
    UC3(Manage teachers)
    UC4(Manage classes & subjects)
    UC5(Assign teacher to subject)
    UC6(Manage notices)
    UC7(View admin dashboard)
    UC8(Mark attendance)
    UC9(Enter marks)
    UC10(View teacher dashboard)
    UC11(View attendance)
    UC12(View marks)
    UC13(Download report card PDF)
    UC14(View notices)
  end

  Admin --- UC1 & UC2 & UC3 & UC4 & UC5 & UC6 & UC7
  Teacher --- UC1 & UC8 & UC9 & UC10 & UC14
  Student --- UC1 & UC11 & UC12 & UC13 & UC14
```
