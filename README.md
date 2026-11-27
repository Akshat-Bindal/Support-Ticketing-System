# 🎫 Helpdesk – Support Ticket Management System

A full-stack helpdesk where users raise support tickets and administrators manage and resolve them. Built with **Node.js, Express, TypeScript and MongoDB** on the backend and **React (Vite) + TypeScript** on the frontend.

| | Link |
|---|---|
| **Live app** | `https://support-ticketing-system-yfgy.onrender.com` |
| **Live API** | `https://support-ticketing-system-tau.vercel.app` (health check: `/health`) |
| **Postman collection** | [`postman/Helpdesk-API.postman_collection.json`](postman/Helpdesk-API.postman_collection.json) |

**Demo accounts** (create the admin with the seed script, see below)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `Admin@12345` |
| User | register any account in the UI | – |

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Architecture](#architecture)
4. [Project structure](#project-structure)
5. [Getting started](#getting-started)
6. [Environment variables](#environment-variables)
7. [API documentation](#api-documentation)
8. [Database design](#database-design)
9. [Event-driven workflow](#event-driven-workflow)
10. [Security](#security)
11. [Design decisions and trade-offs](#design-decisions-and-trade-offs)
12. [Testing the API](#testing-the-api)
13. [Deployment](#deployment)
14. [Known limitations and future work](#known-limitations-and-future-work)

---

## Features

**Authentication and authorization**
- Register and log in with JWT. Passwords are hashed with bcrypt.
- Two roles, `user` and `admin`, enforced by middleware and re-checked in the service layer.

**Users can**
- Create tickets (title, description, category, priority).
- View only their own tickets, with search, filters and pagination.
- Edit and delete a ticket while it is still `open`.
- Track status and see an activity timeline.
- Comment on their own tickets.

**Admins can**
- View all tickets from all users and filter by status, priority and category.
- Change ticket status and priority.
- Reply on any ticket and delete any ticket.
- See a dashboard with ticket statistics.

**Event-driven actions**
- Every important action emits an event. Listeners write an **activity log** and create **in-app notifications** (an email hook is stubbed).

**Bonus features implemented:** search, pagination, sorting and filtering, admin dashboard, notifications, React frontend, Postman collection with automated test scripts.

---

## Tech stack

| Layer | Technology |
|---|---|
| Runtime / framework | Node.js, Express 5 |
| Language | TypeScript (strict mode) |
| Database | MongoDB with Mongoose |
| Validation | Zod |
| Auth | JSON Web Tokens (`jsonwebtoken`), `bcryptjs` |
| Security middleware | Helmet, CORS, `express-rate-limit` |
| Logging | Morgan |
| Events | Node.js built-in `EventEmitter` |
| Frontend | React 18, React Router 6, Vite, TypeScript, plain CSS |

---

## Architecture

The backend is layered so each part has one responsibility:

```
Request
  → routes         map URLs to handlers and attach middleware
  → middleware     authenticate (JWT) → authorize (role) → validate (Zod)
  → controllers    thin: read the request, call a service, send the response
  → services       business rules, ownership checks, DB access, event publishing
  → models         Mongoose schemas
  → events         the event bus and listeners (activity log, notifications)
  → errorHandler   one place that turns any error into a consistent JSON response
```

Services never touch `req` or `res`, and controllers contain no business logic. That makes the rules (who may edit what, when) testable and easy to find in one place: `src/services/ticket.service.ts`.

```
        ┌──────────────┐   REST + JWT   ┌───────────────────────────────┐
        │ React (Vite) │ ─────────────▶ │ Express API                   │
        └──────────────┘                │  middleware → controller      │
                                        │            → service ──┐      │
                                        └────────────────────────┼──────┘
                                                      writes     │ publishes event
                                                 ┌───────────────▼───┐   ┌───────────────┐
                                                 │ MongoDB           │◀──│ Event listeners│
                                                 │ users, tickets,   │   │ activity log + │
                                                 │ comments, logs,   │   │ notifications  │
                                                 │ notifications     │   └───────────────┘
                                                 └───────────────────┘
```

---

## Project structure

```
.
├── backend/
│   └── src/
│       ├── config/         env loading and DB connection
│       ├── models/         User, Ticket, Comment, ActivityLog, Notification
│       ├── routes/         auth, tickets (with comments/activity), admin, notifications
│       ├── controllers/    request/response handling only
│       ├── services/       business logic (auth, tickets, comments, stats)
│       ├── middleware/     auth + role check, Zod validation, error handler
│       ├── validators/     Zod schemas for every input
│       ├── events/         eventBus.ts and listeners.ts
│       ├── utils/          ApiError, asyncHandler, JWT helpers
│       ├── types/          Express request typing (req.user)
│       ├── app.ts          Express app setup
│       ├── server.ts       entry point (DB connect, register listeners, listen)
│       └── seed.ts         creates the admin account
├── frontend/
│   └── src/
│       ├── api.ts          fetch wrapper (adds token, normalizes errors)
│       ├── auth.tsx        auth context
│       ├── components/     Layout, Notifications, Badge
│       └── pages/          Login, Register, Tickets, NewTicket, TicketDetail, Dashboard
├── postman/
│   └── Helpdesk-API.postman_collection.json
└── README.md
```

---

## Getting started

### Prerequisites
- Node.js 18+
- A MongoDB instance (local, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # then edit MONGODB_URI and JWT_SECRET
npm run seed:admin          # creates the admin user (safe to run more than once)
npm run dev                 # http://localhost:5000
```

Production build: `npm run build && npm start`.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm run dev                 # http://localhost:5173
```

Set `CLIENT_URL=http://localhost:5173` in the backend `.env` so CORS allows the frontend.

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `MONGODB_URI` | yes | – | MongoDB connection string |
| `JWT_SECRET` | yes | – | Long random string used to sign tokens |
| `JWT_EXPIRES_IN` | no | `1d` | Token lifetime (e.g. `1h`, `7d`) |
| `PORT` | no | `5000` | Server port |
| `NODE_ENV` | no | `development` | Stack traces are only returned in development |
| `CLIENT_URL` | no | `*` | Allowed CORS origin. Set to the frontend URL in production |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | no | `Admin`, `admin@example.com`, `Admin@12345` | Used by `npm run seed:admin` |

### Frontend (`frontend/.env`)

| Variable | Description |
|---|---|
| `VITE_API_URL` | Base URL of the API, without `/api` (e.g. `http://localhost:5000`) |

---

## API documentation

Base URL: `http://localhost:5000`. All routes except register, login and `/health` require the header `Authorization: Bearer <token>`.

### Response format

```jsonc
// success
{ "success": true, "data": { ... } }

// paginated list
{ "success": true, "data": [ ... ], "pagination": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 } }

// error
{ "success": false, "message": "Validation failed", "errors": { "title": ["String must contain at least 3 character(s)"] } }
```

| Status | Meaning |
|---|---|
| 200 / 201 | Success / created |
| 400 | Validation error, invalid id, malformed JSON |
| 401 | Missing, invalid or expired token; wrong credentials |
| 403 | Authenticated but not allowed (wrong role) |
| 404 | Not found, **or** a ticket that belongs to someone else |
| 409 | Conflict (duplicate email, ticket not editable in its current state, no-op status change) |
| 500 | Unexpected server error (details are logged, not leaked) |

### Auth

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | public | Create a `user` account. Returns user and token |
| POST | `/api/auth/login` | public | Returns user and token |
| GET | `/api/auth/me` | any | Current user |

```json
POST /api/auth/register
{ "name": "Jane", "email": "jane@example.com", "password": "Password123" }
```
Password rules: 8 to 72 characters, at least one letter and one number.

### Tickets

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/tickets` | any | Create a ticket |
| GET | `/api/tickets` | any | List tickets. Users get their own, admins get all |
| GET | `/api/tickets/:id` | owner, admin | Ticket details |
| PUT | `/api/tickets/:id` | owner | Edit. Only while status is `open` |
| DELETE | `/api/tickets/:id` | owner (while `open`), admin | Delete ticket and its comments |
| PATCH | `/api/tickets/:id/status` | admin | `{ "status": "open \| in_progress \| resolved \| closed" }` |
| PATCH | `/api/tickets/:id/priority` | admin | `{ "priority": "low \| medium \| high \| urgent" }` |
| GET | `/api/tickets/:id/activity` | owner, admin | Activity log for the ticket |

**Create body**
```json
{ "title": "Cannot log in", "description": "Blank page after login.", "category": "bug", "priority": "high" }
```
`category`: `bug | billing | feature_request | account | other` (default `other`). `priority` defaults to `medium`.

**List query parameters**

| Param | Example | Notes |
|---|---|---|
| `status` | `open` | exact match |
| `priority` | `urgent` | exact match |
| `category` | `bug` | exact match |
| `search` | `login` | case-insensitive match on title and description |
| `page` | `1` | default 1 |
| `limit` | `10` | default 10, max 100 |
| `sortBy` | `createdAt` | `createdAt` or `updatedAt` |
| `order` | `desc` | `asc` or `desc` |

### Comments

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/tickets/:id/comments` | owner, admin | Comments, oldest first |
| POST | `/api/tickets/:id/comments` | owner, admin | `{ "message": "..." }` (1 to 2000 chars) |

### Admin and notifications

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/admin/stats` | admin | `{ total, byStatus, byPriority, byCategory }` |
| GET | `/api/notifications` | any | Latest 50 notifications for the current user, plus `unread` count |
| PATCH | `/api/notifications/:id/read` | owner of the notification | Mark as read |

A ready-to-run Postman collection is in [`postman/`](postman/).

---

## Database design

MongoDB with five collections. References are by ObjectId.

```
User 1 ──< Ticket 1 ──< Comment
  │           │
  │           └──< ActivityLog
  └──< Notification >── Ticket
```

### `users`
| Field | Type | Notes |
|---|---|---|
| `name` | String | required, max 80 |
| `email` | String | required, **unique**, lowercased |
| `passwordHash` | String | bcrypt hash, `select: false` so it is never returned by default |
| `role` | `'user' \| 'admin'` | default `user` |
| `createdAt`, `updatedAt` | Date | timestamps |

### `tickets`
| Field | Type | Notes |
|---|---|---|
| `title` | String | required, max 150 |
| `description` | String | required, max 5000 |
| `category` | enum | `bug, billing, feature_request, account, other` |
| `priority` | enum | `low, medium, high, urgent` |
| `status` | enum | `open, in_progress, resolved, closed` |
| `createdBy` | ObjectId → User | indexed |
| `resolvedAt` | Date | set when status becomes `resolved`, cleared otherwise |
| `createdAt`, `updatedAt` | Date | timestamps |

Indexes: `createdBy`, and a compound index `{ status, priority, createdAt: -1 }` for the admin filter queries.

### `comments`
| Field | Type | Notes |
|---|---|---|
| `ticket` | ObjectId → Ticket | indexed |
| `author` | ObjectId → User | |
| `authorRole` | `'user' \| 'admin'` | stored so the UI can label staff replies without a join |
| `message` | String | required, max 2000 |
| `createdAt`, `updatedAt` | Date | |

### `activitylogs`
| Field | Type | Notes |
|---|---|---|
| `ticket` | ObjectId → Ticket | indexed. **Not** deleted when the ticket is deleted (audit trail) |
| `actor` | ObjectId → User | who did it |
| `actorRole` | `'user' \| 'admin'` | |
| `action` | enum | `TICKET_CREATED, TICKET_UPDATED, STATUS_CHANGED, COMMENT_ADDED, TICKET_RESOLVED, TICKET_DELETED` |
| `meta` | Mixed | e.g. `{ from, to }` for status, `{ changes }` for edits |
| `createdAt` | Date | |

### `notifications`
| Field | Type | Notes |
|---|---|---|
| `user` | ObjectId → User | recipient, indexed |
| `ticket` | ObjectId → Ticket | |
| `type` | String | the action that caused it |
| `message` | String | human-readable text |
| `read` | Boolean | default `false` |
| `createdAt` | Date | |

### Why this shape
- **Comments are their own collection**, not embedded in the ticket. They grow without bound, are appended often, and embedding them would bloat every ticket read and list query.
- **Activity logs are separate from comments** because they answer a different question (an audit trail of everything that happened) and must survive ticket deletion.
- **Notifications are one row per recipient**, so read/unread state is per user and querying a user's inbox is a single indexed lookup.

---

## Event-driven workflow

Services do not write logs or notifications themselves. They publish an event on a shared bus (`src/events/eventBus.ts`), and listeners (`src/events/listeners.ts`) react to it. Adding a new reaction, such as sending an email, means adding a listener, not touching the ticket logic.

| Event | Triggered when | Activity log action | Notifications |
|---|---|---|---|
| `ticket.created` | a ticket is submitted | `TICKET_CREATED` | all admins |
| `ticket.updated` | owner edits a ticket, or admin changes priority | `TICKET_UPDATED` (with changed fields) | ticket owner, if an admin made the change |
| `ticket.statusChanged` | admin changes status | `STATUS_CHANGED` (`from`, `to`) | ticket owner |
| `comment.added` | anyone comments | `COMMENT_ADDED` | owner if an admin commented, otherwise all admins |
| `ticket.resolved` | status set to `resolved` | `TICKET_RESOLVED` | ticket owner |
| `ticket.deleted` | ticket removed | `TICKET_DELETED` | none |

Details worth knowing:
- The person who performed an action is never notified about their own action.
- Resolving a ticket publishes both `ticket.statusChanged` and `ticket.resolved`.
- Every listener is wrapped so a failure is logged and **never** breaks the HTTP request or crashes the process.
- Listeners run after the response logic, so the activity log can appear a moment after the request returns. The frontend refreshes it shortly after each action.
- Email: `notify()` in `listeners.ts` logs where an email would be sent. Plug in Nodemailer or SendGrid there.

---

## Security

- **Passwords:** bcrypt with 12 rounds. `passwordHash` is excluded from queries and from JSON output.
- **JWT:** signed with `JWT_SECRET`, expires (default 1 day). On every request the user is re-loaded from the database, so deleted users are rejected immediately.
- **No privilege escalation at signup:** `/register` always creates a `user`. Admins exist only via the seed script, and extra fields like `"role": "admin"` in the body are stripped by validation.
- **Authorization:** role checks in middleware (`authorize('admin')`) plus ownership checks in the service layer.
- **No ticket-ID probing:** requesting someone else's ticket returns `404`, the same as a ticket that doesn't exist.
- **Input validation:** every body, query string and `:id` is validated with Zod. Unknown fields are dropped (prevents mass assignment), strings are length-limited, and non-string values are rejected, which also blocks NoSQL operator injection such as `{"email": {"$gt": ""}}`.
- **Search safety:** the search term is regex-escaped before it reaches MongoDB.
- **Login errors:** the same message is returned for an unknown email and a wrong password, to avoid account enumeration.
- **HTTP hardening:** Helmet headers, restricted CORS origin, 10 KB JSON body limit, rate limit of 100 requests per 15 minutes on `/api/auth`.
- **Error handling:** one central handler maps errors to proper status codes. Stack traces are only returned in development and unexpected errors never leak internals.

---

## Design decisions and trade-offs

**MongoDB over PostgreSQL.** The data is document-shaped, relationships are simple, and Mongoose gives schemas and validation with little setup. The trade-off is no multi-table transactions by default. Deleting a ticket and its comments are two operations and are not atomic.

**TypeScript in strict mode.** Catches mistakes early and documents the shape of data moving between layers.

**Service layer.** All business rules live in services, so controllers stay thin and the rules are in one reviewable place.

**In-process `EventEmitter` for events.** It is simple, has no extra infrastructure, and clearly shows the publish/subscribe separation. The trade-off is that events are not durable: if the server crashes between saving a ticket and running a listener, that log entry or notification is lost, and with multiple server instances each only handles its own events. For production scale I would move to a queue (BullMQ with Redis, or RabbitMQ) so events are persisted and retried.

**Edit/delete limited to `open` tickets for users.** Once an admin starts working on a ticket, the user can no longer rewrite the problem under them. Users keep communicating through comments. Admins change status and priority through dedicated endpoints rather than a general edit.

**Roles stored in the user document and in the token.** The token's role is only a hint. The authoritative role is loaded from the database on each request.

**Pagination with `skip/limit`.** Fine at this scale. For very large collections, cursor-based pagination would be better.

**Search with a case-insensitive regex.** Works for this scope. A MongoDB text index or Atlas Search would perform better on large data.

**Notifications by polling (30 s).** Simple and reliable. WebSockets or Server-Sent Events would give instant delivery.

---

## Testing the API

1. Import `postman/Helpdesk-API.postman_collection.json` into Postman.
2. Make sure the API is running and `npm run seed:admin` has been run.
3. Set the `baseUrl` collection variable (and admin credentials if you changed them).
4. Run the collection with the **Collection Runner**, top to bottom.

The collection has 48 requests with test scripts. It saves tokens and ids automatically and covers:
- the full happy path (register, create, comment, admin updates, resolve, activity log, stats, notifications, delete)
- validation failures
- permission checks (no token, user on admin routes, user accessing another user's ticket)
- a NoSQL injection attempt

---

## Deployment

**Database:** MongoDB Atlas (free tier). Allow connections from your host's IPs (or `0.0.0.0/0` for a demo) and copy the connection string.

**Backend (Render / Railway):**
- Root directory: `backend`
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Environment: `MONGODB_URI`, `JWT_SECRET`, `NODE_ENV=production`, `CLIENT_URL=<frontend URL>`
- Run `npm run seed:admin` once (a Render shell, or locally with the production `MONGODB_URI`).

**Frontend (Vercel / Netlify):**
- Root directory: `frontend`
- Build command: `npm run build`, output directory: `dist`
- Environment: `VITE_API_URL=<backend URL>` (no trailing slash, no `/api`)
- `vercel.json` already rewrites all routes to `index.html` so page refreshes work.

Remember to **change the default admin password** in production.

---

## Known limitations and future work

- No automated test suite yet. Next step would be Jest + Supertest with an in-memory MongoDB for the services and endpoints.
- The JWT is stored in `localStorage`, which is simple but exposed to XSS. An `httpOnly` cookie with CSRF protection and refresh tokens would be stronger.
- No password reset or email verification.
- Email notifications are a stub.
- No ticket assignment to specific admins, file attachments, or SLA timers.
- Dockerfile and `docker-compose.yml` (API + MongoDB) would make local setup a single command.
