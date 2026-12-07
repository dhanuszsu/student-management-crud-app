# Student Management CRUD App

A full-stack Student Management web application built with Node.js, Express, SQLite (`better-sqlite3`), and a Vanilla HTML5/CSS3/JavaScript frontend.

## Overview

The application provides an academic directory dashboard for creating, viewing, searching, updating, and deleting student records. The Express server serves the static frontend and exposes a RESTful JSON API backed by a local SQLite database.

## Features

- **Dashboard Overview**: Displays live counts for total students, unique departments, and currently visible records.
- **Create Student**: Modal form with client-side and server-side validation for name, email, age, department, and year (1–4).
- **View & Search**: Responsive student table with real-time search by name, email, or department, plus dedicated empty and no-results states.
- **Edit Student**: Pre-populates the form with fresh data from `GET /api/students/:id` and saves updates via `PUT /api/students/:id`.
- **Delete Student**: Confirmation modal before removing a student record via `DELETE /api/students/:id`.
- **Validation & Error Handling**: Enforces field rules, rejects duplicate emails with `409 Conflict`, prevents duplicate form submissions, and handles network/API errors gracefully.
- **Persistent Storage**: All student records are stored in a local SQLite database (`database/students.db`) with Write-Ahead Logging (WAL) enabled, so data persists across server restarts.

## Technology Stack

- **Backend**: Node.js, Express (`^5.3.0`)
- **Database**: SQLite via `better-sqlite3` (`^13.2.0`)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript (Fetch API)

## Project Structure

```text
student-management-crud-app/
├── backend/
│   ├── routes/
│   │   └── students.js   # Modular Express router for /api/students
│   ├── database.js       # SQLite connection, schema init, and parameterized queries
│   ├── schema.sql        # SQLite table definition and CHECK constraints
│   └── server.js         # Express server, middleware, and static file serving
├── database/             # Runtime SQLite database files (gitignored)
├── frontend/
│   ├── index.html        # Dashboard, table, and Add/Edit/Delete modals
│   ├── style.css         # Editorial dashboard styling and responsive layout
│   └── script.js         # Vanilla JS Fetch API integration and UI state management
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Database Schema

Defined in `backend/schema.sql` and initialized automatically when the server starts:

```sql
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  email TEXT NOT NULL UNIQUE CHECK (email LIKE '%_@_%._%'),
  age INTEGER NOT NULL CHECK (age >= 15 AND age <= 120),
  department TEXT NOT NULL CHECK (length(trim(department)) > 0),
  year INTEGER NOT NULL CHECK (year >= 1 AND year <= 6),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

> **Note**: SQLite stores records on disk in `database/students.db`, ensuring data persists across application and server restarts. The API additionally restricts `year` to integers between `1` and `4`.

## API Endpoints

All endpoints return JSON using a consistent `{ status, ... }` envelope.

| Method | Endpoint | Description | Success Status |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Check server and SQLite table status | `200` |
| `GET` | `/api/students` | Retrieve all students ordered by `id` | `200` |
| `GET` | `/api/students/:id` | Retrieve a single student by ID | `200` |
| `POST` | `/api/students` | Create a new student record | `201` |
| `PUT` | `/api/students/:id` | Update an existing student record | `200` |
| `DELETE` | `/api/students/:id` | Delete a student record | `200` |

### Example API Requests & Responses

#### Create a Student (`POST /api/students`)

Request body:
```json
{
  "name": "Elena Rostova",
  "email": "elena@university.edu",
  "age": 20,
  "department": "Computer Science",
  "year": 2
}
```

Success response (`201 Created`):
```json
{
  "status": "ok",
  "message": "Student created successfully.",
  "data": {
    "id": 1,
    "name": "Elena Rostova",
    "email": "elena@university.edu",
    "age": 20,
    "department": "Computer Science",
    "year": 2,
    "created_at": "2026-12-07 12:00:00"
  }
}
```

Validation error response (`400 Bad Request`):
```json
{
  "status": "error",
  "message": "Validation failed.",
  "errors": [
    "Email must be a valid email address.",
    "Year must be an integer between 1 and 4."
  ]
}
```

Duplicate email response (`409 Conflict`):
```json
{
  "status": "error",
  "message": "A student with this email already exists."
}
```

#### Get All Students (`GET /api/students`)

Response (`200 OK`):
```json
{
  "status": "ok",
  "data": [
    {
      "id": 1,
      "name": "Elena Rostova",
      "email": "elena@university.edu",
      "age": 20,
      "department": "Computer Science",
      "year": 2,
      "created_at": "2026-12-07 12:00:00"
    }
  ]
}
```

#### Update a Student (`PUT /api/students/1`)

Request body:
```json
{
  "name": "Elena Rostova",
  "email": "elena@university.edu",
  "age": 21,
  "department": "Data Science",
  "year": 3
}
```

Response (`200 OK`):
```json
{
  "status": "ok",
  "message": "Student updated successfully.",
  "data": {
    "id": 1,
    "name": "Elena Rostova",
    "email": "elena@university.edu",
    "age": 21,
    "department": "Data Science",
    "year": 3,
    "created_at": "2026-12-07 12:00:00"
  }
}
```

#### Delete a Student (`DELETE /api/students/1`)

Response (`200 OK`):
```json
{
  "status": "ok",
  "message": "Student deleted successfully.",
  "data": {
    "id": 1
  }
}
```

## Installation & Setup

1. Clone or download the repository and open the project directory:
   ```bash
   cd student-management-crud-app
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

## Running the Application

Start the Express server:
```bash
npm start
```

The server initializes `database/students.db` automatically if it does not already exist and starts listening on `http://localhost:3000` (or the port specified in `process.env.PORT`).

Open `http://localhost:3000` in your browser to use the dashboard.

## Testing CRUD Operations

### Via the Web UI
1. Open `http://localhost:3000`.
2. Click **Add Student**, submit valid details, and confirm the new row appears in the table and the **Total Students** counter increments.
3. Use the search bar to filter by name, email, or department.
4. Click **Edit** on a row, modify fields, and save to verify updates.
5. Click **Delete** on a row and confirm removal in the confirmation modal.
6. Restart `npm start` and reload `http://localhost:3000` to confirm saved records persist in SQLite.

### Via `curl`
```bash
# List all students
curl http://localhost:3000/api/students

# Create a student
curl -X POST http://localhost:3000/api/students \
  -H "Content-Type: application/json" \
  -d '{"name":"Elena Rostova","email":"elena@university.edu","age":20,"department":"Computer Science","year":2}'

# Update student 1
curl -X PUT http://localhost:3000/api/students/1 \
  -H "Content-Type: application/json" \
  -d '{"name":"Elena Rostova","email":"elena@university.edu","age":21,"department":"Data Science","year":3}'

# Delete student 1
curl -X DELETE http://localhost:3000/api/students/1
```
