# PLACERA – Smart Placement Management System

PLACERA is a web-based placement management system designed to simplify and organize campus placement activities at **Canara Engineering College**. It provides a centralized platform for students, alumni, and placement administrators to manage placement-related activities, job opportunities, placement drives, attendance, referrals, and placement analytics.

The system aims to make placement processes more accessible, organized, and transparent through role-based access and centralized data management.

## Problem Statement

Traditional placement activities often involve scattered information, manual eligibility verification, attendance tracking, and communication gaps between students, alumni, and placement officers.

PLACERA addresses these challenges by providing a centralized digital platform for managing placement activities, tracking student eligibility, monitoring attendance, and improving communication.

## Objectives

- Provide a centralized platform for placement-related activities.
- Simplify student registration and eligibility verification.
- Allow students to explore job opportunities and track applications.
- Help placement administrators manage job postings and placement drives.
- Implement location-based attendance tracking for placement drives.
- Enable communication and referral interactions between students and alumni.
- Provide placement analytics and reports for better monitoring.

## User Roles

PLACERA supports three main user roles:

### 1. Student
- Register using an authorized student email.
- View available job opportunities.
- Apply for eligible jobs.
- View placement drives and register for them.
- Mark attendance during eligible placement drives.
- Access skill-gap analysis.
- Communicate with alumni through the referral module.

### 2. Alumni
- Access the alumni dashboard.
- View and manage job-related information.
- Share job referrals with students.
- Communicate with students through the referral chat module.
- Share relevant files and links.

### 3. Placement Officer / Admin
- Manage student eligibility records.
- Manage alumni information.
- Add and manage job opportunities.
- Approve job postings.
- Create and update placement drives.
- Monitor attendance.
- View placement analytics and reports.

## Key Features

### Student Eligibility Management
- Student registration is restricted to authorized records in the eligibility dataset.
- Prevents unauthorized student registration.
- Supports student dataset management by the administrator.

### Job Management
- Students can explore available job opportunities.
- Students can apply for jobs.
- Administrators can manage and approve job postings.
- Application records are maintained in the system.

### Placement Drive Management
- Administrators can create and update placement drives.
- Drives include start and end times.
- Students can view placement drive information.

### Geo-Fenced Attendance
- Uses GPS-based location verification.
- Attendance is allowed only within the configured geographical radius.
- Attendance marking is restricted to the valid drive time window.
- Duplicate attendance entries are prevented.

### Student–Alumni Referral and Communication
- Enables communication between students and alumni.
- Supports text messages, validated links, and file sharing.
- Provides authenticated file access.

### Skill-Gap Analysis
- Helps students identify areas where their skills can be improved.
- Supports skill-related analysis for placement preparation.

### Analytics and Reports
- Provides placement-related analytical information.
- Helps administrators monitor placement activities.
- Supports report generation and data management.

## Technology Stack

### Frontend
- React.js 19
- JavaScript
- Tailwind CSS
- Shadcn UI
- Recharts
- Axios
- React Router

### Backend
- Python
- FastAPI
- REST APIs
- Pydantic

### Database
- MongoDB
- Motor
- PyMongo

### Authentication and Security
- JWT (JSON Web Token)
- BCrypt password hashing
- Role-Based Access Control (RBAC)
- Protected routes and authenticated API access

### Tools and Libraries
- Git and GitHub
- Visual Studio Code
- OpenPyXL
- Pandas
- Lucide React

## System Architecture

PLACERA follows a frontend–backend architecture.

1. **Frontend:** The React application provides the user interface for students, alumni, and administrators.
2. **Backend:** FastAPI handles application logic, authentication, authorization, and REST API requests.
3. **Database:** MongoDB stores user details, jobs, applications, placement drives, attendance, and other application records.
4. **Authentication:** JWT-based authentication and role-based authorization help secure access to application features.

## Backend Modules

The backend is organized into modular route files:

| Module | Responsibility |
|---|---|
| `auth_routes.py` | User authentication and registration |
| `user_routes.py` | User and profile management |
| `job_routes.py` | Job postings and applications |
| `drive_routes.py` | Placement drive management |
| `attendance_routes.py` | Attendance marking and verification |
| `referral_routes.py` | Student–alumni referral communication |
| `analytics_routes.py` | Placement analytics |

## Security Features

- Passwords are hashed using BCrypt before being stored.
- JWT tokens are used for authenticated requests.
- Role-based access control restricts features according to user roles.
- Protected frontend routes prevent unauthorized page access.
- Backend authorization checks enforce access restrictions.
- Database indexes help maintain data consistency and prevent duplicate records in selected operations.
- File downloads in the referral module require authentication and membership authorization.

## Project Structure

```text
PLACERA/
│
├── backend/
│   ├── routes/
│   │   ├── auth_routes.py
│   │   ├── user_routes.py
│   │   ├── job_routes.py
│   │   ├── drive_routes.py
│   │   ├── attendance_routes.py
│   │   ├── referral_routes.py
│   │   └── analytics_routes.py
│   │
│   ├── auth.py
│   ├── database.py
│   ├── models.py
│   ├── server.py
│   ├── storage.py
│   ├── import_dataset.py
│   ├── seed.py
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── lib/
│   │   └── pages/
│   ├── package.json
│   └── README.md
│
├── tests/
├── test_reports/
├── memory/
└── README.md
```

## Installation and Setup

### Prerequisites

Make sure the following are installed:

- Python
- Node.js and npm
- MongoDB instance
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/MeghaGond/PLACERA.git
cd PLACERA
```

### 2. Backend Setup

Navigate to the backend folder:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

On Windows:

```bash
venv\Scripts\activate
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the `backend` directory and configure the required environment variables:

```env
MONGO_URL=your_mongodb_connection_string
DB_NAME=your_database_name
JWT_SECRET=your_secret_key
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_admin_password
CORS_ORIGINS=http://localhost:3000
```

The backend also initializes its configured object-storage integration. Refer to the storage configuration in `backend/storage.py` when setting up the required storage credentials.

Start the backend server:

```bash
uvicorn server:app --reload
```

### 3. Frontend Setup

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file in the frontend directory:

```env
REACT_APP_BACKEND_URL=http://localhost:8000
```

Start the frontend:

```bash
npm start
```

The frontend will be available at:

```text
http://localhost:3000
```

The backend API will be available at:

```text
http://localhost:8000
```

## Testing

The project includes backend test-related files and test reports.

The frontend test script can be run using:

```bash
npm test
```

The frontend production build can be generated using:

```bash
npm run build
```

## Team Contributions

PLACERA was developed collaboratively by a team of four members, with primary contributions in backend development, frontend-related work, project coordination, and documentation.

### Backend Development

**1. Goutami Gunaga – Backend Developer & Project Lead**
- Contributed to backend development and implementation.
- Worked on REST API development and backend business logic.
- Contributed to database integration and application functionality.
- Coordinated project development and module integration.

**2. Megha Gond – Backend Developer**
- Contributed to backend architecture and implementation.
- Worked on API development and integration.
- Contributed to database operations and backend functionality.
- Assisted in integrating backend services with the frontend.

### Frontend Development and Project Support

**3. Prarthana SS – Frontend / Project Support**
- Contributed to frontend-related project work and presentation.
- Assisted with project documentation and organization.

**4. Reethu M – Frontend / Project Support**
- Contributed to frontend-related project work and presentation.
- Assisted with project documentation and organization.

## Future Enhancements

- Email notifications for placement drive announcements.
- Interview scheduling module.
- Support for multiple departments and branches.
- Additional placement analytics and reporting features.
- Further improvements to student placement preparation tools.

## Project Information

**Project Name:** PLACERA – Smart Placement Management System

**Institution:** Canara Engineering College

**Project Type:** Academic Major Project

**Repository:** [PLACERA on GitHub](https://github.com/MeghaGond/PLACERA)

---

*Developed as an academic project to improve and simplify campus placement management.*
