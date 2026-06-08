const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authController = require('./controllers/authController');
const todoController = require('./controllers/todoController');
const requireAuth = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS so the React frontend (running on a different port) can call our APIs
// We read CORS_ORIGIN from .env, falling back to local Vite port
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true
}));

// Express middleware to parse incoming JSON request bodies
app.use(express.json());

// Root Health Check Route
app.get('/', (req, res) => {
  res.json({ 
    status: 'healthy', 
    message: 'MERN + SQL Todo List Backend Server is running.',
    timestamp: new Date()
  });
});

// Authentication Routes
app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);

// Todo CRUD Routes (all protected by requireAuth middleware)
app.get('/api/todos', requireAuth, todoController.getTodos);
app.get('/api/todos/stats', requireAuth, todoController.getStats);
app.post('/api/todos', requireAuth, todoController.createTodo);
app.put('/api/todos/:id', requireAuth, todoController.updateTodo);
app.delete('/api/todos/:id', requireAuth, todoController.deleteTodo);

// Global Error Handler Middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong on the server!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
