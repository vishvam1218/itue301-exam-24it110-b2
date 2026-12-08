# MediSlot Clinic Appointment Booking System

**Student:** `24IT110` | **Batch:** `B2`  
**Course:** ITUE301 — Advanced Web Development Frameworks (Set B)

---

## Project Structure

```
/backend
  ├── events/appointmentEvents.js
  ├── listeners/reminderListener.js
  ├── middleware/ (authGuard.js, authorize.js, requestLogger.js, validateAppointment.js)
  ├── models/ (User.js, Doctor.js, Appointment.js)
  ├── routes/ (auth.js, doctors.js, appointments.js)
  ├── utils/cache.js
  ├── seed.js
  ├── server.js
  └── .env.example
/frontend
  ├── src/
  │   ├── components/ (AppointmentCard.jsx, NavBar.jsx, ProtectedRoute.jsx)
  │   ├── context/AuthContext.jsx
  │   ├── pages/ (LoginPage.jsx, BookAppointmentPage.jsx, MyAppointmentsPage.jsx, DoctorPanel.jsx)
  │   ├── App.jsx
  │   └── main.jsx
  └── .env.example
```

---

## MongoDB Setup

1. Ensure MongoDB is running locally on `mongodb://127.0.0.1:27017` (or configure a MongoDB Atlas URI).
2. Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI`, `JWT_SECRET`, and `PORT`:
   ```env
   PORT=5001
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_jwt_secret_here
   ```
3. Seed initial doctors (including one unavailable doctor) and a sample doctor login (`doctor@medislot.com` / `Doctor@123`):
   ```bash
   cd backend
   npm run seed
   ```

---

## Run Instructions

### Backend
```bash
cd backend
npm install
npm start   # runs: node server.js
```

### Frontend
1. Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL=http://localhost:5001/api/v1`.
2. Start the Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

---

## Task 3: Richardson Maturity Model Analysis

This API reaches **Level 2** of the Richardson Maturity Model because it models distinct domain resources (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/auth`) and uses standard HTTP verbs (`GET`, `POST`, `PATCH`) with semantically accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses do not embed HATEOAS hypermedia links for state transitions.

---

## Task 2: Lazy Loading Bundle-Size Measurement

| Build Configuration | Main JS Bundle (`index-*.js`) | Separate `DoctorPanel` Chunk |
|---|---|---|
| Before `React.lazy` | `275.75 kB` (gzip: `87.00 kB`) | None (bundled in main) |
| After `React.lazy` + `Suspense` | `276.46 kB` (gzip: `87.33 kB`) | `DoctorPanel-DDesPSAO.js` (`0.71 kB`, gzip: `0.43 kB`) |

*Note: `DoctorPanel` is split into its own chunk (`DoctorPanel-*.js`) and is only downloaded over the network when `/doctor` is visited.*

---

## Task 5: Cache Response-Time Evidence (`GET /api/v1/doctors`)

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
|---|---|---|
| 1 | 5.88 ms | 0.49 ms |
| 2 | 1.12 ms | 0.34 ms |
| 3 | 1.10 ms | 0.31 ms |
| **Average** | **2.70 ms** | **0.38 ms** |

**Interpretation:** Serving `GET /api/v1/doctors` from `node-cache` (`HIT`, avg `0.38 ms`) is ~7× faster than querying MongoDB (`MISS`, avg `2.70 ms`) because it eliminates database round-trips and BSON deserialization.

---

## Task 5: Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Running 3 instances behind a load balancer breaks stateful in-memory assumptions: (1) **`node-cache`** is per-process, so invalidating the cache on Instance A (`PATCH /doctors/:id`) leaves stale doctor data in Instances B and C until their TTL expires — replace it with a shared **Redis** cache; (2) the in-process **`EventEmitter`** only notifies listeners on the instance that handled the request and loses events if that process crashes — replace it with a durable external message broker (**Redis Streams / RabbitMQ / BullMQ**); (3) the **`findOne` + `create` slot-clash check** suffers from a TOCTOU race condition when two patients hit different instances simultaneously — enforce a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status: { $ne: 'cancelled' }` (or use a distributed Redis lock). In **stateless service design**, application instances must not hold local state or rely on process-local coordination so any instance can handle any request identically.
