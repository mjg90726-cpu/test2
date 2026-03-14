# Lakshya QR Scanner

> Ticket verification terminal for Lakshya Tech Fest coordinators.  
> Built with React + Vite + TailwindCSS + html5-qrcode.

---

## What This Is

A standalone web app that lets **event coordinators** scan participant QR codes at event entry points. It authenticates via JWT, calls your backend to verify the ticket, and marks it as used upon confirmed entry.

This module is **one part** of the Lakshya management system. It plugs into the same backend API used by the Admin and Coordinator portals.

---

## Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Framework   | React 18 + Vite                     |
| Styling     | TailwindCSS 3                       |
| QR Scanning | html5-qrcode (Browser Camera API)   |
| QR Testing  | qrcode (generates test QR images)   |
| Routing     | React Router v6                     |
| HTTP Client | Axios                               |
| Auth        | JWT (stored in localStorage)        |
| Deployment  | Vercel (frontend)                   |

---

## Project Structure

```
lakshya-qr-scanner/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── Header.jsx              # Top nav with user info + logout
│   │   ├── QRScanner.jsx           # Camera QR reader (html5-qrcode)
│   │   ├── VerificationResult.jsx  # Displays scan result (valid/used/invalid/wrong)
│   │   ├── TestTicketGenerator.jsx # DEV ONLY: generates QR codes to test scanner
│   │   └── ProtectedRoute.jsx      # Auth guard for scanner route
│   ├── context/
│   │   └── AuthContext.jsx         # JWT auth state management
│   ├── pages/
│   │   ├── Login.jsx               # Coordinator login page
│   │   └── ScannerPage.jsx         # Main scanner UI + session stats
│   ├── services/
│   │   └── api.js                  # All backend API calls (single source of truth)
│   ├── App.jsx                     # Router setup
│   ├── main.jsx                    # Entry point
│   └── index.css                   # Tailwind + global styles
├── .env.example                    # Copy to .env and fill in values
├── vercel.json                     # Vercel deployment config
├── vite.config.js
├── tailwind.config.js
└── package.json
```

---

## Quick Start (Local Development)

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd lakshya-qr-scanner
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

Point this at wherever your backend is running.

### 3. Run

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Testing Without a Backend

When running in **development mode** (`npm run dev`), a **"Test"** button appears in the scanner panel.

Click it to open the **Test QR Generator**:

1. Pick a preset ticket ID (Valid / Already Used / Invalid / Wrong Event) or type any custom ID.
2. A QR code is generated on-screen.
3. Click **Start** on the scanner, then point the camera at the QR code on your screen.
4. The scanner will send that ticket ID to your backend and show the real response.

> **Note:** The "Valid / Invalid" labels on presets are *suggested* — what actually shows depends on what your backend returns for that ticket ID. To get true mock results without a backend, see the backend team integration section below.

You can also download the QR as a PNG to print physical test tickets.

---

## Backend Integration Guide

> **For the backend team** — here is exactly what this frontend expects.

### Authentication

```
POST /api/auth/login
Body:    { "email": "...", "password": "..." }
Returns: { "token": "<jwt>", "user": { "_id", "name", "email", "role", "assignedEvents" } }

GET /api/auth/me
Header:  Authorization: Bearer <token>
Returns: { "_id", "name", "email", "role", "assignedEvents" }
```

- `role` must be `"coordinator"` or `"admin"` — other roles are blocked at the frontend.

---

### Ticket Verification (CORE ENDPOINT)

```
GET /api/tickets/verify/:ticket_id
Header: Authorization: Bearer <token>
```

**Expected response shape:**

```json
{
  "status": "valid",
  "ticket": {
    "ticketId": "TKT-2025-001",
    "status": "active",
    "userId": "...",
    "eventId": "..."
  },
  "participant": {
    "name": "Rahul Mehta",
    "email": "rahul@college.edu",
    "college": "NIT Surat",
    "phone": "9876543210"
  },
  "event": {
    "title": "HackStorm 2025",
    "eventType": "team"
  },
  "team": {
    "teamName": "ByteBusters",
    "members": [
      { "name": "Rahul Mehta", "email": "rahul@college.edu" },
      { "name": "Priya Shah",  "email": "priya@college.edu" }
    ]
  }
}
```

**Possible `status` values:**

| Status         | Meaning                                         |
|----------------|-------------------------------------------------|
| `valid`        | Ticket exists, belongs to this event, not used  |
| `already_used` | Ticket was already scanned and marked           |
| `invalid`      | Ticket ID does not exist                        |
| `wrong_event`  | Ticket exists but belongs to a different event  |

- For `invalid` tickets, the `participant`, `event`, and `team` fields can be `null`.
- `team` field is only needed for `eventType: "team"` events.

---

### Mark Entry (AFTER COORDINATOR CONFIRMS)

```
PATCH /api/tickets/:ticket_id/mark-entry
Header: Authorization: Bearer <token>
```

**Response:**

```json
{ "success": true, "message": "Entry marked successfully." }
```

This sets the ticket's `status` field to `"used"` in the database.

---

### Assigned Events (for Event Selector)

```
GET /api/events/assigned
Header: Authorization: Bearer <token>
```

**Response:**

```json
[
  {
    "_id": "...",
    "title": "HackStorm 2025",
    "slug": "hackstorm-2025",
    "eventType": "team",
    "capacity": 200
  }
]
```

If this endpoint doesn't exist yet, the scanner still works — it just won't show the event dropdown.

---

## Deployment (Vercel)

### 1. Push to GitHub

```bash
git add .
git commit -m "feat: Lakshya QR Scanner"
git push origin main
```

### 2. Import to Vercel

- Go to [vercel.com](https://vercel.com) → **New Project** → Import your repo.
- Framework: **Vite** (auto-detected).
- Add environment variable:
  - `VITE_API_BASE_URL` = `https://your-backend.onrender.com/api`
- Click **Deploy**.

> The `vercel.json` already handles SPA routing (`/*` → `/index.html`).

---

## Security Notes

- JWT is stored in `localStorage`. On `401` responses, the token is cleared and the user is redirected to `/login`.
- The **Test QR Generator** is only rendered when `import.meta.env.DEV === true`. It will **not** appear in production builds.
- Coordinators can only access the scanner — no admin settings are exposed here.
- All admin-action logging is handled server-side per the `AuditLog` spec.

---

## Browser & Device Compatibility

| Feature          | Requirements                              |
|------------------|-------------------------------------------|
| QR Camera Scan   | HTTPS required (or localhost for dev)     |
| Camera API       | Modern browser: Chrome, Safari, Firefox   |
| Mobile           | Works on Android + iOS (use rear camera)  |
| Manual Entry     | Works everywhere as fallback              |

> ⚠️ Camera access requires **HTTPS** in production. Vercel provides HTTPS automatically.

---

## License

Internal use only — Lakshya Tech Fest Team.
