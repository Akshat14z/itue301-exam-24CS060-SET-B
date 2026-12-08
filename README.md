# MediSlot Clinic Appointment Booking System

Full-stack MERN application built for **ITUE301: Advanced Web Development Frameworks (Set B)**. MediSlot prevents double-booked clinic slots, lets patients book and track appointments with live fee calculation, supports role-based doctor controls, caches frequently read doctor listings with `node-cache`, and triggers non-blocking SMS reminder simulation using Node.js `EventEmitter`.

---

## Project Structure

```text
24cs060/
├── .env.example
├── .gitignore
├── README.md
├── review.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── seed.js
│   ├── config/
│   │   ├── cache.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   └── doctorController.js
│   ├── events/
│   │   └── appointmentEvents.js
│   ├── listeners/
│   │   └── reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   └── routes/
│       ├── appointmentRoutes.js
│       ├── authRoutes.js
│       └── doctorRoutes.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── components/
        │   ├── AppointmentCard.jsx
        │   ├── NavBar.jsx
        │   └── ProtectedRoute.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── pages/
        │   ├── BookAppointmentPage.jsx
        │   ├── DoctorPanel.jsx
        │   ├── LoginPage.jsx
        │   └── MyAppointmentsPage.jsx
        ├── services/
        │   └── api.js
        └── styles/
            └── global.css
```

---

## MongoDB & Environment Setup

1. Ensure MongoDB (local `mongod` or MongoDB Atlas) is running and accessible.
2. Create `backend/.env` from `backend/.env.example`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/medislot
   JWT_SECRET=your_super_secret_jwt_key_change_in_production
   ```
3. Create `frontend/.env` from `frontend/.env.example`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
4. Install dependencies and seed initial doctors and demo accounts:
   ```bash
   cd backend
   npm install
   npm run seed
   ```
   Seeded accounts created by `seed.js`:
   - **Doctor**: `doctor@medislot.com` / `12345678` (`role: 'doctor'`)
   - **Patient**: `patient@medislot.com` / `12345678` (`role: 'patient'`)
   - **Doctors seeded**: 4 doctors (including `Dr. Kavita Nair` with `isAvailable: false`)

---

## Run Instructions

### Backend
```bash
cd backend
npm start
# or: node server.js
```
The Express server starts on `http://localhost:5000`.

### Frontend
```bash
cd frontend
npm install
npm run dev
```
The Vite dev server starts on `http://localhost:5173`.

---

## Task 2: Lazy Loading Bundle-Size Measurement

Measured using `npm run build` (`vite build`) in `frontend/`:

| Build Variant | Main JS Bundle Size | Main JS Gzip | Separate `DoctorPanel` Chunk |
| --- | --- | --- | --- |
| Before `React.lazy` (eager import) | `182.95 kB` | `58.91 kB` | None (bundled into main chunk) |
| After `React.lazy` + `Suspense` | `181.68 kB` | `58.90 kB` | `2.61 kB` (`1.13 kB` gzip) |

---

## Task 3: Richardson Maturity Model Level

This API reaches **Level 2 (HTTP Verbs & Status Codes)** of the Richardson Maturity Model. It models distinct resource URIs (`/api/v1/auth/...`, `/api/v1/doctors`, `/api/v1/appointments/...`) and uses semantic HTTP methods (`GET`, `POST`, `PATCH`) along with accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links.

---

## Task 5(b): `GET /api/v1/doctors` Cache Timing Table

Measured against MongoDB Atlas (`medislot` database) across 3 cache-miss and 3 cache-hit runs:

| Request Run | `X-Cache: MISS` Time (ms) | `X-Cache: HIT` Time (ms) |
| --- | --- | --- |
| Run 1 | `36.66` | `2.21` |
| Run 2 | `27.25` | `5.05` |
| Run 3 | `26.87` | `3.78` |
| **Average** | **`30.26 ms`** | **`3.68 ms`** |

Cache `HIT` responses are roughly **8x faster** (`3.68 ms` vs `30.26 ms`) than `MISS` responses because `node-cache` serves the serialized doctor list directly from in-process RAM without querying MongoDB Atlas over the network.

---

## Task 5(d): Scaling Analysis (3 Backend Instances Behind a Load Balancer)

Running three Express instances behind a load balancer breaks all three in-process mechanisms because each instance maintains isolated memory and breaks stateless service design: `node-cache` becomes inconsistent across instances (invalidating `'doctors:all'` on one instance leaves stale data on the other two), and an in-process `EventEmitter` only notifies listeners on the instance that handled `POST /appointments` while risking dropped work if that instance restarts. Additionally, the check-then-insert slot-clash query (`findOne` followed by `create`) creates a race condition where two concurrent requests on different instances can both read no existing booking and insert duplicate appointments for the same slot. To make the service truly stateless and horizontally scalable, replace `node-cache` with a shared distributed cache like **Redis**, replace the in-process `EventEmitter` with a durable message broker/queue such as **BullMQ (Redis) or RabbitMQ**, and enforce slot uniqueness at the database layer using a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status: { $ne: 'cancelled' }` (or MongoDB transactions).
