# SmartFlow — Industry Operations & Workflow Management System

SmartFlow is a full-stack industrial operations management platform built for manufacturing facilities and multi-department industrial organizations. It centralizes employee directories, department operations, operational task tracking with dependency graphs, multi-stage approval workflows, equipment maintenance, real-time/in-app notifications, and performance analytics.

---

## Key Features

### 1. Role-Based Access Control (RBAC)
Supports five distinct operational roles enforced on the backend middleware & reflected in the frontend UI:
- **Super Admin** — Organization settings, departments, employees, roles, analytics, escalation rules.
- **Manager** — Department operations, task creation & deletion, workflow management, stage approvals, reports.
- **Supervisor** — Team task assignment, progress review, stage approvals, maintenance management.
- **Employee** — Assigned tasks, status updates, checklists, comments, workflow submission.
- **Maintenance Staff** — Equipment status updates, maintenance tickets, and technician repair logs.

### 2. Two Clearly Separated Application Modes
- **Demo Mode (Local Prototype)**: Works immediately with zero Firebase configuration using realistic synthetic industrial seed data for **BharatForge Precision Systems Pvt. Ltd.** Includes a live role-switcher in the top bar and local browser persistence (`localStorage`). Clearly labeled as a local prototype.
- **Firebase Mode (Production Architecture)**: Uses Firebase Web SDK Authentication, sends Firebase ID tokens (`Authorization: Bearer <token>`) via Axios to the Node.js + Express REST API, persists organization-isolated records in Cloud Firestore via Firebase Admin SDK, and supports Firestore real-time notification listeners.

### 3. Operational Modules
- **Operations Dashboard**: Real-time KPI cards, Task Completion Trend area chart, Department Performance bar chart, Priority Distribution donut chart, Employee Workload overview, Upcoming/Overdue deadlines, Maintenance alerts, Activity history, and manual Overdue Escalation trigger.
- **Organization Management**: Organization profile, Departments CRUD, Employees directory with search, filters, onboarding/editing, and activation/deactivation.
- **Task Management & Dependency Engine**:
  - Table view (sortable & paginated) and Kanban board view.
  - Multi-criteria search & filters (Department, Priority, Status, Due Date).
  - **Task Dependencies**: Link prerequisite tasks, detect circular dependencies via graph DFS before saving, display blocked status explanations, and enforce dependency completion before starting/completing downstream tasks (enforced in both Demo Mode & Express backend).
  - Checklists, shift comments, attachments metadata, and delete confirmation dialogs.
- **Workflow & Multi-Stage Approvals**: Create configurable multi-stage workflows, submit drafts, view visual approval timelines, inspect pending approval queues, and approve/reject stages with remarks.
- **Equipment & Maintenance Management**: Asset registry with overdue preventive maintenance (PM) alerts, equipment detail history, maintenance request tickets, technician assignment, and repair logs.
- **Analytics, Workload Balancing & CSV Reports**: Date range filters (7d / 30d / 90d / custom), workload capacity indicators (`High`, `Balanced`, `Low`), and 1-click CSV export for Tasks, Departments, Workload, and Maintenance reports.
- **Overdue Escalation Engine & Activity History**: Evaluates overdue tasks, flags escalations, generates notifications, and logs chronological audit events.

---

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router DOM, Lucide React, Recharts, Framer Motion, React Hook Form, Zod, React Hot Toast, Axios, date-fns, Firebase Web SDK
- **Backend**: Node.js, Express.js, Firebase Admin SDK, Zod, Helmet, CORS, Morgan, dotenv, Nodemon
- **Database & Auth**: Firebase Authentication, Cloud Firestore, Firebase Storage

---

## Project Folder Structure

```text
smartflow/
├── backend/
│   ├── src/
│   │   ├── config/          # env.js, firebaseAdmin.js
│   │   ├── controllers/     # Route handlers for all domains
│   │   ├── middleware/      # authenticate, authorize, validateRequest, errorHandler
│   │   ├── models/          # firestoreCollections.js
│   │   ├── routes/          # Express /api/v1/* routers
│   │   ├── services/        # Business logic (dependencies, workflows, escalation, analytics)
│   │   ├── utils/           # ApiError, ApiResponse, asyncHandler
│   │   ├── validators/      # Zod request schemas
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── src/
│   ├── components/
│   │   ├── charts/          # AreaChart, BarChart, DonutChart
│   │   ├── common/          # Button, Badge, Modal, DataTable, SearchBar, StatCard, ConfirmDialog
│   │   └── layout/          # AppLayout, Sidebar, Topbar, MobileNavigation, PageHeader
│   ├── context/             # AuthContext, ThemeContext
│   ├── data/                # Realistic industrial Demo Mode seed data
│   ├── features/            # Domain-specific feature forms (TaskForm)
│   ├── firebase/            # Firebase Web SDK initialization
│   ├── hooks/               # useAuth, useTasks, useNotifications
│   ├── pages/               # All operational pages by module
│   ├── routes/              # AppRoutes, ProtectedRoute
│   ├── services/            # Axios client + domain service adapters
│   └── utils/               # constants, dateUtils, formatters, validators
├── firestore.rules
├── .env.example
├── package.json
└── README.md
```

---

## Getting Started

### 1. Install Dependencies

From the project root:

```bash
npm install
cd backend
npm install
cd ..
```

### 2. Run in Demo Mode (Zero Firebase Setup Required)

Start the frontend:

```bash
npm run dev
```

Open `http://localhost:5173`, choose any of the 5 roles in the **Prototype Demo Workspace** card, and click **Launch Demo**. Use the top-bar **Demo Role** selector at any time to switch between `Super Admin`, `Manager`, `Supervisor`, `Employee`, and `Maintenance Staff`.

### 3. Run the Express Backend

```bash
cd backend
npm run dev
```

The Express server listens on `http://localhost:5000` by default. Verify health at:

```text
GET http://localhost:5000/api/v1/health
```

---

## Firebase Mode Configuration

To connect SmartFlow to a live Firebase project:

1. **Create a Firebase Project** in the Firebase Console and enable:
   - **Authentication** (Email/Password provider)
   - **Cloud Firestore**
   - **Firebase Storage**
2. **Configure Frontend Environment (`.env`)**: Copy `.env.example` to `.env` in the root folder and populate your Firebase Web App config:
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api/v1
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   ```
3. **Configure Backend Environment (`backend/.env`)**: Copy `backend/.env.example` to `backend/.env` and provide a Firebase Service Account JSON path (keep it outside git!):
   ```env
   PORT=5000
   NODE_ENV=development
   CLIENT_URL=http://localhost:5173
   FIREBASE_PROJECT_ID=your_project_id
   GOOGLE_APPLICATION_CREDENTIALS=C:/path/to/serviceAccountKey.json
   ```
4. **Provision Firestore Organization & User Documents**:
   - Create an organization document in `organizations/{orgId}`.
   - Create user profile documents in `users/{firebaseAuthUid}` with `organizationId`, `departmentId`, `role`, `fullName`, `email`, and `status: "Active"`.
5. **Deploy Firestore Security Rules**: Deploy `firestore.rules` to Firebase so direct client SDK listeners remain organization-isolated.

---

## REST API Overview (`/api/v1`)

| Domain | Endpoints |
| :--- | :--- |
| **Health** | `GET /api/v1/health` |
| **Auth** | `GET /api/v1/auth/me`, `POST /api/v1/auth/profile` |
| **Organization** | `GET /api/v1/organizations`, `GET /api/v1/organizations/:id`, `PATCH /api/v1/organizations/:id` |
| **Departments** | `GET /api/v1/departments`, `POST /api/v1/departments`, `PATCH /api/v1/departments/:id`, `DELETE /api/v1/departments/:id` |
| **Employees** | `GET /api/v1/employees`, `POST /api/v1/employees`, `GET /api/v1/employees/:id`, `PATCH /api/v1/employees/:id`, `PATCH /api/v1/employees/:id/status` |
| **Tasks** | `GET /api/v1/tasks`, `POST /api/v1/tasks`, `GET /api/v1/tasks/:id`, `PATCH /api/v1/tasks/:id`, `DELETE /api/v1/tasks/:id`, `PATCH /api/v1/tasks/:id/status`, `POST /api/v1/tasks/:id/comments`, `POST /api/v1/tasks/:id/dependencies`, `POST /api/v1/tasks/escalate-overdue` |
| **Workflows & Approvals** | `GET /api/v1/workflows`, `POST /api/v1/workflows`, `GET /api/v1/workflows/:id`, `PATCH /api/v1/workflows/:id`, `POST /api/v1/workflows/:id/submit`, `GET /api/v1/approvals`, `POST /api/v1/approvals/:id/approve`, `POST /api/v1/approvals/:id/reject` |
| **Maintenance** | `GET /api/v1/equipment`, `POST /api/v1/equipment`, `PATCH /api/v1/equipment/:id`, `GET /api/v1/maintenance`, `POST /api/v1/maintenance`, `GET /api/v1/maintenance/:id`, `PATCH /api/v1/maintenance/:id` |
| **Notifications** | `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, `PATCH /api/v1/notifications/read-all` |
| **Analytics** | `GET /api/v1/analytics/overview`, `GET /api/v1/analytics/departments`, `GET /api/v1/analytics/workload`, `GET /api/v1/analytics/maintenance`, `GET /api/v1/analytics/reports`, `GET /api/v1/analytics/activity`, `GET /api/v1/analytics/escalation-rules`, `PATCH /api/v1/analytics/escalation-rules` |

---

## Scheduled Overdue Escalation in Production

In Demo Mode and via `POST /api/v1/tasks/escalate-overdue`, managers and super admins can manually trigger the overdue escalation check. For automated production execution, deploy a **Firebase Cloud Function (Pub/Sub Scheduled Trigger)** running every 1–4 hours using the same escalation query (`dueDate < now && status != 'Completed' && escalated == false`) to flag overdue tasks and write notifications to Firestore.
