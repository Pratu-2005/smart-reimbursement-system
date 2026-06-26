# Smart Reimbursement Management System

**Reimbursements that move as fast as your team — automated workflows, intelligent rules, and a dashboard your finance team will actually love.**

---

## Overview

Manual reimbursement processes are slow, error-prone, and opaque. Employees chase receipts across email threads; managers lose context; finance lacks a single source of truth. Policy exceptions are either ignored or applied inconsistently.

**Smart Reimbursement Management System** solves this by combining a **modern React dashboard**, a **secure Express + MongoDB API**, and a **database-driven approval engine**. Companies define who approves what, under which conditions — without shipping new code. OCR-assisted receipt capture and live currency conversion reduce data entry and standardize amounts in your org’s default currency.

Built for **hackathons, pilots, and production-minded demos**, the stack mirrors how real SaaS products ship: JWT auth, role-based access, REST APIs, and optional **mock mode** so judges can explore the UI even when the API is offline.

---

## Features

### Core features

- **Role-based access** — Admin, Manager, and Employee experiences with tailored navigation and data scopes
- **Expense submission** — Amount, category, description, date, and **receipt upload** (Multer on the server)
- **JWT authentication** — Sign up (company + admin), login, protected routes, and automatic token attachment on API calls
- **Expense history** — Filter by status; responsive cards with amounts, dates, and status badges
- **Multi-level approvals** — Dynamic steps resolved from **company workflow configuration** (not hardcoded chains)

### Advanced features

- **OCR pipeline** — [Tesseract.js](https://tesseract.projectnaptha.com/) on the backend with graceful fallback when extraction is uncertain
- **Currency conversion** — Live rates via [ExchangeRate-API](https://www.exchangerate-api.com/) (`/v4/latest/{base}`); stores original + converted amounts
- **Conditional rule engine** — Percentage thresholds, designated approver shortcuts, and hybrid rules — evaluated in `services/ruleEngine.js`
- **Approval timeline UI** — Visual progress for each claim (submitted → approvers → outcome)
- **Demo / mock mode** — Frontend can run against in-memory mock data or fall back automatically if the API is unreachable

### Hackathon highlights

- **End-to-end demo script** — Employee submits → Manager approves at the right step → Admin sees final state
- **Polished SaaS UI** — Tailwind, sidebar layout, toasts, loading states
- **One-command seed** — Populates MongoDB with realistic users and sample expenses
- **Deployment-ready** — Clear env vars for Vercel + Render/Railway + MongoDB Atlas

---

## Key innovation

### Dynamic approval engine

Approval steps are generated when an expense is created, using each company’s **`workflowSteps`** (e.g. manager → admin → finance). Approvers are **resolved to real users** at runtime — change the org chart or workflow in the database, and behavior updates without redeploying business logic in code.

### Conditional rule system

Rules live in MongoDB (`Rule` model): **percentage** (quorum-style approval when parallel review is enabled), **specific approver** (e.g. CFO shortcut), and **hybrid** (combine conditions). The **`evaluateApproval(expenseId)`** service re-evaluates state after every approve/reject so expense status stays consistent with policy.

### Why it beats “static” systems

Traditional tools often hardcode “manager then finance.” Here, **workflow + rules are data**, so the same codebase supports startups with flat approval and enterprises with layered governance — ideal for demos that need to show **flexibility without custom code per customer**.

---

## Tech stack

### Frontend

| Technology | Purpose |
|------------|---------|
| **React 19** | UI |
| **Vite** | Build tool & dev server |
| **Tailwind CSS** | Styling |
| **React Router** | SPA routing |
| **Axios** | HTTP client |
| **Context API** | Auth & toast state |
| **Lucide React** | Icons |

### Backend

| Technology | Purpose |
|------------|---------|
| **Node.js** | Runtime |
| **Express** | HTTP API |
| **Mongoose** | MongoDB ODM |
| **bcryptjs** | Password hashing |
| **jsonwebtoken** | JWT issuance & verification |
| **Multer** | Receipt uploads |
| **Tesseract.js** | OCR |
| **dotenv** | Configuration |

### Database

- **MongoDB** — Users, companies, expenses, approvals, rules

### APIs & tools

- **ExchangeRate-API** — FX conversion
- **REST** — JSON APIs under `/api`

---

## Project structure

```
smart-reimbursement-system-1/
├── README.md
├── frontend/
│   ├── env.sample
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── public/
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── assets/
│       ├── components/          # Navbar, Sidebar, ExpenseCard, StatusBadge, ApprovalTimeline
│       ├── context/             # AuthContext, ToastContext
│       ├── pages/               # Login, Signup, Dashboard, SubmitExpense, ExpenseHistory, Approvals
│       ├── services/            # api.js, mockStore.js
│       └── utils/               # currency helpers
│
└── backend/
    ├── env.sample
    ├── package.json
    ├── server.js
    ├── config/
    │   └── db.js
    ├── controllers/             # auth, user, expense, approval, rule
    ├── middleware/              # auth, upload, asyncHandler
    ├── models/                  # User, Company, Expense, Approval, Rule
    ├── routes/
    ├── services/                # currencyService, ocrService, workflowService, ruleEngine
    ├── utils/
    ├── scripts/
    │   └── seed.js
    └── uploads/                 # receipt storage (gitignored contents)
```

---

## Installation & setup

### Prerequisites

- **Node.js** 18+ recommended  
- **MongoDB** running locally, or a **MongoDB Atlas** connection string  

### 1. Clone the repository

```bash
git clone https://github.com/<your-org>/smart-reimbursement-system-1.git
cd smart-reimbursement-system-1
```

### 2. Backend

```bash
cd backend
npm install
cp env.sample .env
# Edit .env — set MONGODB_URI and JWT_SECRET (see below)
npm run seed
npm run dev
```

API defaults to **http://localhost:4000** (see `PORT` in `.env`).

### 3. Frontend

```bash
cd ../frontend
npm install
cp env.sample .env
# Set VITE_API_URL to match your API, e.g. http://localhost:4000/api
npm run dev
```

Open the printed local URL (typically **http://localhost:5173**).

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `MONGODB_URI` | MongoDB connection string (local or Atlas) |
| `JWT_SECRET` | Secret for signing JWTs — use a long random string in production |
| `PORT` | Server port (optional, default `4000`) |
| `CORS_ORIGIN` | Allowed frontend origin (optional; `*` works for dev) |

See `backend/env.sample` for a template.

### Frontend (`frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Base URL for API calls, e.g. `http://localhost:4000/api` |
| `VITE_USE_MOCK` | `true` = mock data only; `false` = live API (with optional runtime fallback) |

See `frontend/env.sample` for a template.

---

## Demo credentials

After **`npm run seed`** in `backend/` (password for all: **`password`**):

| Role | Email |
|------|--------|
| **Admin** | `admin@demo.com` |
| **Manager** | `manager1@demo.com`, `manager2@demo.com` |
| **Employee** | `emp1@demo.com`, `emp2@demo.com`, `emp3@demo.com` |

You can also **register a new company** via the frontend **Sign up** page when the backend is running (`POST /api/auth/signup`).

---

## API endpoints (summary)

Base path: **`/api`** (e.g. `https://your-api.onrender.com/api`).

### Auth

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/auth/signup` | Create company + admin user |
| `POST` | `/auth/login` | Login; returns JWT |

### Users

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/users` | Create user (admin) |
| `GET` | `/users` | List users (scoped by role) |

### Expenses

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/expenses` | Create expense (multipart; optional `receipt` file) |
| `GET` | `/expenses` | List expenses (admin / manager team / own) |
| `GET` | `/expenses/:id` | Expense detail |

### Approvals

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/approvals/:expenseId` | Body: `{ "action": "approve" \| "reject", "comments": "..." }` |

### Rules

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/rules` | List rules for company |
| `POST` | `/rules` | Create/update rule (admin) |

### Health

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Liveness check |

---

## Screenshots

> Add your own captures under `docs/screenshots/` or inline in the repo.

| Placeholder | Description |
|-------------|-------------|
| ![Dashboard](docs/screenshots/dashboard.png) | *Admin / manager / employee dashboard — replace with your image* |
| ![Submit expense](docs/screenshots/submit.png) | *Expense form + receipt upload* |
| ![Approval flow](docs/screenshots/timeline.png) | *Timeline + status on expense cards* |

---

## Demo flow (judge script)

1. **Start** MongoDB, **seed** the backend, run **API** and **frontend**.
2. **Login as Employee** (`emp1@demo.com` / `password`).
3. **Submit an expense** with a receipt image; confirm success toast and updated **Dashboard**.
4. **Logout** → **Login as Manager** (`manager1@demo.com`) when that employee’s claim is at their step.
5. Open **Approvals**, **approve** (or reject with a comment).
6. **Logout** → **Login as Admin** (`admin@demo.com`).
7. Open **Expense history** / **Dashboard** and confirm **final status** (pending → approved/rejected along the chain).

---

## Deployment

| Layer | Suggested platform | Notes |
|-------|-------------------|--------|
| **Frontend** | [Vercel](https://vercel.com) | Set `VITE_API_URL` to your deployed API base URL |
| **Backend** | [Render](https://render.com) or [Railway](https://railway.app) | Set `MONGODB_URI`, `JWT_SECRET`, `PORT`, `CORS_ORIGIN` |
| **Database** | [MongoDB Atlas](https://www.mongodb.com/atlas) | Whitelist Render/Railway egress IPs if required |

Ensure the frontend **`VITE_API_URL`** points to `https://<your-api-host>/api` with **HTTPS** in production.

---

## Security features

- **JWT authentication** — Stateless sessions; tokens sent as `Authorization: Bearer <token>`
- **Password hashing** — bcrypt before storage
- **Role-based authorization** — Middleware restricts user creation, rules, and approval actions
- **Scoped data access** — Employees see own expenses; managers see team + self; admins see company-wide lists (within API design)
- **Input validation** — Server-side checks on amounts, dates, and actions; Multer limits upload size/type

---

## Future improvements

- **Real-time notifications** — WebSockets or push when an approver’s turn arrives or status changes
- **AI-assisted fraud & anomaly detection** — Pattern detection on merchants, amounts, and velocity
- **Native mobile app** — Capture receipts on the go with the same API
- **Audit log** — Immutable history of who changed what and when
- **Export** — CSV/PDF for accounting closes

---

## Team

| Name | Role | GitHub |
|------|------|--------|
| *Your Name* | *Role* | [@handle](https://github.com/) |
| *Teammate* | *Role* | [@handle](https://github.com/) |

*Replace this table with your hackathon team.*

---

## License

This project is licensed under the **MIT License** — see [LICENSE](LICENSE).

---

<p align="center">
  Built with focus for demos that need to <strong>look real</strong> and <strong>be real</strong>.
</p>
