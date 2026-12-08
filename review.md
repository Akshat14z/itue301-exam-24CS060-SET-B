# MediSlot Clinic Appointment Booking System — Complete Technical & Viva Guide

## 1. Project Overview & Extracted Requirements

**MediSlot** is a MERN stack web application designed for a multi-speciality clinic to eliminate phone-register double bookings, give patients self-service appointment booking and tracking, allow doctors to manage visit availability and progression, and speed up frequently read endpoints with caching and non-blocking event listeners.

### Requirement Checklist & File Mapping

| Requirement | Frontend Files | Backend Files | Database / Schema |
| --- | --- | --- | --- |
| Auth (Patient registration, Login, 1h JWT, bcrypt) | [LoginPage.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/pages/LoginPage.jsx), [AuthContext.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/context/AuthContext.jsx), [api.js](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/services/api.js) | [authController.js](file:///c:/Users/Administrator/Documents/24cs060/backend/controllers/authController.js), [authRoutes.js](file:///c:/Users/Administrator/Documents/24cs060/backend/routes/authRoutes.js) | [User.js](file:///c:/Users/Administrator/Documents/24cs060/backend/models/User.js) |
| Protected Routing & Role Access (`doctor`) | [ProtectedRoute.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/components/ProtectedRoute.jsx), [App.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/App.jsx), [NavBar.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/components/NavBar.jsx) | [authGuard.js](file:///c:/Users/Administrator/Documents/24cs060/backend/middleware/authGuard.js), [authorize.js](file:///c:/Users/Administrator/Documents/24cs060/backend/middleware/authorize.js) | `User.role` enum (`patient \| doctor \| admin`) |
| Reusable `AppointmentCard` (7 props, DD/MM/YYYY, pill map, VIDEO tag, Cancel button) | [AppointmentCard.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/components/AppointmentCard.jsx) | — | — |
| Book Appointment & Derived Payable Fee (80% video) | [BookAppointmentPage.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/pages/BookAppointmentPage.jsx) | [validateAppointment.js](file:///c:/Users/Administrator/Documents/24cs060/backend/middleware/validateAppointment.js), [appointmentController.js](file:///c:/Users/Administrator/Documents/24cs060/backend/controllers/appointmentController.js) | [Appointment.js](file:///c:/Users/Administrator/Documents/24cs060/backend/models/Appointment.js), [Doctor.js](file:///c:/Users/Administrator/Documents/24cs060/backend/models/Doctor.js) |
| My Appointments, Loading/Error, 401 Logout, Dual Filters, Optimistic/Response Cancel | [MyAppointmentsPage.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/pages/MyAppointmentsPage.jsx) | [appointmentController.js](file:///c:/Users/Administrator/Documents/24cs060/backend/controllers/appointmentController.js), [appointmentRoutes.js](file:///c:/Users/Administrator/Documents/24cs060/backend/routes/appointmentRoutes.js) | Compound index `{ patientId: 1, date: -1 }` |
| Lazy-Loaded `DoctorPanel` (`React.lazy` + `Suspense`) | [App.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/App.jsx), [DoctorPanel.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/pages/DoctorPanel.jsx) | [doctorController.js](file:///c:/Users/Administrator/Documents/24cs060/backend/controllers/doctorController.js), [appointmentController.js](file:///c:/Users/Administrator/Documents/24cs060/backend/controllers/appointmentController.js) | [Doctor.js](file:///c:/Users/Administrator/Documents/24cs060/backend/models/Doctor.js) |
| Middleware Pipeline (`requestLogger`, 404, global error handler) | — | [requestLogger.js](file:///c:/Users/Administrator/Documents/24cs060/backend/middleware/requestLogger.js), [errorHandler.js](file:///c:/Users/Administrator/Documents/24cs060/backend/middleware/errorHandler.js), [server.js](file:///c:/Users/Administrator/Documents/24cs060/backend/server.js) | Mongoose `ValidationError`, `11000`, `CastError` |
| `node-cache` (60s TTL, `X-Cache` header, invalidation on PATCH) | — | [cache.js](file:///c:/Users/Administrator/Documents/24cs060/backend/config/cache.js), [doctorController.js](file:///c:/Users/Administrator/Documents/24cs060/backend/controllers/doctorController.js) | [Doctor.js](file:///c:/Users/Administrator/Documents/24cs060/backend/models/Doctor.js) |
| Custom `EventEmitter` & 2s Async Reminder Listener | — | [appointmentEvents.js](file:///c:/Users/Administrator/Documents/24cs060/backend/events/appointmentEvents.js), [reminderListener.js](file:///c:/Users/Administrator/Documents/24cs060/backend/listeners/reminderListener.js), [server.js](file:///c:/Users/Administrator/Documents/24cs060/backend/server.js) | — |
| Seed Data (≥ 3 doctors with 1 unavailable + demo accounts) | — | [seed.js](file:///c:/Users/Administrator/Documents/24cs060/backend/seed.js) | `Doctor`, `User` |

---

## 2. Actual Folder Structure & File Responsibilities

### Backend (`backend/`)
- [server.js](file:///c:/Users/Administrator/Documents/24cs060/backend/server.js) — Loads `.env`, registers `reminderListener`, configures `cors` (with `exposedHeaders: ['X-Cache']`), `express.json()`, `requestLogger`, mounts `/api/v1/*` routes, registers 404 & global error handlers last, connects to MongoDB, and starts the HTTP server.
- [seed.js](file:///c:/Users/Administrator/Documents/24cs060/backend/seed.js) — Standalone CLI script (`npm run seed`) that upserts 4 doctors (1 with `isAvailable: false`) and seeds a `doctor` user and a `patient` user.
- [config/db.js](file:///c:/Users/Administrator/Documents/24cs060/backend/config/db.js) — Connects Mongoose to `process.env.MONGO_URI`.
- [config/cache.js](file:///c:/Users/Administrator/Documents/24cs060/backend/config/cache.js) — Exports shared `NodeCache({ stdTTL: 60 })` instance and key constant `'doctors:all'`.
- [models/User.js](file:///c:/Users/Administrator/Documents/24cs060/backend/models/User.js) — User schema with unique lowercase email, `select: false` password, 10-digit phone regex, and `role` enum.
- [models/Doctor.js](file:///c:/Users/Administrator/Documents/24cs060/backend/models/Doctor.js) — Doctor schema with specialization, consultationFee (`min: 100`, `max: 5000`), and `isAvailable` Boolean.
- [models/Appointment.js](file:///c:/Users/Administrator/Documents/24cs060/backend/models/Appointment.js) — Appointment schema with 8-slot enum, `visitType`, `status`, `fee`, `patientId`/`doctorId` refs, and two compound indexes.
- [middleware/requestLogger.js](file:///c:/Users/Administrator/Documents/24cs060/backend/middleware/requestLogger.js) — Uses `process.hrtime.bigint()` and `res.on('finish')` to log `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]`.
- [middleware/authGuard.js](file:///c:/Users/Administrator/Documents/24cs060/backend/middleware/authGuard.js) — Verifies Bearer JWT and sets `req.user = { id, role }`, returning `401` on missing/invalid/expired tokens.
- [middleware/authorize.js](file:///c:/Users/Administrator/Documents/24cs060/backend/middleware/authorize.js) — Returns `403` when `req.user.role` is not in allowed roles.
- [middleware/validateAppointment.js](file:///c:/Users/Administrator/Documents/24cs060/backend/middleware/validateAppointment.js) — Validates `doctorId`, future/today `date` (normalized to UTC midnight), `timeSlot`, and `visitType` before any database call.
- [middleware/errorHandler.js](file:///c:/Users/Administrator/Documents/24cs060/backend/middleware/errorHandler.js) — `notFoundHandler` (404) and `globalErrorHandler` mapping `ValidationError` (400), duplicate key `11000` (409), and `CastError` (400) without stack traces.
- [controllers/authController.js](file:///c:/Users/Administrator/Documents/24cs060/backend/controllers/authController.js) — `register` (hashes password, forces `role: 'patient'`) and `login` (compares bcrypt hash, signs 1h JWT).
- [controllers/doctorController.js](file:///c:/Users/Administrator/Documents/24cs060/backend/controllers/doctorController.js) — `getDoctors` (`node-cache` HIT/MISS with `X-Cache`) and `toggleDoctorAvailability` (invalidates `'doctors:all'`).
- [controllers/appointmentController.js](file:///c:/Users/Administrator/Documents/24cs060/backend/controllers/appointmentController.js) — `createAppointment`, `getMyAppointments`, `cancelAppointment`, and `updateAppointmentStatus`.
- [events/appointmentEvents.js](file:///c:/Users/Administrator/Documents/24cs060/backend/events/appointmentEvents.js) — Exports shared `AppointmentEmitter` instance.
- [listeners/reminderListener.js](file:///c:/Users/Administrator/Documents/24cs060/backend/listeners/reminderListener.js) — Subscribes to `'appointment-booked'`, simulates 2-second SMS reminder with `try/catch` error isolation.
- [routes/authRoutes.js](file:///c:/Users/Administrator/Documents/24cs060/backend/routes/authRoutes.js), [routes/doctorRoutes.js](file:///c:/Users/Administrator/Documents/24cs060/backend/routes/doctorRoutes.js), [routes/appointmentRoutes.js](file:///c:/Users/Administrator/Documents/24cs060/backend/routes/appointmentRoutes.js) — Route definitions binding middleware and controllers.

### Frontend (`frontend/`)
- [src/main.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/main.jsx) — React entry point loading `global.css` and mounting `<App />`.
- [src/App.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/App.jsx) — Configures `AuthProvider`, `BrowserRouter`, `NavBar`, routes, and `React.lazy` + `Suspense` for `DoctorPanel`.
- [src/context/AuthContext.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/context/AuthContext.jsx) — Provides `{ user, token, role, login, logout }` backed by `localStorage`.
- [src/services/api.js](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/services/api.js) — Native `fetch` client reading `import.meta.env.VITE_API_URL`.
- [src/components/NavBar.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/components/NavBar.jsx) — SPA navigation using `<Link>` and role-aware links.
- [src/components/ProtectedRoute.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/components/ProtectedRoute.jsx) — Redirects unauthenticated users to `/` and unauthorized roles to `/my-appointments`.
- [src/components/AppointmentCard.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/components/AppointmentCard.jsx) — Presentational card displaying all 7 props, DD/MM/YYYY date, colour-mapped status pill, `VIDEO` tag, and `Cancel` button.
- [src/pages/LoginPage.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/pages/LoginPage.jsx) — Login and patient registration tabs.
- [src/pages/BookAppointmentPage.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/pages/BookAppointmentPage.jsx) — Controlled booking form with render-derived payable fee.
- [src/pages/MyAppointmentsPage.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/pages/MyAppointmentsPage.jsx) — Fetches patient appointments, handles 401 logout, provides combined client-side filters, and updates cancelled items in state.
- [src/pages/DoctorPanel.jsx](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/pages/DoctorPanel.jsx) — Lazy-loaded doctor view with status workflow placeholder and doctor availability toggle.
- [src/styles/global.css](file:///c:/Users/Administrator/Documents/24cs060/frontend/src/styles/global.css) — Monochrome palette (`#FFFFFF`, `#111111`, neutral greys) with single warm terracotta accent (`#C56A3D`).

---

## 3. Complete MERN Architecture & Flows (Mermaid)

### Overall Request & Event Flow

```mermaid
flowchart LR
    UI["React SPA (Vite)"] -->|"fetch + Bearer JWT"| RL["requestLogger"]
    RL --> RT{"Express Router (/api/v1)"}
    RT -->|"/auth/*"| AC["authController"]
    RT -->|"GET /doctors"| DC["doctorController"]
    DC -->|"Cache HIT (X-Cache: HIT)"| UI
    DC -->|"Cache MISS"| DB[("MongoDB")]
    RT -->|"Protected Routes"| AG["authGuard (JWT)"]
    AG --> AZ["authorize(role)"]
    AZ -->|"POST /appointments"| VA["validateAppointment"]
    VA --> APC["appointmentController"]
    APC --> DB
    APC -->|"emit appointment-booked"| EV["AppointmentEmitter"]
    EV -->|"2s async delay"| REM["reminderListener"]
    RT -->|"Unknown / Error"| EH["404 & globalErrorHandler"]
```

### Appointment Booking Sequence

```mermaid
sequenceDiagram
    participant P as Patient (BookAppointmentPage)
    participant E as Express API
    participant V as validateAppointment
    participant M as MongoDB
    participant EV as EventEmitter / Listener

    P->>E: POST /api/v1/appointments (Bearer JWT)
    E->>V: Validate doctorId, date >= today, timeSlot, visitType
    alt Invalid body
        V-->>P: 400 Bad Request (no DB call)
    else Valid body
        E->>M: Find Doctor & check isAvailable
        E->>M: Find non-cancelled clash (doctorId, date, timeSlot)
        alt Slot taken
            E-->>P: 409 Conflict
        else Slot free
            E->>M: Insert Appointment (server-computed fee)
            E-)EV: emit('appointment-booked', payload)
            E-->>P: 201 Created (appointmentNo returned immediately)
            Note right of EV: Logs [REMINDER] start -> waits 2s -> [REMINDER] done
        end
    end
```

---

## 4. React Component Connections, Props, Hooks & State

- **`AuthProvider` (`AuthContext.jsx`)**:
  - **State**: `user` (`useState`), `token` (`useState`), derived `role = user?.role || null`.
  - **Methods**: `login(userData, jwtToken)` persists to `localStorage`; `logout()` clears state and `localStorage`.
- **`App` (`App.jsx`)**:
  - Wraps routes in `<AuthProvider>` and `<BrowserRouter>`.
  - Lazy-loads `DoctorPanel` via `lazy(() => import('./pages/DoctorPanel'))` inside `<Suspense fallback={...}>`.
- **`NavBar` (`NavBar.jsx`)**:
  - Consumes `useAuth()`, `useLocation()`, `useNavigate()`. Uses `<Link>` for client-side navigation.
- **`ProtectedRoute` (`ProtectedRoute.jsx`)**:
  - **Props**: `children`, `requiredRole` (optional).
  - **Logic**: Redirects `!token` to `/`, and `requiredRole && role !== requiredRole` to `/my-appointments`.
- **`BookAppointmentPage` (`BookAppointmentPage.jsx`)**:
  - **State**: `doctors`, `doctorsLoading`, `doctorsError`, `doctorId`, `date`, `timeSlot`, `visitType`, `submitting`, `submitError`, `bookedAppointmentNo`.
  - **Hooks**: `useEffect` loads doctors once on mount (`GET /api/v1/doctors`).
  - **Render-derived value**: `payableFee` is calculated directly during render from `selectedDoctor` and `visitType` (`Math.round(fee * 0.8)` for `video`).
- **`MyAppointmentsPage` (`MyAppointmentsPage.jsx`)**:
  - **State**: `appointments`, `loading`, `error`, `actionMessage`, `statusFilter`, `visitTypeFilter`.
  - **Hooks**: `useEffect` fetches `GET /api/v1/appointments/my` with Bearer token, resets `loading` in `finally`, and invokes `logout()` + `navigate('/')` on HTTP `401`.
  - **Filtering**: Combines `statusFilter` and `visitTypeFilter` synchronously on `appointments` in memory without extra API calls.
  - **Cancellation**: `handleCancel(appointmentNo)` finds the matching `_id`, sends `PATCH /api/v1/appointments/:id/cancel`, and replaces only that appointment object in `appointments`.
- **`AppointmentCard` (`AppointmentCard.jsx`)**:
  - **Props**: `appointmentNo`, `doctorName`, `date`, `timeSlot`, `visitType`, `status`, `fee`, `onCancel`.
  - **Purely presentational**: Never calls `fetch` or `api.*`; triggers `onCancel(appointmentNo)` when Cancel is clicked.

---

## 5. API Endpoint Summary

| Method | Endpoint | Middleware Chain | Controller | Success Status |
| --- | --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | `requestLogger` | `authController.register` | `201` |
| `POST` | `/api/v1/auth/login` | `requestLogger` | `authController.login` | `200` |
| `GET` | `/api/v1/doctors` | `requestLogger` | `doctorController.getDoctors` | `200` |
| `PATCH` | `/api/v1/doctors/:id` | `requestLogger` → `authGuard` → `authorize('doctor')` | `doctorController.toggleDoctorAvailability` | `200` |
| `POST` | `/api/v1/appointments` | `requestLogger` → `authGuard` → `authorize('patient')` → `validateAppointment` | `appointmentController.createAppointment` | `201` |
| `GET` | `/api/v1/appointments/my` | `requestLogger` → `authGuard` → `authorize('patient')` | `appointmentController.getMyAppointments` | `200` |
| `PATCH` | `/api/v1/appointments/:id/cancel` | `requestLogger` → `authGuard` → `authorize('patient')` | `appointmentController.cancelAppointment` | `200` |
| `PATCH` | `/api/v1/appointments/:id/status` | `requestLogger` → `authGuard` → `authorize('doctor')` | `appointmentController.updateAppointmentStatus` | `200` |
| `GET` | `/api/v1/health` | `requestLogger` | Inline health handler | `200` |

---

## 6. MongoDB Collections & Schemas

### `User` (`users` collection, `{ timestamps: true }`)
- `name`: `String`, required, trimmed
- `email`: `String`, required, unique, lowercase, trimmed, email regex
- `password`: `String`, required, minlength `6`, `select: false` (never returned in queries by default)
- `phone`: `String`, required, regex `/^\d{10}$/`
- `role`: `String`, enum `['patient', 'doctor', 'admin']`, default `'patient'`

### `Doctor` (`doctors` collection, `{ timestamps: true }`)
- `name`: `String`, required, trimmed
- `specialization`: `String`, required, trimmed
- `consultationFee`: `Number`, required, `min: 100`, `max: 5000`
- `isAvailable`: `Boolean`, default `true`

### `Appointment` (`appointments` collection, `{ timestamps: true }`)
- `appointmentNo`: `String`, required, unique
- `patientId`: `ObjectId` (`ref: 'User'`), required
- `doctorId`: `ObjectId` (`ref: 'Doctor'`), required
- `date`: `Date` (stored at UTC midnight), required
- `timeSlot`: `String`, required, enum `['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30']`
- `visitType`: `String`, enum `['in-person', 'video']`, default `'in-person'`
- `fee`: `Number`, required, `min: 0`
- `status`: `String`, enum `['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled']`, default `'booked'`
- **Indexes**:
  1. `{ doctorId: 1, date: 1, timeSlot: 1 }` — accelerates slot-clash lookups.
  2. `{ patientId: 1, date: -1 }` — accelerates patient history queries sorted newest first.

---

## 7. Important Code Explanations

1. **UTC Midnight Date Normalization (`validateAppointment.js` & `appointmentController.js`)**:
   - `parseToUtcMidnight(dateInput)` extracts `YYYY-MM-DD` and constructs `new Date(Date.UTC(year, month - 1, day))`.
   - Why: If two patients send `"2026-12-10"` and `"2026-12-10T00:00:00.000Z"` or book from different timezones, storing exact UTC midnight ensures `Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } })` matches reliably.
2. **Server-Side Fee Derivation (`appointmentController.js`)**:
   - `const fee = visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee;`
   - Any `fee` field sent by the client is ignored to prevent price tampering.
3. **Cancel Flow Bridging `appointmentNo` and `_id` (`AppointmentCard.jsx` & `MyAppointmentsPage.jsx`)**:
   - Task 1 requires `AppointmentCard` to call `onCancel(appointmentNo)`, while Task 2 requires calling `PATCH /api/v1/appointments/:id/cancel`.
   - `MyAppointmentsPage.handleCancel(appointmentNo)` looks up the matching record's MongoDB `_id` from local state and sends the `PATCH` request using `_id`, then replaces that item in state with `res.data.appointment`.
4. **Non-Blocking EventEmitter (`appointmentEvents.js` & `reminderListener.js`)**:
   - `appointmentEmitter.emit('appointment-booked', ...)` runs synchronously to trigger the async listener, but `createAppointment` immediately returns `res.status(201)` without awaiting the 2-second `setTimeout`, keeping API latency low while `[REMINDER] start` and `[REMINDER] done` execute in the background.
5. **Global Error Mapping (`errorHandler.js`)**:
   - Centralizes Mongoose `ValidationError` → `400`, MongoDB duplicate key `11000` → `409`, and `CastError` → `400`, hiding internal stack traces from API consumers.

---

## 8. Architecture Decisions & Alternatives Considered

- **Native `fetch` + `AuthContext` vs Axios + Redux**: Chosen to minimize bundle size and avoid unnecessary abstractions. `AuthContext` cleanly models `{ user, token, role }` without external state libraries.
- **`node-cache` single key (`'doctors:all'`) vs per-doctor keys**: A single key makes list reads O(1) and invalidation on `PATCH /api/v1/doctors/:id` a deterministic single `cache.del('doctors:all')`.
- **Route-level `React.lazy` for `DoctorPanel`**: Keeps patient initial load lighter by deferring doctor-only UI until a doctor visits `/doctor`.
- **Pure CSS with CSS custom properties**: Guarantees zero external CSS framework overhead and strict adherence to the monochrome + `#C56A3D` terracotta palette.

---

## 9. Installation, Environment Variables & Execution Commands

See [README.md](file:///c:/Users/Administrator/Documents/24cs060/README.md) for `.env` setup, `npm run seed`, `npm start` (`node server.js`), and `npm run dev` / `npm run build` commands.

---

## 10. 22 Project-Specific Viva Questions & Answers

1. **Why do we normalize appointment dates to UTC midnight before saving to MongoDB?**
   So that two bookings for the same calendar day have identical `Date` timestamps (`T00:00:00.000Z`), allowing exact equality matching in `Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } })`.
2. **How does `AppointmentCard` stay reusable and presentational?**
   It accepts only primitive props (`appointmentNo`, `doctorName`, `date`, `timeSlot`, `visitType`, `status`, `fee`) and an `onCancel` callback, containing zero `fetch` calls or router hooks.
3. **Why is `payableFee` in `BookAppointmentPage` computed during render instead of stored in `useState`?**
   Because it is purely derived from `doctorId` (doctor's `consultationFee`) and `visitType`; storing derived data in state risks synchronization bugs and redundant re-renders.
4. **How do the status and visit-type filters work without hitting the backend?**
   `MyAppointmentsPage` filters the already-fetched `appointments` array in memory using `(statusFilter === 'All' || a.status === statusFilter) && (visitTypeFilter === 'All' || a.visitType === visitTypeFilter)`.
5. **What happens if a patient receives a `401` on `MyAppointmentsPage`?**
   The catch block checks `err.status === 401`, invokes `logout()` from `AuthContext` (clearing `localStorage` and state), and redirects to `/`.
6. **How do you prove `DoctorPanel` is lazy-loaded?**
   `React.lazy(() => import('./pages/DoctorPanel'))` splits `DoctorPanel` into a separate Vite chunk (`DoctorPanel-*.js`, 2.61 kB) that only downloads in the browser Network tab when `/doctor` is visited.
7. **Why does `User.password` have `select: false`, and how does `login` still verify it?**
   `select: false` prevents password hashes from leaking in standard queries. During login, `User.findOne(...).select('+password')` explicitly opts in to retrieve the hash for `bcrypt.compare`.
8. **How does `POST /api/v1/auth/register` prevent privilege escalation?**
   It destructures only `{ name, email, password, phone }` and hardcodes `role: 'patient'`, ignoring any `role` sent in `req.body`.
9. **What is the difference between `authGuard` and `authorize`?**
   `authGuard` handles authentication (verifies JWT signature/expiry, returns `401`, sets `req.user`). `authorize(...roles)` handles authorization (checks `req.user.role`, returns `403`).
10. **Why must `validateAppointment` run before database queries?**
    Calling `mongoose.isValidObjectId(doctorId)` and checking date/slot/visitType enums in middleware rejects malformed payloads with `400` immediately, avoiding wasted MongoDB round-trips.
11. **What order must `notFoundHandler` and `globalErrorHandler` be registered in `server.js`?**
    Last, after all `/api/v1/*` routes, because Express evaluates middleware sequentially and passes unhandled routes to 404 and `next(err)` calls to the 4-argument error handler `(err, req, res, next)`.
12. **How does `requestLogger` capture the accurate final status code and response time?**
    It records `process.hrtime.bigint()` before `next()` and attaches a `res.on('finish', ...)` listener that reads `res.statusCode` and computes elapsed milliseconds once the response completes.
13. **Why can a cancelled slot be re-booked by another patient?**
    The clash query filters `{ doctorId, date, timeSlot, status: { $ne: 'cancelled' } }`, so cancelled appointments are excluded from blocking future bookings.
14. **How is the appointment fee protected from client tampering?**
    The server fetches `doctor.consultationFee` from MongoDB and computes `visitType === 'video' ? Math.round(fee * 0.8) : fee`, ignoring any fee in `req.body`.
15. **How does `PATCH /api/v1/appointments/:id/status` enforce forward-only transitions?**
    It compares the current status index in `['booked', 'checked-in', 'in-consultation', 'completed']` and only allows transitioning to `currentIndex + 1`, returning `400` for backward, skipped, or already-completed states.
16. **How does `globalErrorHandler` handle Mongoose errors cleanly?**
    It checks `err.name === 'ValidationError'` (`400`), `err.code === 11000` (`409`), and `err.name === 'CastError'` (`400`), returning structured JSON `{ success: false, message }` with no stack trace.
17. **What are the two compound indexes on `Appointment` and why were those fields chosen?**
    `{ doctorId: 1, date: 1, timeSlot: 1 }` speeds up slot-clash checks during booking; `{ patientId: 1, date: -1 }` speeds up `GET /api/v1/appointments/my` sorted newest-first.
18. **How does `node-cache` improve `GET /api/v1/doctors`, and how do we avoid stale data?**
    It caches the result under `'doctors:all'` for 60 seconds (`X-Cache: HIT` vs `MISS`). Calling `PATCH /api/v1/doctors/:id` runs `cache.del('doctors:all')` immediately after saving to MongoDB.
19. **Why does `POST /api/v1/appointments` return `201` before `[REMINDER] done` logs?**
    Because `appointmentEmitter.emit('appointment-booked', ...)` dispatches an async listener containing a 2-second `setTimeout` without `await` blocking the Express controller response.
20. **Why is the `reminderListener` wrapped in `try/catch`?**
    Uncaught rejections inside an `EventEmitter` listener can crash the Node.js process; catching and logging ensures background SMS failures never take down the API server.
21. **What fails if this backend is scaled to 3 instances behind a load balancer?**
    In-memory `node-cache` diverges per instance, in-process `EventEmitter` events aren't shared across processes, and `findOne` + `create` slot-clash checks suffer race conditions across concurrent instances.
22. **Which Richardson Maturity Model level does this API satisfy and why?**
    Level 2, because it uses distinct resource URIs, semantic HTTP methods (`GET`, `POST`, `PATCH`), and proper status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without HATEOAS hypermedia links (Level 3).

---

## 11. Testing Results, Known Limitations & Incomplete Verification

### Verified in This Session
- **Backend & Frontend Dependencies**: `npm install` succeeded in both `backend/` and `frontend/`.
- **Backend Syntax**: `node --check` passed on all 20 backend `.js` files.
- **MongoDB Atlas Seeding**: `npm run seed` connected to `medislot` on Atlas and seeded 4 doctors plus `doctor@medislot.com` and `patient@medislot.com`.
- **Live End-to-End API Suite**:
  - `POST /api/v1/auth/login` (`200` for doctor & patient, `401` on wrong password).
  - `GET /api/v1/doctors` + `PATCH /api/v1/doctors/:id` cache timings: `X-Cache: MISS` avg `30.26 ms` (`36.66`, `27.25`, `26.87`), `X-Cache: HIT` avg `3.68 ms` (`2.21`, `5.05`, `3.78`).
  - `POST /api/v1/appointments` validation (`400` on invalid `doctorId`, past `date`, unavailable doctor), booking (`201` with server-computed 80% video fee `400` and non-blocking `111.06 ms` response), and double-booking clash (`409`).
  - `GET /api/v1/appointments/my` (`200` with populated `doctorId`).
  - `PATCH /api/v1/appointments/:id/status` (`400` on skipped transition, `200` on valid `booked -> checked-in`).
  - `PATCH /api/v1/appointments/:id/cancel` (`400` on non-`booked`, `200` on `booked`, and slot successfully re-booked after cancellation).
  - `GET /api/v1/does-not-exist` (`404` structured JSON without stack trace).
  - Server logs confirmed `[POST] [/api/v1/appointments] [201] [85.16 ms]` logged ~2 seconds before `[REMINDER] done`.
- **Frontend Production Build (`npm run build`)**:
  - Eager build (measured pre-lazy): `index-*.js` = `182.95 kB` (`58.91 kB` gzip).
  - Lazy build (final state): `index-*.js` = `181.68 kB` (`58.90 kB` gzip) and separate `DoctorPanel-*.js` = `2.61 kB` (`1.13 kB` gzip).

### Remaining Manual Exam Submission Tasks
- Run `npm start` (backend) and `npm run dev` (frontend) to capture the 7 required screenshots (UI `MyAppointmentsPage`, Postman `201` / `409` / `X-Cache`, Vite build + DevTools Slow 3G `DoctorPanel` chunk, backend `[REMINDER] done` console log, and Atlas `appointments` document) for `24CS060_SetB_Report.pdf`, then commit and push to GitHub.
