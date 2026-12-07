const express = require('express');
const {
  getAllStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
} = require('../database');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Parses and validates a route :id parameter as a positive safe integer.
 * @param {string} rawId
 * @returns {number|null}
 */
function parseStudentId(rawId) {
  if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
    return null;
  }
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/**
 * Validates and normalizes student payload fields.
 * @param {unknown} body
 * @returns {{ errors: string[], data: { name: string, email: string, age: number, department: string, year: number } | null }}
 */
function validateStudentPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['Request body must be a JSON object.'], data: null };
  }

  const errors = [];
  const { name, email, age, department, year } = body;

  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (!trimmedName) {
    errors.push('Name must be a non-empty string.');
  }

  const trimmedEmail = typeof email === 'string' ? email.trim() : '';
  if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
    errors.push('Email must be a valid email address.');
  }

  if (typeof age !== 'number' || !Number.isInteger(age) || age <= 0) {
    errors.push('Age must be a valid positive integer.');
  }

  const trimmedDepartment = typeof department === 'string' ? department.trim() : '';
  if (!trimmedDepartment) {
    errors.push('Department must be a non-empty string.');
  }

  if (typeof year !== 'number' || !Number.isInteger(year) || year < 1 || year > 4) {
    errors.push('Year must be an integer between 1 and 4.');
  }

  if (errors.length > 0) {
    return { errors, data: null };
  }

  return {
    errors: [],
    data: {
      name: trimmedName,
      email: trimmedEmail,
      age,
      department: trimmedDepartment,
      year,
    },
  };
}

/**
 * Maps SQLite errors to appropriate HTTP status codes and JSON responses.
 * @param {import('express').Response} res
 * @param {Error & { code?: string }} error
 */
function handleDatabaseError(res, error) {
  if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({
      status: 'error',
      message: 'A student with this email already exists.',
    });
  }

  if (error.code === 'SQLITE_CONSTRAINT_CHECK') {
    return res.status(400).json({
      status: 'error',
      message: 'Student data violates database constraints.',
      errors: [error.message],
    });
  }

  return res.status(500).json({
    status: 'error',
    message: 'Database operation failed.',
  });
}

// GET /api/students - Retrieve all students
router.get('/', (req, res) => {
  try {
    const students = getAllStudents();
    return res.json({
      status: 'ok',
      data: students,
    });
  } catch (error) {
    return handleDatabaseError(res, error);
  }
});

// GET /api/students/:id - Retrieve a single student by ID
router.get('/:id', (req, res) => {
  const id = parseStudentId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid student ID. ID must be a positive integer.',
    });
  }

  try {
    const student = getStudentById(id);
    if (!student) {
      return res.status(404).json({
        status: 'error',
        message: 'Student not found.',
      });
    }

    return res.json({
      status: 'ok',
      data: student,
    });
  } catch (error) {
    return handleDatabaseError(res, error);
  }
});

// POST /api/students - Create a new student
router.post('/', (req, res) => {
  const { errors, data } = validateStudentPayload(req.body);
  if (errors.length > 0) {
    return res.status(400).json({
      status: 'error',
      message: 'Validation failed.',
      errors,
    });
  }

  try {
    const created = createStudent(data);
    return res.status(201).json({
      status: 'ok',
      message: 'Student created successfully.',
      data: created,
    });
  } catch (error) {
    return handleDatabaseError(res, error);
  }
});

// PUT /api/students/:id - Update an existing student
router.put('/:id', (req, res) => {
  const id = parseStudentId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid student ID. ID must be a positive integer.',
    });
  }

  const { errors, data } = validateStudentPayload(req.body);
  if (errors.length > 0) {
    return res.status(400).json({
      status: 'error',
      message: 'Validation failed.',
      errors,
    });
  }

  try {
    const existing = getStudentById(id);
    if (!existing) {
      return res.status(404).json({
        status: 'error',
        message: 'Student not found.',
      });
    }

    const updated = updateStudent(id, data);
    return res.json({
      status: 'ok',
      message: 'Student updated successfully.',
      data: updated,
    });
  } catch (error) {
    return handleDatabaseError(res, error);
  }
});

// DELETE /api/students/:id - Delete an existing student
router.delete('/:id', (req, res) => {
  const id = parseStudentId(req.params.id);
  if (id === null) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid student ID. ID must be a positive integer.',
    });
  }

  try {
    const deleted = deleteStudent(id);
    if (!deleted) {
      return res.status(404).json({
        status: 'error',
        message: 'Student not found.',
      });
    }

    return res.json({
      status: 'ok',
      message: 'Student deleted successfully.',
      data: { id },
    });
  } catch (error) {
    return handleDatabaseError(res, error);
  }
});

module.exports = router;
