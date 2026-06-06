# Vizion CRM

Full-stack client management system for a solo software development agency.

## Stack

| Layer | Tech |
|---|---|
| Frontend | React + Vite |
| Mobile | React Native (Android/iOS) |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Auth | JWT + bcrypt (refresh tokens) |
| Files | Cloudinary |
| Hosting | Railway (backend) + Vercel (frontend) |

---

## Quick Start

### 1. Prerequisites

- Node.js 20+
- PostgreSQL 15+ running locally (or use Railway)
- Cloudinary account (free tier works)
- npm 9+

### 2. Clone & Install

```bash
git clone <your-repo>
cd vizion-crm
npm install
cd backend && npm install
cd ../frontend && npm install
cd ../shared && npm install
```

### 3. Backend Setup

```bash
cd backend
cp .env.example .env
```

Edit `.env` and fill in:
- `DATABASE_URL` — your PostgreSQL connection string
- `JWT_SECRET` and `JWT_REFRESH_SECRET` — any random strings (32+ chars)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

**Run database migrations:**
```bash
npm run migrate
```

**Start backend dev server:**
```bash
npm run dev
# Runs on http://localhost:5000
```

### 4. Frontend Setup

```bash
cd frontend
npm run dev
# Runs on http://localhost:5173
```

Open http://localhost:5173 and register your account.

### 5. Mobile Setup

```bash
cd mobile
npm install

# Android (requires Android Studio + emulator)
npx react-native run-android

# iOS (macOS only, requires Xcode)
npx react-native run-ios
```

Edit `mobile/src/api/client.js` and update `BASE_URL` to your backend URL.

---

## Deployment

### Backend → Railway

1. Create a new Railway project
2. Add a PostgreSQL service
3. Set the environment variables (copy from `.env.example`)
4. Deploy the `backend/` folder
5. Run migrations via Railway CLI: `railway run npm run migrate`

### Frontend → Vercel

1. Push to GitHub
2. Import the repo in Vercel, set **Root Directory** to `frontend`
3. Set `VITE_API_URL` environment variable to your Railway backend URL
4. Update `vite.config.js` proxy target to your Railway URL for production builds

---

## Reference Number System

| Entity | Format | Example |
|---|---|---|
| Client | `CLT-001` | `CLT-007` |
| Lead | `LEAD-YYYY-NNN` | `LEAD-2026-014` |
| Project | `PRJ-YYYY-NNN` | `PRJ-2026-003` |
| Invoice | `INV-YYYY-NNN` | `INV-2026-011` |
| Payment Milestone | `PAY-NNN` (per invoice) | `PAY-003` |

- Numbers auto-increment and never repeat
- Year resets the counter annually
- Reference numbers are read-only — never editable
- Searchable across all modules

---

## Module Overview

| Module | Status |
|---|---|
| Authentication (JWT + refresh tokens) | ✅ |
| Client Profiles (CRUD + documents) | ✅ |
| Leads Kanban (drag & drop, Won→Project auto-create) | ✅ |
| Projects + Phases + Progress bar | ✅ |
| Invoices + Line Items + PDF Export | ✅ |
| Payment Milestones (PAY refs, mark paid) | ✅ |
| Dashboard (stats, charts, activity feed) | ✅ |
| Notifications (overdue, stale leads, deadlines) | ✅ |
| Scheduled jobs (daily at 08:00) | ✅ |
| Cloudinary file uploads | ✅ |
| React Native mobile (Dashboard, Leads, Projects, Invoices) | ✅ |

---

## Project Structure

```
vizion-crm/
├── backend/
│   ├── src/
│   │   ├── config/          cloudinary.js
│   │   ├── controllers/     auth, client, lead, project, invoice, dashboard, notification
│   │   ├── db/              pool.js, migrate.js, migrations/
│   │   ├── jobs/            scheduler.js (cron)
│   │   ├── middleware/      auth.js, errorHandler.js
│   │   ├── routes/          all route files
│   │   ├── utils/           refNumber.js, activity.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/             axios.js (with token refresh)
│   │   ├── components/      Button, Card, Modal, Badge, FormField, Layout, NotificationBell
│   │   ├── context/         AuthContext.jsx
│   │   ├── pages/           Dashboard, Clients, Leads, Projects, Invoices, Notifications, Auth
│   │   ├── styles/          global.css
│   │   ├── utils/           exportPdf.js
│   │   └── App.jsx
│   └── package.json
│
├── mobile/
│   ├── src/
│   │   ├── api/             client.js
│   │   ├── context/         AuthContext.js
│   │   ├── navigation/      AppNavigator.js
│   │   ├── screens/         Dashboard, Leads, Projects, Invoices, Auth
│   │   └── theme.js
│   └── package.json
│
└── shared/
    └── src/
        └── constants.js     LEAD_STAGES, PROJECT_STATUS, INVOICE_STATUS, etc.
```

---

## API Endpoints

### Auth
| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Refresh token |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Current user |

### Clients
| Method | Path |
|---|---|
| GET | `/api/clients` |
| POST | `/api/clients` |
| GET | `/api/clients/:id` |
| PUT | `/api/clients/:id` |
| DELETE | `/api/clients/:id` |
| POST | `/api/clients/:id/documents` |
| DELETE | `/api/clients/:id/documents/:docId` |

### Leads
| Method | Path |
|---|---|
| GET | `/api/leads` |
| POST | `/api/leads` |
| PATCH | `/api/leads/:id/stage` |
| PUT | `/api/leads/:id` |
| DELETE | `/api/leads/:id` |

### Projects
| Method | Path |
|---|---|
| GET | `/api/projects` |
| POST | `/api/projects` |
| GET | `/api/projects/:id` |
| PUT | `/api/projects/:id` |
| POST | `/api/projects/:id/phases` |
| PUT | `/api/projects/:id/phases/:phaseId` |
| DELETE | `/api/projects/:id/phases/:phaseId` |

### Invoices
| Method | Path |
|---|---|
| GET | `/api/invoices` |
| POST | `/api/invoices` |
| GET | `/api/invoices/:id` |
| PUT | `/api/invoices/:id` |
| POST | `/api/invoices/:id/milestones` |
| PUT | `/api/invoices/:id/milestones/:msId` |

### Dashboard & Notifications
| Method | Path |
|---|---|
| GET | `/api/dashboard` |
| GET | `/api/notifications` |
| PATCH | `/api/notifications/:id/read` |
| PATCH | `/api/notifications/read-all` |
