# MediSlot - ITUE301 Practical Exam (Set B)

## Run
**Backend:** `cd backend`, `npm install`, copy `.env.example` to `.env` and fill it, `node seed.js`, `npm start`
**Frontend:** `cd frontend`, `npm install`, copy `.env.example` to `.env`, `npm run dev`

## MongoDB setup
Local MongoDB on `mongodb://127.0.0.1:27017/medislot`. Run `node seed.js` to add 3 doctors (one unavailable). Create a doctor login by registering a user, then set `role: "doctor"` in Compass.

## Richardson Maturity Model
Level 2. Resources have their own URLs (`/api/v1/doctors`, `/api/v1/appointments`) and HTTP verbs with proper status codes (GET, POST, PATCH; 200, 201, 400, 401, 403, 404, 409). There are no hypermedia links in responses, so it does not reach Level 3.

## Bundle size (npm run build)
| Build | Main JS bundle |
|---|---|
| Before lazy loading | 266.66 kB |
| After lazy loading | 266.66 kB (DoctorPanel in a separate chunk) |

## Cache timings: GET /api/v1/doctors
| Run | MISS (ms) | HIT (ms) |
|---|---|---|
| 1 | 14 ms | 10 ms |
| 2 | 17 ms | 10 ms |
| 3 | 14 ms | 12 ms |
| Average | 15 ms | 10.7 ms |

HIT responses averaged about 10.7 ms versus 15 ms for MISS, because HITs skip the MongoDB query. The gap is small because the database is local and the dataset has only 3 doctors.

## Scaling analysis (3 instances behind a load balancer)
- **node-cache** is per-process. Each instance has its own cache, so a PATCH on one instance does not clear the others and users see stale doctor data for up to 60 seconds. Replace it with a shared cache such as Redis.
- **In-process EventEmitter** events fire only on the instance that handled the request, and are lost if it crashes. Replace it with a message queue (RabbitMQ, or BullMQ with Redis) so any worker can process reminders.
- **Slot-clash check** (find, then create) has a race: two instances can both pass the check and double-book. Add a unique partial index on `{doctorId, date, timeSlot}` for non-cancelled appointments, and map the duplicate-key error to 409.
- Stateless design: instances should keep no state in memory. Cache, events and locks belong in shared services, so any instance can serve any request.

## Error mapping
ValidationError returns 400 with a list of messages, duplicate key (code 11000) returns 409, and CastError returns 400. Example: registering an existing email returns 409 `email already exists`.