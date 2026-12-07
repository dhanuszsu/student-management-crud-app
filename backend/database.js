const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const databaseDir = path.join(__dirname, '..', 'database');
const dbPath = path.join(databaseDir, 'students.db');
const schemaPath = path.join(__dirname, 'schema.sql');

// Ensure the database directory exists before opening the SQLite file
if (!fs.existsSync(databaseDir)) {
  fs.mkdirSync(databaseDir, { recursive: true });
}

const db = new Database(dbPath);

// Enable WAL mode for better concurrency and enforce foreign key constraints
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize database tables from schema.sql
const schema = fs.readFileSync(schemaPath, 'utf8');
db.exec(schema);

/**
 * Verifies that the database connection is alive and the students table exists.
 * @returns {{ ok: boolean, tableExists: boolean }}
 */
function verifyDatabase() {
  const row = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'students'")
    .get();
  return {
    ok: true,
    tableExists: Boolean(row),
  };
}

/**
 * Retrieves all students ordered by ID ascending.
 * @returns {Array<object>}
 */
function getAllStudents() {
  return db
    .prepare('SELECT id, name, email, age, department, year, created_at FROM students ORDER BY id ASC')
    .all();
}

/**
 * Retrieves a single student by ID.
 * @param {number} id
 * @returns {object|undefined}
 */
function getStudentById(id) {
  return db
    .prepare('SELECT id, name, email, age, department, year, created_at FROM students WHERE id = ?')
    .get(id);
}

/**
 * Inserts a new student record and returns the created row.
 * @param {{ name: string, email: string, age: number, department: string, year: number }} student
 * @returns {object}
 */
function createStudent({ name, email, age, department, year }) {
  const result = db
    .prepare('INSERT INTO students (name, email, age, department, year) VALUES (?, ?, ?, ?, ?)')
    .run(name, email, age, department, year);
  return getStudentById(result.lastInsertRowid);
}

/**
 * Updates an existing student record by ID and returns the updated row, or null if not found.
 * @param {number} id
 * @param {{ name: string, email: string, age: number, department: string, year: number }} student
 * @returns {object|null}
 */
function updateStudent(id, { name, email, age, department, year }) {
  const result = db
    .prepare(
      'UPDATE students SET name = ?, email = ?, age = ?, department = ?, year = ? WHERE id = ?'
    )
    .run(name, email, age, department, year, id);
  if (result.changes === 0) {
    return null;
  }
  return getStudentById(id);
}

/**
 * Deletes a student record by ID.
 * @param {number} id
 * @returns {boolean} True if a record was deleted, false otherwise.
 */
function deleteStudent(id) {
  const result = db.prepare('DELETE FROM students WHERE id = ?').run(id);
  return result.changes > 0;
}

module.exports = {
  db,
  verifyDatabase,
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
};
