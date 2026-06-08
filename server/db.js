const mysql = require('mysql2/promise');
require('dotenv').config();

const dbHost = process.env.DB_HOST || 'localhost';
const dbUser = process.env.DB_USER || 'root';
// If user has not replaced the placeholder password, fallback to empty string (default for local MySQL setups)
const dbPassword = process.env.DB_PASSWORD === 'your_mysql_root_password_here' ? '' : (process.env.DB_PASSWORD || '');
const dbName = process.env.DB_NAME || 'questflow';

let pool;

async function initDB() {
  try {
    // 1. Establish initial connection to MySQL server (without specifying DB name yet)
    const connection = await mysql.createConnection({
      host: dbHost,
      user: dbUser,
      password: dbPassword
    });

    // 2. Create the database if it doesn't exist
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await connection.end();

    // 3. Create a connection pool for the specific database
    // Connection pool is essential to reuse TCP connections, improving performance under load.
    pool = mysql.createPool({
      host: dbHost,
      user: dbUser,
      password: dbPassword,
      database: dbName,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    console.log(`Connected to MySQL database: ${dbName}`);

    // 4. Create users table if it doesn't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB;
    `);

    // 5. Create todos table with foreign key reference to users
    // CASCADE delete ensures user deletion cleans up all related tasks
    await pool.query(`
      CREATE TABLE IF NOT EXISTS todos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        title VARCHAR(150) NOT NULL,
        description TEXT,
        priority VARCHAR(10) DEFAULT 'medium',
        category VARCHAR(50) DEFAULT 'General',
        due_date DATE,
        is_completed BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `);

    console.log('MySQL Database tables verified/created successfully.');
  } catch (error) {
    console.error('Database connection / initialization failed:', error.message);
    console.warn('\n👉 WORKSPACE REMINDER: Please make sure your local MySQL server is running and check the DB_PASSWORD in server/.env if needed.');
  }
}

// Execute database bootstrap
initDB();

module.exports = {
  // Query helper to execute SQL queries using pool
  query: async (sql, params) => {
    if (!pool) {
      // Small delay retry if pool is not ready yet
      await new Promise(resolve => setTimeout(resolve, 500));
      if (!pool) throw new Error('Database pool not initialized.');
    }
    const [rows] = await pool.query(sql, params);
    return rows;
  },
  getPool: () => pool
};
