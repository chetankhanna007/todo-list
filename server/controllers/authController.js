const db = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_12345';

// Register a new user
exports.register = async (req, res) => {
  const { username, email, password } = req.body;

  // Simple validation
  if (!username || !email || !password) {
    return res.status(400).json({ message: 'Please provide username, email, and password.' });
  }

  try {
    // 1. Check if user already exists (using MySQL ? placeholders)
    const userExistsQuery = 'SELECT id FROM users WHERE email = ? OR username = ?';
    const existingUsers = await db.query(userExistsQuery, [email, username]);
    
    if (existingUsers.length > 0) {
      return res.status(400).json({ message: 'Username or Email is already registered.' });
    }

    // 2. Hash the password before saving (Security standard)
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 3. Insert user into SQL Database
    const insertQuery = `
      INSERT INTO users (username, email, password_hash) 
      VALUES (?, ?, ?)
    `;
    const result = await db.query(insertQuery, [username, email, passwordHash]);
    const insertId = result.insertId;

    // 4. Generate JWT token using the new user ID
    const token = jwt.sign(
      { id: insertId, username },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'User registered successfully!',
      token,
      user: {
        id: insertId,
        username,
        email
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration.' });
  }
};

// Login existing user
exports.login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Please enter email and password.' });
  }

  try {
    // 1. Fetch user from database
    const selectQuery = 'SELECT * FROM users WHERE email = ?';
    const users = await db.query(selectQuery, [email]);

    if (users.length === 0) {
      return res.status(400).json({ message: 'Invalid credentials (user not found).' });
    }

    const user = users[0];

    // 2. Compare hashed password with client-submitted password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials (incorrect password).' });
    }

    // 3. Generate JWT token
    const token = jwt.sign(
      { id: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Logged in successfully!',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login.' });
  }
};
