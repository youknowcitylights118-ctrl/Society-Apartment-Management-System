# SocietyHub

A residential society management platform built from the PRD — digitizing maintenance payments, complaints, visitor management, notices, polls, and amenity booking.

## Tech Stack

- **Backend:** Node.js, Express, SQLite (default) / PostgreSQL, Prisma, JWT, Socket.io
- **Frontend:** React, Vite, Tailwind CSS
- **Payments:** Mock mode by default (works without Razorpay). Add keys to enable real payments.

## Quick Start

### 1. Backend (uses SQLite by default — no Docker needed)

```bash
cd backend
npm install
npm run db:setup
npm run dev
```

API runs at **http://localhost:5000**

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at **http://localhost:5173**

## Demo Accounts

Password for all: `password123`

| Role     | Email                    |
|----------|--------------------------|
| Admin    | admin@societyhub.com     |
| Resident | resident@societyhub.com  |
| Security | security@societyhub.com  |
| Vendor   | vendor@societyhub.com    |

## Features (MVP)

- JWT auth with role-based access (Resident, Admin, Security, Vendor)
- Dashboard widgets per role
- Maintenance invoices & mock online payments + PDF receipts
- Complaint raise, assign, track (real-time via Socket.io)
- Visitor registration, resident approval, QR pass code
- Community notices (pin, categories)
- Polls with voting & results
- Amenity slot booking with conflict prevention
- Admin: resident approval, invoice generation

## Payments (UPI QR)

Maintenance payments use the society UPI QR code (`frontend/public/payment-qr.png`):

1. Go to **Payments** and click **Pay Now** on an invoice
2. Scan the QR with any UPI app and pay the shown amount
3. Click **I've Paid** to record the payment and download a PDF receipt

Optional: add Razorpay keys to `backend/.env` for gateway integration later.

## Project Structure

```
├── backend/          # Express API + Prisma
├── frontend/         # React SPA
├── docker-compose.yml  # Optional PostgreSQL
└── prd.md
```

### Optional: PostgreSQL with Docker

Change `backend/prisma/schema.prisma` provider to `postgresql`, update `DATABASE_URL`, then run `docker compose up -d`.
