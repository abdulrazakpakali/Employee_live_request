# ApexWorkforce — Employee Leave & Workforce Availability Platform

A full-stack **Enterprise Leave Management & Workforce Availability Planning Platform** built with **HTML5, CSS3, Vanilla JavaScript**, and a **Node.js + Express.js** REST API backend featuring Role-Based Access Control (RBAC), atomic balance updates, approval workflows, and audit logging.

---

## Live Demo & Repository

- **GitHub Repository:** https://github.com/abdulrazakpakali/Employee_live_request
- **GitHub Pages Static Demo:** https://abdulrazakpakali.github.io/Employee_live_request/  
  *(Runs in browser `localStorage` demo mode when hosted statically; run locally with `npm start` for the full Express.js backend and persistent datastore.)*

---

## Key Features

### Role-Based Access Control (3 Separate Portals)

1. **Employee Portal** (`employee-dashboard.html`)
   - Personal leave KPIs and per-category leave balance cards (`CL`, `SL`, `EL`, `PL`, `LWP`, `ML`, `PTL`)
   - Apply for leave with automatic weekend & company holiday exclusion, half-day support, and supporting document upload
   - Track pending, approved, rejected, and cancelled requests; cancel pending requests
   - View manager approval comments, rejection justifications, and full approval audit trail
   - View personal work schedule, leave calendar, and approved team leaves on the team calendar

2. **Manager Portal** (`manager-dashboard.html`)
   - View assigned team members, daily team availability, and team leave balances
   - Approve (with optional comment + live department staffing shortage check) or reject (with mandatory reason) leave requests **only for assigned direct reports**
   - Cannot self-approve own leave requests (Manager requests route automatically to an Admin)
   - Manage team work schedules and monitor department availability

3. **Admin Portal** (`admin-dashboard.html`)
   - Organization-wide KPIs (employees, managers, departments, staffing health, charts)
   - Create, edit, and activate/deactivate employee and manager accounts
   - Assign employees to departments and managers (`PATCH /api/employees/:id/assign-manager`)
   - Manage leave types (add, edit, activate/deactivate) and company holidays
   - Configure leave policies (weekend/holiday exclusion, half-day rules, sick leave document threshold, max consecutive days, carry-forward, annual allowances)
   - Monthly and yearly reports with Chart.js visualizations and CSV exports
   - System-wide audit logs (`GET /api/audit-logs`)

---

## Demo Accounts

Default password for all demo accounts: `password` (or use the 1-click role cards on `index.html` / `login.html`):

| Role | Name | Email | Employee ID |
| --- | --- | --- | --- |
| **Employee** | Sarah Jenkins | `sarah.jenkins@company.com` | `EMP001` |
| **Manager** | Michael Chen | `michael.chen@company.com` | `EMP002` |
| **Admin** | David Miller | `david.miller@company.com` | `EMP003` |

---

## Project Structure

```text
emp_p/
├── .github/workflows/
│   └── deploy-pages.yml           # GitHub Pages deployment for public/
├── .gitignore
├── .nojekyll
├── index.html                     # Root redirect to public/index.html
├── package.json
├── package-lock.json
├── public/                        # Frontend assets served by Express
│   ├── css/                       # Design tokens, layouts, tables, forms, responsive styles
│   ├── js/                        # API-backed storage, auth, RBAC navigation, leave & charts
│   └── *.html                     # Role dashboards, forms, calendars, policies, audit logs
└── server/                        # Node.js + Express.js backend
    ├── index.js                   # HTTP server entry point (PORT || 3000)
    ├── app.js                     # Express app factory (createApp)
    ├── db.js                      # Persistent JSON datastore with transactions & audit logs
    ├── data/
    │   └── seed.js                # Initial organizational dataset
    ├── middleware/
    │   └── auth.js                # Session authentication & RBAC guards
    ├── routes/
    │   ├── authRoutes.js          # Login, role switch, logout, profile, preferences
    │   ├── employeeRoutes.js      # Role-scoped employee & manager management
    │   ├── leaveRoutes.js         # Leave calculation, requests, approvals, balances
    │   └── orgRoutes.js           # Departments, leave types, holidays, policies, reports, audit
    ├── services/
    │   ├── availabilityService.js # Workforce availability & staffing shortage calculator
    │   └── leaveService.js        # Leave validation, balance transactions & notifications
    └── tests/
        └── api.test.js            # Node test runner integration & RBAC test suite
```

---

## Getting Started Locally

### Prerequisites
- **Node.js** v18+ (tested on v24.7.0)
- **npm**

### Installation & Run
```powershell
npm install
npm start
```
Open `http://localhost:3000` in your browser.

### Development & Testing
```powershell
# Run with file watcher
npm run dev

# Run full RBAC & API integration test suite
npm test
```

---

## Main REST API Endpoints

| Group | Endpoints | Access |
| --- | --- | --- |
| **Auth & Session** | `POST /api/auth/login`, `POST /api/auth/switch-role`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile` | Public / Authenticated |
| **Bootstrap & Health** | `GET /api/health`, `GET /api/bootstrap`, `POST /api/reset` | Public / Session-scoped |
| **Employees & Managers** | `GET /api/employees`, `GET /api/employees/:id`, `POST/PUT/DELETE /api/employees`, `PATCH /api/employees/:id/status`, `PATCH /api/employees/:id/assign-manager` | Admin (Manager sees assigned team only) |
| **Leave Workflow** | `GET/POST /api/leave-requests`, `POST /api/leave-requests/calculate`, `GET /api/leave-requests/balances/:employeeId`, `POST /api/leave-requests/:id/{approve,reject,cancel}` | Role & team-ownership enforced |
| **Administration** | `/api/departments`, `/api/leave-types`, `/api/holidays`, `/api/policies`, `/api/settings`, `/api/reports/summary`, `/api/audit-logs` | Admin (read endpoints for authenticated roles where permitted) |
| **Workforce & Alerts** | `/api/availability`, `/api/schedules`, `/api/notifications` | Manager / Admin (user-scoped notifications) |
