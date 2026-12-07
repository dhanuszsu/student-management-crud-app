const path = require('path');
const express = require('express');
const { verifyDatabase } = require('./database');
const studentsRouter = require('./routes/students');

const app = express();
const PORT = process.env.PORT || 3000;

// Parse incoming JSON request bodies
app.use(express.json());

// Return clean JSON 400 response for malformed JSON payloads
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      status: 'error',
      message: 'Invalid JSON payload.',
    });
  }
  return next(err);
});

// Serve static frontend files
const frontendDir = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendDir));

// Student CRUD API routes
app.use('/api/students', studentsRouter);

// Health check endpoint to verify server and database connectivity
app.get('/api/health', (req, res) => {
  try {
    const dbStatus = verifyDatabase();
    res.json({
      status: 'ok',
      database: dbStatus,
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Database verification failed',
      error: error.message,
    });
  }
});

// Start the server after verifying the database connection
try {
  const dbStatus = verifyDatabase();
  if (!dbStatus.tableExists) {
    throw new Error('Students table was not initialized.');
  }

  app.listen(PORT, () => {
    console.log(`Database connected and students table verified.`);
    console.log(`Server is running at http://localhost:${PORT}`);
  });
} catch (error) {
  console.error('Failed to start server:', error.message);
  process.exit(1);
}
