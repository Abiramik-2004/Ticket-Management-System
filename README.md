# Helpdesk – Support Ticket Management System

Users raise tickets, admins triage and resolve them. Express + MongoDB API, small React (Vite) client.

## Stack
- **API:** Node.js, Express 4, Mongoose (MongoDB), Zod, JWT (`jsonwebtoken`), bcryptjs, helmet, express-rate-limit
- **Client:** React 18 + Vite (plain CSS)
- **Tests:** Jest · **Container:** Docker / docker-compose

## Run locally
```bash
# 1. API
cd server
cp .env.example .env          # set MONGO_URI and a long random JWT_SECRET
npm install
npm run seed:admin            # creates the admin from ADMIN_* in .env
npm run dev                   # http://localhost:4000

# 2. Client (new terminal)
cd client
cp .env.example .env
npm install && npm run dev    # http://localhost:5173
```
Or with Docker: `docker compose up --build` (API + MongoDB), then run `docker compose exec api npm run seed:admin` with `ADMIN_EMAIL`/`ADMIN_PASSWORD` set.

Tests: `cd server && npm test`.

## Project layout (server/src)
| Folder | Responsibility |
|---|---|
| `routes/` | URL → middleware chain → controller. Only wiring. |
| `controllers/` | Translate HTTP ⇄ service calls. No business rules. |
| `services/` | Business logic, DB access, publishes events. |
| `policy.js` | Pure "who may do what" rules (unit tested). |
| `events/` | `bus.js` (publish/subscribe) and `handlers.js` (activity log + notifications). |
| `middleware/` | JWT auth + roles, Zod validation, central error handler. |
| `models/` | Mongoose schemas. |

## API summary
Base URL `/api`. Errors always look like `{ "error": { "message": "...", "details": [...] } }`. Full request examples are in `docs/postman_collection.json` (import it; tokens and ticket ids are saved automatically).

| Method | Path | Who | Purpose |
|---|---|---|---|
| POST | `/auth/register` | public | Create a *user* account, returns JWT |
| POST | `/auth/login` | public | Returns JWT |
| GET | `/auth/me` | any | Current user |
| POST | `/tickets` | user/admin | Create ticket |
| GET | `/tickets` | user/admin | **Own** tickets. Query: `status, priority, category, search, sort, page, limit` |
| GET | `/tickets/:id` | owner/admin | Ticket details |
| PATCH | `/tickets/:id` | owner, while `open` | Edit title/description/category/priority |
| DELETE | `/tickets/:id` | owner while `open`, or admin | Delete ticket + its comments |
| GET/POST | `/tickets/:id/comments` | owner/admin | List / add comment (blocked when `closed`) |
| GET | `/tickets/:id/activity` | owner/admin | Event history of one ticket |
| GET | `/admin/tickets` | admin | All tickets, same filters/pagination |
| PATCH | `/admin/tickets/:id` | admin | Change `status` and/or `priority` |
| GET | `/admin/stats` | admin | Counts by status & priority |
| GET | `/admin/activity` | admin | Latest 50 events system-wide |
| GET | `/notifications` | any | Own notifications (`?unread=true`) + unread count |
| PATCH | `/notifications/:id/read` · POST `/notifications/read-all` | any | Mark read |

## Database design (MongoDB)
- **users** – `name, email (unique), passwordHash (select:false), role: user|admin`
- **tickets** – `title, description, category, priority, status, author→users, resolvedAt`. Indexes: `{author, createdAt}` (my tickets) and `{status, priority, createdAt}` (admin filters).
- **comments** – `ticket→tickets, author→users, body`. Index `{ticket, createdAt}`. Kept in their own collection (not embedded) so a busy ticket can't grow a document without bound and comments can be paginated later.
- **activities** – append-only audit trail: `ticket, actor, kind, meta`. Not removed when a ticket is deleted.
- **notifications** – `recipient→users, ticket, message, readAt`. Index `{recipient, readAt, createdAt}`.

Relations are by `ObjectId` reference and populated only for `name`/`email`/`role`.

## Event handling
Services never write logs or notifications directly. After a successful DB write they call `publish(EVENT, payload)`:

| Event | Fired when | Activity log | Notification |
|---|---|---|---|
| `ticket.created` | ticket submitted | ✔ | all admins |
| `ticket.updated` | author edits, or admin changes priority | ✔ | – |
| `ticket.status_changed` | admin changes status | ✔ | author (except for resolved) |
| `ticket.comment_added` | any comment | ✔ | admin comment → author; user comment → admins |
| `ticket.resolved` | status becomes `resolved` | ✔ | author |
| `ticket.deleted` | ticket removed | ✔ | – |

`events/bus.js` runs every subscriber with `Promise.allSettled`, so a failing handler is logged but never fails (or delays) the HTTP response. Swapping this for a queue (BullMQ, SQS) later only touches `bus.js`.

## Security & design decisions
- Passwords hashed with bcrypt (cost 12); login returns the same error for unknown email and wrong password.
- JWT (HS256, algorithm pinned, short TTL) carries only the user id and role; the **role is re-read from the DB on every request**, so deleting/demoting a user takes effect immediately.
- Registration can never create an admin; admins are seeded with a script.
- Authorization is enforced server-side in `policy.js`/services, not just by hiding buttons. Someone else's ticket returns **404**, not 403, so ids can't be probed.
- Zod validates body and query on every route (`.strict()` rejects unknown fields, so `role` can't be mass-assigned). Invalid ObjectIds → 400.
- helmet, CORS allow-list, 50 kb body limit, rate limit on `/auth/*`, search input is regex-escaped.
- Owners can only edit/delete while a ticket is `open`; once an admin picks it up the content is frozen to keep the conversation honest.
- Search uses a case-insensitive regex for simplicity; for large data a MongoDB text index or Atlas Search would replace it.
- The client keeps the JWT in `localStorage` for simplicity; an httpOnly cookie would be stronger against XSS.

## Deployment (suggested)
MongoDB Atlas (free tier) → API on Render/Railway (root `server`, start `npm start`, set `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGIN`) → client on Vercel/Netlify (root `client`, `VITE_API_URL=https://<api-host>/api`). Run `npm run seed:admin` once against the production DB.

## Possible next steps
Email notifications (add a subscriber on the bus), integration tests with `mongodb-memory-server`, ticket assignment to specific admins, file attachments.
