# QuestFlow 🚀 (MERN + SQL Todo & Productivity Dashboard)

QuestFlow is a premium, full-stack task management dashboard designed to showcase modern web development best practices. It features a stateless JWT user authentication system, complete CRUD task operations with dynamic server-side filtering/sorting, and a productivity metrics panel powered by PostgreSQL aggregate SQL queries.

This project uses a monorepo structure with a **React (Vite)** frontend and an **Express (Node.js)** backend, communicating with a **PostgreSQL** relational database.

---

## 🛠️ Technical Stack & Architecture Rationale

During an interview, you can use these points to explain the design decisions:

### 1. Relational Database (PostgreSQL)
*   **Why SQL instead of NoSQL (MongoDB)?** 
    *   **Data Integrity & Constraints**: Tasks *must* always belong to a valid user. We enforce this using a Foreign Key constraint (`user_id REFERENCES users(id) ON DELETE CASCADE`). If a user deletes their account, database-level cascading cleans up their tasks automatically, avoiding orphaned data.
    *   **ACID Compliance**: Ensures that database transactions (e.g., adding user tasks) are processed reliably.
    *   **Direct Driver (`pg`) over ORM**: We write raw SQL queries rather than using abstractions like Prisma or Sequelize. This shows deep knowledge of SQL syntax, join clauses, index creations, and query optimizations.

### 2. Frontend (React + Vite)
*   **Why Vite?** It uses native ES modules for near-instant developer server start times and Hot Module Replacement (HMR), replacing slower legacy utilities like Create React App (CRA).
*   **Single Page Application (SPA)**: Using React hooks (`useState`, `useEffect`, `useMemo`) allows us to manage application state client-side, giving the user desktop-level speed with zero full-page reloads.
*   **Glassmorphic Design**: Built using pure vanilla CSS variables, dark-theme layout, translucent card panels with backdrop blurs (`backdrop-filter`), and micro-animations for interactive engagement.

### 3. Backend REST API (Node.js + Express)
*   **Asynchronous Event Loop**: Node.js handles I/O non-blockingly, making it highly efficient for standard Web REST APIs.
*   **Stateless Authentication (JWT)**: JSON Web Tokens are signed by the server and stored client-side in `localStorage`. The server verifies the token signature on each protected request, eliminating the need to store session states in memory (making it horizontally scalable).
*   **Connection Pooling**: Instead of opening a new TCP connection to PostgreSQL on every HTTP request, we use `pg.Pool` to maintain a cache of active connections, maximizing database throughput.

---

## 📊 Database Schema Design

The application utilizes a one-to-many relationship (`users` has many `todos`):

```sql
-- Users Table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Todos Table
CREATE TABLE todos (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE NOT NULL,
    title VARCHAR(150) NOT NULL,
    description TEXT,
    priority VARCHAR(10) CHECK (priority IN ('low', 'medium', 'high')) DEFAULT 'medium',
    category VARCHAR(50) DEFAULT 'General',
    due_date DATE,
    is_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Optimization Indexes
CREATE INDEX idx_todos_user_id ON todos(user_id);
```

---

## 🔌 API Documentation

All routes except Auth require the `Authorization: Bearer <token>` header.

### Authentication Endpoints
*   `POST /api/auth/register` - Creates a new account. Returns a JWT and user object.
*   `POST /api/auth/login` - Authenticates existing credentials. Returns a JWT.

### Task Management Endpoints
*   `POST /api/todos` - Creates a new task.
*   `GET /api/todos` - Fetches user tasks. Supports query parameters:
    *   `search` (string) - Searches title/description.
    *   `priority` (low/medium/high) - Filter by priority.
    *   `category` (string) - Filter by category tag.
    *   `is_completed` (true/false) - Filter by status.
    *   `sort_by` (`due_date_asc`, `due_date_desc`, `priority_high`, or default newest).
*   `PUT /api/todos/:id` - Updates specific fields of a task (title, status, etc.).
*   `DELETE /api/todos/:id` - Deletes a task.
*   `GET /api/todos/stats` - Fetches aggregate statistics:
    *   `summary`: counts of total, completed, and pending tasks.
    *   `priorityBreakdown`: grouping by priorities.
    *   `categoryBreakdown`: grouping by categories.

---

## 🚀 Local Installation & Run Guide

### 1. Clone the repository and configure Environment Variables
Create a file named `.env` inside the `server/` directory:
```env
PORT=5000
DATABASE_URL=your_postgresql_database_connection_url
JWT_SECRET=generate_a_secure_random_key_here
CORS_ORIGIN=http://localhost:5173
```

### 2. Set up the Database
Copy the SQL statements in `database.sql` and run them on your PostgreSQL database to initialize the tables and indexes.

### 3. Run the Backend Server
```bash
cd server
npm install
npm run dev     # Starts server with automatic hot reloading
```

### 4. Run the React Client
```bash
cd client
npm install
npm run dev     # Starts the local development server (http://localhost:5173)
```

---

## 🌐 Production Deployment Guide (Hosting Properly)

For the interview requirement of **hosting the project properly**, we will deploy using the following free tier services:

### 1. Relational Database: Neon.tech (PostgreSQL)
1. Go to [Neon.tech](https://neon.tech/) and sign up for a free account.
2. Create a project and name it `QuestFlow`.
3. In the Neon Console, copy your **Connection String** (choose the `Pooler` connection string).
4. Paste this connection string into your `server/.env` file as the `DATABASE_URL`.
5. Go to the "SQL Editor" tab in Neon, paste the contents of `database.sql`, and execute it to create the tables.

### 2. Backend API: Render.com
1. Push your repository to GitHub.
2. Sign up on [Render.com](https://render.com/) and click **New > Web Service**.
3. Connect your GitHub repository.
4. Set the following details:
   * **Root Directory**: `server`
   * **Build Command**: `npm install`
   * **Start Command**: `node index.js`
5. Go to the **Environment** tab on Render and add the following keys:
   * `DATABASE_URL`: (your Neon database connection string)
   * `JWT_SECRET`: (a secure random string)
   * `NODE_ENV`: `production`
6. Click **Deploy**. Render will generate a public URL for your API (e.g., `https://questflow-api.onrender.com`).

### 3. Frontend Client: Vercel or Netlify
1. Go to your frontend code at `client/src/utils/api.js` and update the `API_BASE_URL` to point to your deployed Render URL instead of `http://localhost:5000/api`.
   *(Tip: You can use `import.meta.env.VITE_API_URL` to toggle between local and production environment variables).*
2. Push the code change to GitHub.
3. Sign up on [Vercel.com](https://vercel.com/) and click **Add New > Project**.
4. Import your GitHub repository.
5. In the configuration settings:
   * **Root Directory**: `client`
   * **Framework Preset**: `Vite`
   * **Build Command**: `npm run build`
   * **Output Directory**: `dist`
6. Click **Deploy**. Vercel will build your React application and host it on a public domain!
