-- Schema definition for the Student Management CRUD App

CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  email TEXT NOT NULL UNIQUE CHECK (email LIKE '%_@_%._%'),
  age INTEGER NOT NULL CHECK (age >= 15 AND age <= 120),
  department TEXT NOT NULL CHECK (length(trim(department)) > 0),
  year INTEGER NOT NULL CHECK (year >= 1 AND year <= 6),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
