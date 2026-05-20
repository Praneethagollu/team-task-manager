TaskFlow - Team Task Manager
============================

A full-stack web application for team task management with role-based access control.

TECH STACK
----------
- Frontend: React 18 + React Router + Axios
- Backend: Node.js + Express.js
- Database: PostgreSQL
- Authentication: JWT (JSON Web Tokens)
- Deployment: Railway

FEATURES
--------
1. Authentication
   - User signup and login with JWT-based sessions
   - Password hashing with bcryptjs
   - Protected routes

2. Project Management
   - Create, update, delete projects
   - Role-based access: Admin and Member roles
   - View all projects you belong to

3. Team Management
   - Admins can add/remove team members
   - Admins can assign Admin or Member roles
   - Email-based member invitations

4. Task Management
   - Create, edit, delete tasks within projects
   - Task statuses: To Do, In Progress, Done
   - Priority levels: Low, Medium, High
   - Due date tracking with overdue indicators
   - Assign tasks to team members

5. Dashboard
   - Overview stats (projects, active tasks, completed, overdue)
   - All your assigned tasks in one view
   - Quick navigation to projects

6. Views
   - Kanban board view with drag-free status updates
   - List view with sortable columns
   - Team management view

ROLE-BASED ACCESS CONTROL
--------------------------
- Admin: Full access - create/delete project, manage members, all task operations
- Member: Can view project, create tasks, edit/delete own tasks, update task status

API ENDPOINTS
-------------
Auth:
  POST /api/auth/signup     - Register new user
  POST /api/auth/login      - Login and get JWT
  GET  /api/auth/me         - Get current user
  GET  /api/auth/users      - List all users

Projects:
  GET    /api/projects       - Get my projects
  POST   /api/projects       - Create project
  GET    /api/projects/:id   - Get project details
  PUT    /api/projects/:id   - Update project (admin)
  DELETE /api/projects/:id   - Delete project (admin)

Tasks:
  GET    /api/tasks/project/:id  - Get tasks for project
  GET    /api/tasks/my           - Get my assigned tasks
  POST   /api/tasks              - Create task
  PUT    /api/tasks/:id          - Update task
  DELETE /api/tasks/:id          - Delete task

Teams:
  GET    /api/teams/:projectId/members         - Get members
  POST   /api/teams/:projectId/members         - Add member (admin)
  PUT    /api/teams/:projectId/members/:userId - Update role (admin)
  DELETE /api/teams/:projectId/members/:userId - Remove member (admin)

ENVIRONMENT VARIABLES
---------------------
DATABASE_URL  - PostgreSQL connection string (provided by Railway)
JWT_SECRET    - Secret key for JWT signing
PORT          - Server port (provided by Railway)
NODE_ENV      - Set to "production" for Railway deployment

HOW TO RUN LOCALLY
------------------
1. Clone the repository
2. Set up PostgreSQL and create a database
3. Copy backend/.env.example to backend/.env and fill in values
4. Run: cd backend && npm install && npm start
5. Run: cd frontend && npm install && npm run dev
6. Open http://localhost:5173

DEPLOYMENT (Railway)
--------------------
1. Push code to GitHub
2. Go to railway.app and create new project from GitHub repo
3. Add a PostgreSQL plugin to the project
4. Railway auto-sets DATABASE_URL
5. Add environment variable: JWT_SECRET=your_secret_here
6. Railway auto-builds and deploys using railway.toml config

DATABASE SCHEMA
---------------
users           - id, name, email, password, created_at
projects        - id, name, description, owner_id, created_at
project_members - id, project_id, user_id, role (admin/member)
tasks           - id, title, description, status, priority, due_date,
                  project_id, assigned_to, created_by, created_at

Author: [Your Name]
