# CampusHub — Student Registration Management System

CampusHub is a full-stack **Student Registration Management System** built as a second-year Computer Science & Engineering (CSE) Database Management Systems (DBMS) academic project. It pairs a framework-free web dashboard with a Node.js + Express REST API and a relational MySQL database (`campushub_db`) to manage student registrations, department associations, and live SQL demonstrations.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Project Objectives](#3-project-objectives)
4. [Main Features](#4-main-features)
5. [Technology Stack](#5-technology-stack)
6. [System Architecture & Request Flow](#6-system-architecture--request-flow)
7. [Project Folder Structure](#7-project-folder-structure)
8. [Database Design](#8-database-design)
9. [SQL Concepts Demonstrated](#9-sql-concepts-demonstrated)
10. [Frontend–Backend Connectivity](#10-frontendbackend-connectivity)
11. [API Endpoint Documentation](#11-api-endpoint-documentation)
12. [Local Setup Instructions](#12-local-setup-instructions)
13. [Application Screenshots](#13-application-screenshots)
14. [Testing Performed](#14-testing-performed)
15. [Limitations](#15-limitations)
16. [Future Enhancements](#16-future-enhancements)
17. [Author & Academic Information](#17-author--academic-information)

---

## 1. Project Overview

CampusHub provides an administrative interface for managing college student registration records across academic departments. Instead of relying on static spreadsheets or disconnected mock files, all student CRUD operations, search/filter queries, department enrollment counts, and SQL demonstrations run live against MySQL through parameterized REST endpoints.

---

## 2. Problem Statement

Managing student registration details manually or in flat files leads to duplicate University Seat Numbers (USNs), inconsistent department names, slow lookups across batches and semesters, and difficulty demonstrating relational database concepts such as foreign-key integrity, aggregate counts, and nested queries.

---

## 3. Project Objectives

- Design a normalized relational MySQL schema (`departments` and `students`) with primary keys, unique constraints, and a foreign-key relationship.
- Build a clean, beginner-friendly REST API using Node.js, Express.js, and `mysql2/promise` with parameterized queries to prevent SQL injection.
- Provide an interactive single-page frontend using only HTML, CSS, and Vanilla JavaScript communicating via the Fetch API.
- Demonstrate core DBMS SQL concepts—including equijoins, `GROUP BY`/`HAVING`, correlated subqueries, nested `MAX`/`AVG` queries, and safe read-only Custom `SELECT` execution—directly inside the application.

---

## 4. Main Features

- **Registration Dashboard:** Displays live total registered students, total departments, and the 5 most recent student registrations.
- **Students Directory:** Real-time debounced search (by USN or full name) combined with Department, Semester, and Admission Year filters, plus **View**, **Edit**, and **Delete** (with confirmation modal) actions.
- **Student Registration & Editing:** Two-section form validating USN format (`01FE + YY + SUFFIX + NNN`), email, 10-digit phone number, department reference, admission year (`2020–2030`), and semester (`1–8`), with backend duplicate USN/email checks.
- **Departments Overview:** Read-only summary table displaying Department ID, Department Code, Department Name, and dynamically calculated student counts.
- **Database Queries Workspace:** Two-column SQL workspace supporting 10 predefined parameterized SQL demonstrations plus read-only Custom `SELECT` query execution.
- **Database Status Monitor:** Live diagnostic view showing Express server status, MySQL connection status (`SELECT 1`), and active database name (`campushub_db`).

---

## 5. Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript (ES6+), Fetch API |
| **Backend** | Node.js, Express.js |
| **Database** | MySQL (running locally via WampServer) |
| **MySQL Driver** | `mysql2` (`mysql2/promise` connection pool) |
| **Supporting Packages** | `cors`, `dotenv` |

---

## 6. System Architecture & Request Flow

1. The user interacts with the single-page frontend (`frontend/index.html` + `frontend/js/app.js`).
2. `frontend/js/api.js` sends asynchronous HTTP requests (`GET`, `POST`, `PUT`, `DELETE`) using the Fetch API to `http://localhost:3000/api`.
3. Express (`backend/server.js`) parses JSON payloads, enables CORS, and routes requests to `statusRoutes.js`, `studentRoutes.js`, `departmentRoutes.js`, or `queryRoutes.js`.
4. Each route executes parameterized SQL statements through the `mysql2/promise` connection pool (`backend/config/db.js`) against `campushub_db` on `127.0.0.1:3306`.
5. Express returns structured JSON responses (and clean `400`/`404`/`409`/`500` error messages), which `app.js` renders into the DOM.

---

## 7. Project Folder Structure

```text
CampusHub/
├── api/
│   └── index.js                    # Vercel Serverless Function entry point
├── backend/
│   ├── config/
│   │   └── db.js                   # mysql2/promise pool (local & TiDB SSL)
│   ├── routes/
│   │   ├── departmentRoutes.js     # GET /api/departments
│   │   ├── queryRoutes.js          # POST /api/queries/run & /api/queries/custom
│   │   ├── statusRoutes.js         # GET /api/status
│   │   └── studentRoutes.js        # Student CRUD & search/filter endpoints
│   ├── .env.example                # Environment variable template (no real credentials)
│   ├── .gitignore                  # Backend-specific ignores
│   ├── package.json                # Dependencies and start/dev scripts
│   └── server.js                   # Express app (exported for Vercel, listens locally)
├── database/
│   ├── schema.sql                  # Database and table DDL for campushub_db
│   └── seed.sql                    # Sample departments (6) and students (12)
├── frontend/
│   ├── assets/
│   │   └── favicon.svg             # CampusHub SVG favicon
│   ├── css/
│   │   └── style.css               # Application stylesheet
│   ├── js/
│   │   ├── api.js                  # Fetch API client layer
│   │   └── app.js                  # UI logic, validation, and DOM rendering
│   └── index.html                  # Single-page application shell
├── .gitignore                      # Root GitHub ignore rules
├── README.md                       # Project documentation
└── vercel.json                     # Vercel static hosting & /api/* rewrite config
```

---

## 8. Database Design

**Database Name:** `campushub_db` (InnoDB, `utf8mb4_unicode_ci`)

### Relationship
- **One-to-Many (`1:N`):** One department in `departments` can have many students in `students`. Each student belongs to exactly one department via `students.department_id`.

### Table 1: `departments`

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `department_id` | `INT` | `PRIMARY KEY`, `AUTO_INCREMENT` | Unique department identifier |
| `department_name` | `VARCHAR(50)` | `NOT NULL`, `UNIQUE` | Full department name (e.g., Computer Science) |
| `department_code` | `VARCHAR(10)` | `NOT NULL`, `UNIQUE` | Short code (e.g., `CSE`, `ISE`, `ECE`, `ME`, `CV`, `EE`) |

### Table 2: `students`

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `student_id` | `INT` | `PRIMARY KEY`, `AUTO_INCREMENT` | Internal student primary key |
| `usn` | `VARCHAR(20)` | `NOT NULL`, `UNIQUE` | University Seat Number (`01FE + YY + SUFFIX + NNN`) |
| `full_name` | `VARCHAR(100)` | `NOT NULL` | Student full name |
| `email` | `VARCHAR(100)` | `UNIQUE` | Student email address |
| `phone` | `VARCHAR(15)` | `DEFAULT NULL` | 10-digit contact number |
| `department_id` | `INT` | `NOT NULL`, `FOREIGN KEY` | References `departments(department_id)` (`ON DELETE RESTRICT`, `ON UPDATE CASCADE`) |
| `admission_year` | `INT` | `NOT NULL` | 4-digit admission year |
| `semester` | `INT` | `NOT NULL` | Current semester (`1–8`) |
| `created_at` | `TIMESTAMP` | `DEFAULT CURRENT_TIMESTAMP` | Registration timestamp |

---

## 9. SQL Concepts Demonstrated

1. **Basic `SELECT` & `ORDER BY`:** Fetching all registered student records ordered by `student_id`.
2. **`WHERE` Conditions & `BETWEEN`:** Filtering students by admission year, year range (`BETWEEN ? AND ?`), semester, and multi-condition `AND` filters.
3. **Traditional Equijoin (`FROM students s, departments d WHERE s.department_id = d.department_id`):** Combining student records with department names without explicit `JOIN` keywords.
4. **Correlated Subqueries:** Calculating `total_students` per department (including zero-student departments) in `GET /api/departments` and Query 3.
5. **Aggregate Functions, `GROUP BY`, and `HAVING`:** Counting students per department and filtering groups with `HAVING COUNT(s.student_id) > ?`.
6. **Nested Subqueries (`MAX` & `AVG`):** Finding students in the highest-strength department(s) (handling ties via `IN`) and students in departments above the average strength across all departments.
7. **Read-Only Custom `SELECT` Execution:** Validating user-entered `SELECT` statements against comment/multi-statement/write-keyword checks and running them inside `SET TRANSACTION READ ONLY` with a 3-second timeout and 200-row cap.

---

## 10. Frontend–Backend Connectivity

- `frontend/js/api.js` automatically selects `http://localhost:3000/api` during local static development (port `8000`, Live Server, or `file://`) and `/api` when hosted on Vercel (same-origin).
- A shared `request()` helper sets `Content-Type: application/json`, catches network failures with a clear server-unreachable message, and extracts backend `{ message }` errors for HTTP `400`/`403`/`404`/`409`/`500` responses.
- `frontend/js/app.js` uses `async/await` with `try/catch` blocks, 200 ms debounced search with stale-request protection, and automatic dropdown recovery if the backend starts after the page is opened.

---

## 11. API Endpoint Documentation

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/status` | Checks Express server and MySQL connectivity (`SELECT 1`) |
| `GET` | `/api/departments` | Returns all departments with subquery-calculated `total_students` |
| `GET` | `/api/students` | Lists all students; supports `?search=&department_id=&semester=&admission_year=` |
| `GET` | `/api/students/:id` | Fetches a single student by `student_id` |
| `POST` | `/api/students` | Validates and registers a new student (`201 Created` / `409 Conflict`) |
| `PUT` | `/api/students/:id` | Updates an existing student record (`200 OK` / `404` / `409`) |
| `DELETE` | `/api/students/:id` | Deletes a student by `student_id` |
| `POST` | `/api/queries/run` | Executes one of the 10 whitelisted predefined queries (`{ queryId, params }`) |
| `POST` | `/api/queries/custom` | Validates and executes a read-only custom `SELECT` query (`{ sql }`) locally (`ENABLE_CUSTOM_SQL=true`); returns `403` when disabled in production (`ENABLE_CUSTOM_SQL=false`) |

---

## 12. Local Setup Instructions

### Prerequisites
- **Node.js** (v18+ recommended; built with v24.19.0) and **npm**
- **MySQL** (e.g., via **WampServer** running MySQL on `127.0.0.1:3306`)
- **Python 3** (or any static file server) to serve `frontend/`

### Step 1: Database Setup
1. Start WampServer and ensure the MySQL service is running on port `3306`.
2. Import [database/schema.sql](database/schema.sql) and [database/seed.sql](database/seed.sql) using phpMyAdmin or the MySQL CLI:
   ```powershell
   mysql -u root -p < database/schema.sql
   mysql -u root -p < database/seed.sql
   ```

### Step 2: Backend Installation & Configuration
1. Navigate to the `backend` folder and install dependencies:
   ```powershell
   cd backend
   npm install
   ```
2. Create `backend/.env` from `backend/.env.example`:
   ```powershell
   Copy-Item .env.example .env
   ```
3. Edit `backend/.env` with your local WampServer MySQL credentials:
   ```env
   PORT=3000
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=your_mysql_username
   DB_PASSWORD=your_mysql_password
   DB_NAME=campushub_db
   DB_SSL=false
   ENABLE_CUSTOM_SQL=true
   ```
   > **Security Note:** Never commit `backend/.env`, `backend/.env.tidb`, or any `.env.*` files containing actual database credentials.

4. Start the Express backend server (runs on port **`3000`**):
   ```powershell
   npm run dev
   ```
   *(Or `npm start` for a standard run.)*

### Step 3: Optional Local TiDB Cloud Testing
To test against a hosted **TiDB Cloud** cluster from your local machine:
1. Import [database/schema.sql](database/schema.sql) and [database/seed.sql](database/seed.sql) into your TiDB Cloud database.
2. Store your TiDB connection details in `backend/.env.tidb` (excluded from Git via `.gitignore`) with `DB_SSL=true` (TLS with `rejectUnauthorized: true` in `backend/config/db.js`).

### Step 4: Frontend Setup & Running Locally
1. From the `CampusHub` root folder, serve the `frontend/` directory on port **`8000`**:
   ```powershell
   python -m http.server 8000 --directory frontend
   ```
2. Open `http://localhost:8000` in your browser.

*(Note: CampusHub does not implement user authentication or login; all administrative views are directly accessible for academic demonstration.)*

---

## 12A. Vercel Deployment (Frontend + Backend + TiDB Cloud)

CampusHub is configured to deploy both the static frontend (`frontend/`) and the Express API (`api/index.js` → `backend/server.js`) on **Vercel**, connected to **TiDB Cloud**:

1. **Configuration Files:**
   - [vercel.json](vercel.json) runs `cd backend && npm install`, serves `frontend/` as the static output directory, and rewrites `/api/(.*)` to `/api/index.js` while preserving original paths, query parameters, and HTTP methods.
   - [api/index.js](api/index.js) exports the Express app from `backend/server.js` as a Vercel Serverless Function.
2. **Vercel Environment Variables:**
   In your Vercel Project Settings → **Environment Variables**, configure:
   - `DB_HOST` — Your TiDB Cloud host
   - `DB_PORT` — `4000` (standard TiDB Cloud port)
   - `DB_USER` — Your TiDB Cloud username
   - `DB_PASSWORD` — Your TiDB Cloud password
   - `DB_NAME` — `campushub_db`
   - `DB_SSL` — `true` (enables TLS with certificate verification)
   - `ENABLE_CUSTOM_SQL` — `false` (disables `POST /api/queries/custom` in production with `HTTP 403` while keeping all 10 predefined queries active)

---

## 13. Application Screenshots

> *Add captured screenshots of your running local application to a `screenshots/` folder and link them below:*

- **Dashboard:** `![Dashboard Screenshot](screenshots/dashboard.png)` *(placeholder)*
- **Students Directory & Filters:** `![Students Directory Screenshot](screenshots/students.png)` *(placeholder)*
- **Add / Edit Student Form:** `![Add Student Form Screenshot](screenshots/add-student.png)` *(placeholder)*
- **Departments Summary:** `![Departments Screenshot](screenshots/departments.png)` *(placeholder)*
- **Database Queries (SQL Workspace):** `![Database Queries Screenshot](screenshots/database-queries.png)` *(placeholder)*
- **Database Status:** `![Database Status Screenshot](screenshots/database-status.png)` *(placeholder)*

---

## 14. Testing Performed

- **JavaScript Syntax Checks:** Verified with `node --check` across all frontend and backend JS files.
- **Database & Schema Inspection:** Verified `PRIMARY KEY`, `UNIQUE`, and `FOREIGN KEY` constraints (`fk_student_department`) in `campushub_db`.
- **Backend API & CRUD Tests:** Tested `GET /api/status`, `GET /api/departments`, `GET /api/students` (combined filters + strict `400` validation), `POST`/`PUT`/`DELETE /api/students` lifecycle, JSON `404` & malformed-JSON `400` handling, all 10 predefined `POST /api/queries/run` queries, and `POST /api/queries/custom` (`SELECT`, `WHERE`, comma-equijoin, nested `SELECT`, 0-row result, SQL error handling, non-`SELECT` rejection, and multi-statement rejection).

---

## 15. Limitations

- No user authentication or role-based access control (out of academic project scope).
- Custom SQL queries disallow SQL comments (`--`, `#`, `/* */`), cap results at `200` rows, and enforce a `3000 ms` timeout.
- Frontend browser UI clicks were not automated in this environment; interactive browser testing should be verified locally at `http://localhost:8000`.

---

## 16. Future Enhancements

- Role-based administrator authentication (JWT / session-based).
- Dedicated read-only MySQL user (`GRANT SELECT ON campushub_db.*`) for Custom SQL execution.
- Department management (Add/Edit/Delete departments with safe dependency checks).
- CSV/PDF export for filtered student registration lists.

---

## 17. Author & Academic Information

- **Project:** CampusHub — Student Registration Management System
- **Domain:** Database Management Systems (DBMS) Academic Project (2nd Year CSE)
- **Author:** Kolli Sai Siddu
