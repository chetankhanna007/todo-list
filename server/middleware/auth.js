const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_12345';

module.exports = function (req, res, next) {
  // Get token from header (usually format: "Bearer <token>")
  const authHeader = req.header('Authorization');
  
  if (!authHeader) {
    return res.status(401).json({ message: 'Access denied. No authorization token provided.' });
  }

  const token = authHeader.split(' ')[1]; // Extract token after "Bearer"

  if (!token) {
    return res.status(401).json({ message: 'Access denied. Token format is invalid (should be Bearer <token>).' });
  }

  try {
    // Verify token signature and decode its payload
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Attach decoded user info (like user_id) to the request object
    req.user = decoded;
    
    // Move to the next middleware or controller
    next();
  } catch (error) {
    console.error('JWT verification error:', error.message);
    res.status(401).json({ message: 'Token is invalid or expired.' });
  }
};
