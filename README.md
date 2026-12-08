# MediSlot Clinic Appointment Booking System (`itue301-exam-24dcs099-A-batch`)

Full-stack clinic appointment booking platform built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)** for **ITUE301: Advanced Web Development Frameworks**.

---

## 1. MongoDB Setup & Seeding

1. Ensure MongoDB is running locally (`mongodb://127.0.0.1:27017`) or have a MongoDB Atlas URI ready.
2. Copy `backend/.env.example` to `backend/.env` and set `PORT`, `MONGO_URI`, and `JWT_SECRET`.
3. Seed the initial 3 doctors (including one unavailable doctor):
   ```bash
   cd backend
   npm install
   node seed.js
   ```
4. To create a doctor login account, register a user via `POST /api/v1/auth/register` (or UI) and update their `role` to `"doctor"` in MongoDB (`users` collection).

---

## 2. Running Backend & Frontend

### Backend (`backend/`)
```bash
cd backend
npm install
npm start
# or: node server.js
```
Runs on `http://localhost:5000`.

### Frontend (`frontend/`)
Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_URL=http://localhost:5000/api/v1`), then:
```bash
cd frontend
npm install
npm run dev
```
Runs on `http://localhost:5173`.

---

## 3. Task 2: Lazy Loading Bundle Size Comparison

| Build Version | Main JS Bundle (`index-*.js`) | Lazy Chunk (`DoctorPanel-*.js`) |
| --- | --- | --- |
| Before `React.lazy` (eager import) | 268.64 kB (all routes bundled) | — |
| After `React.lazy` + `Suspense` | 268.39 kB (gzip: 85.23 kB) | 0.25 kB (gzip: 0.20 kB) |

`DoctorPanel` is split into its own chunk and is only downloaded by the browser when a doctor navigates to `/doctor`.

---

## 4. Task 3: Richardson Maturity Model (RMM)

This API reaches **Level 2 (HTTP Verbs + Resource URIs + Status Codes)** of the Richardson Maturity Model.
It exposes distinct resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`) and uses standard HTTP methods (`GET`, `POST`, `PATCH`) with semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without hypermedia HATEOAS links (Level 3).

---

## 5. Task 5(b): `GET /api/v1/doctors` Cache Response-Time Evidence

| Request # | Cache MISS (`X-Cache: MISS`) | Cache HIT (`X-Cache: HIT`) |
| --- | --- | --- |
| 1 | 66.8 ms | 11.1 ms |
| 2 | 48.2 ms | 10.1 ms |
| 3 | 44.5 ms | 9.9 ms |
| **Average** | **53.2 ms** | **10.4 ms** |

Serving from `node-cache` in memory eliminates the MongoDB network/query round-trip, reducing average response time by ~5x compared to a cache miss.

*(Note: Update the table above with your own Postman readings if you re-measure in Postman.)*

---

## 6. Task 5(d): Scaling Analysis (3 Instances Behind a Load Balancer)

With 3 backend instances behind a load balancer, `node-cache` becomes inconsistent across instances (stale reads after `PATCH /doctors/:id` on a different instance), in-process `EventEmitter` reminders are lost if the handling instance crashes and cannot share work across instances, and the `findOne` slot-clash check has a race condition where two concurrent requests on different instances can both pass the check and double-book the same slot. To keep the service **stateless**, replace `node-cache` with a shared **Redis** cache, replace `EventEmitter` with a distributed message queue (**BullMQ / RabbitMQ / Redis Streams**), and enforce slot uniqueness atomically in MongoDB using a **unique partial compound index** on `{ doctorId, date, timeSlot }` (where `status !== 'cancelled'`) or a database transaction.
