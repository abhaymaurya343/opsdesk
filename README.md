# OpsDesk — Realtime Complaint & Operations Management Platform

A professional, full-stack, enterprise-grade **Complaint and Operations Management System** with role-based access control, automatic ticket generation, SLA monitoring, real-time WebSocket notifications, and an analytics dashboard.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Go (Gin, GORM, Gorilla WebSocket) |
| **Frontend** | Next.js 14 (App Router, TypeScript, Tailwind CSS) |
| **Database** | PostgreSQL 16 |
| **Auth** | JWT (HS256) with Role-Based Access Control |
| **Real-time** | WebSocket Hub with event-based broadcasting |
| **Charts** | Chart.js via react-chartjs-2 |
| **Deployment** | Docker + Docker Compose |

---

## Features

- **Multi-Role RBAC**: USER (file complaints), STAFF (update status/remarks), ADMIN (full control)
- **Auto Ticket IDs**: Format `CMP-YYYY-XXXX` generated automatically
- **SLA Monitoring**: Background goroutine auto-escalates tickets after SLA breach
- **Real-time WebSockets**: Live toast notifications, status updates
- **File Attachments**: Drag-and-drop upload with mime-type and size validation
- **Complaint Timeline**: Vertical activity log per ticket
- **Analytics Dashboard**: Chart.js charts for status, priority, department, and monthly trends
- **Dark Glassmorphism UI**: Stunning dark-mode design system

---

## Quick Start (Docker)

```bash
# 1. Clone and setup
cp .env.example .env
# Edit .env with your preferred passwords/secrets

# 2. Build and run the full stack
docker compose up --build

# 3. Access the application
# Frontend → http://localhost:3000
# Backend API → http://localhost:8080
```

### Seeded Demo Accounts

| Role | Email | Password |
|---|---|---|
| Admin | admin@platform.com | Admin@123 |
| Staff | staff@platform.com | Staff@123 |
| User | user@platform.com | User@1234 |

These accounts are automatically created when the backend starts for the first time.

---

## Local Development (Without Docker)

### Prerequisites
- Go 1.22+
- Node.js 20+
- PostgreSQL 16+

### Backend

```bash
cd backend

# Copy environment config
cp .env.example .env  # (or use the backend/.env file)

# Run the backend
go run main.go
```

The backend starts on **http://localhost:8080**.

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

The frontend starts on **http://localhost:3000**.

---

## Project Structure

```
c-project/
├── backend/
│   ├── config/          # Config loader (env vars)
│   ├── database/        # GORM connection + auto-migrations + seeding
│   ├── handlers/        # Gin route handlers (auth, complaints, analytics, upload, notifications)
│   ├── middleware/       # JWT auth + CORS + role-based guards
│   ├── models/          # GORM schema definitions
│   ├── routes/          # Router setup
│   ├── utils/           # SLA checker, ticket ID generator
│   ├── websocket/       # WebSocket Hub + client management
│   ├── authutils/       # JWT generation + validation
│   ├── uploads/         # Uploaded files (gitignored in prod)
│   ├── main.go
│   ├── Dockerfile
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── app/         # Next.js App Router pages
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   └── dashboard/
│   │   │       ├── complaints/
│   │   │       ├── analytics/
│   │   │       ├── notifications/
│   │   │       └── admin/
│   │   ├── context/     # AuthContext (global session)
│   │   ├── hooks/       # useWebSocket hook
│   │   ├── services/    # API client (Axios) + service functions
│   │   └── types/       # TypeScript type definitions
│   ├── Dockerfile
│   └── next.config.mjs
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## API Endpoints

### Auth
- `POST /api/auth/register` — Register a new USER
- `POST /api/auth/login` — Login → returns JWT
- `GET /api/auth/me` — Get current user profile

### Complaints
- `GET /api/complaints` — List complaints (with filter/search/pagination)
- `GET /api/complaints/:id` — Get complaint details with logs and attachments
- `POST /api/complaints` — Create complaint (USER+)
- `PUT /api/complaints/:id/status` — Update status (STAFF+)
- `PUT /api/complaints/:id/assign` — Assign staff (ADMIN)
- `PUT /api/complaints/:id/priority` — Change priority (ADMIN)
- `PUT /api/complaints/:id/close` — Close ticket (ADMIN)
- `POST /api/complaints/:id/remarks` — Add remark (STAFF+)

### Analytics
- `GET /api/analytics` — Dashboard analytics (STAFF+)

### Notifications
- `GET /api/notifications` — User notifications
- `PUT /api/notifications/:id/read` — Mark single as read
- `PUT /api/notifications/read-all` — Mark all as read

### WebSocket
- `GET /ws?token=<JWT>` — Connect to real-time WebSocket hub

---

## SLA Configuration

In development, SLA checks run every **30 seconds**:
- **Warning**: Tickets older than 1 minute → SLA_WARNING broadcast
- **Escalation**: Tickets older than 2 minutes → auto-set to `ESCALATED` + notification

Edit `backend/utils/sla.go` to adjust these intervals.
