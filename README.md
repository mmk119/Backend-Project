# Hospital Management System API

A REST API for a hospital, built with Express, TypeScript and PostgreSQL on top of our Hospital Management System database. It manages patients, departments, doctors and their weekly schedules, appointments, medical records, prescriptions and hospital admissions, behind a login system with roles.

Digital Hub (UNRWA) Full Stack course, Express.js mini project. Team: Mohammad Kassem, Rana Hassan, Malak Al Rasis.

The repo has 2 folders: `backend/` is the Express API, and `frontend/` is the React app. Run every backend command inside `backend/`, and every frontend command inside `frontend/`.

## Features

- Full CRUD for every main entity, with pagination, search, filters and safe sorting
- Login with JWT in httpOnly cookies, refresh tokens with rotation, logout
- Role based access control (Admin, Receptionist, Doctor, Nurse, Pharmacist), plus "own records only" rules for doctors
- Validation of every body, `:id` and query with Zod, with clear 400 answers listing each bad field
- One central error handler: database errors become clear 400, 404 or 409 answers, unknown errors a safe 500
- Business rules guarded by the database: no double booking, no overlapping doctor shifts, one patient per bed, only medicines can be prescribed
- Rate limiting on login and register, and audit logs for every login and admission change
- Swagger page at `/api/docs`, a Postman collection, unit tests and integration tests

## Technologies

| Area | Tools |
| --- | --- |
| Runtime and language | Node.js 20 or newer, TypeScript (strict) |
| Web framework | Express 5 |
| Database | PostgreSQL 17 in Docker, `pg` with raw parameterized SQL |
| Validation | Zod |
| Authentication | `jsonwebtoken` (JWT), `bcryptjs`, `cookie-parser` |
| Security | `helmet`, `cors`, `express-rate-limit` |
| Documentation | Swagger (`swagger-ui-express`, OpenAPI 3) |
| Testing | `node:test` with `tsx`, Postman |

## Project structure

```text
backend/                    the Express API
  compose.yaml              PostgreSQL in Docker
  .env.example              the settings to copy into .env
  database/
    erd.dbml                the ERD (dbdiagram.io format)
    migrations/             the SQL that creates the tables (run in order)
    seeds/                  sample data and test accounts
  scripts/db-reset.ts       rebuilds the database from migrations and seeds
  postman/                  the Postman collection and the Local environment
  docs/                     notes on errors, validation, authentication, rate limiting, audit
  test/                     unit tests (*.test.ts) and integration tests (*.integration.ts)
  src/
    server.ts               checks the database, starts the server, stops it cleanly
    app.ts                  the Express app: security middlewares, routes, error handler
    routes.ts               mounts every module under /api
    config/env.ts           reads and checks .env
    db/                     the connection pool and transactions
    docs/                   the Swagger description, one file per module
    common/ errors/ middleware/ utils/   shared helpers
    modules/<module>/       5 files per module: schema, repository, service, controller, routes
frontend/                   the React app (details in frontend/README.md)
```

Each module follows the same layers: **routes** (URL, login and role) → **controller** (reads the request, sends the answer) → **service** (validation and business rules) → **repository** (the SQL).

## Setup

### Prerequisites

- Node.js 20 or newer
- Docker Desktop (running)
- Git

### 1. Get the code and install

```bash
git clone https://github.com/mmk119/Backend-Project.git
cd Backend-Project/backend
npm install
```

### 2. Create your `.env`

In the `backend` folder, copy `.env.example` to `.env` (on Windows: `copy .env.example .env`), then fill in the values:

| Setting | Example | Meaning |
| --- | --- | --- |
| `NODE_ENV` | `development` | `production` turns on secure cookies and hides error details |
| `PORT` | `3000` | The API port |
| `DB_HOST`, `DB_PORT` | `localhost`, `5432` | Where PostgreSQL listens (change the port if 5432 is taken on your computer) |
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | `hospital`, a password, `hospital_db` | The database login. Docker uses the same values |
| `JWT_SECRET` | a random text of at least 32 characters | Signs the login tokens |
| `JWT_EXPIRES_IN` | `15m` | How long an access token lasts |
| `REFRESH_TOKEN_EXPIRES_IN` | `7d` | How long a refresh token lasts |
| `BCRYPT_ROUNDS` | `10` | How slow password hashing is (8 to 14) |
| `CORS_ORIGIN` | `http://localhost:5173` | The frontend allowed to call the API with cookies (no `/` at the end) |

A good `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Every comment line in `.env` must start with `#`. Never commit `.env`.

## Database setup

Run these inside `backend/`:

```bash
docker compose up -d
npm run db:reset
```

- `docker compose up -d` starts PostgreSQL 17 in a container named `hospital-db`, with the user, password, database and port from your `.env`, on Lebanon time (`Asia/Beirut`).
- `npm run db:reset` deletes the database, creates it again, then runs every file in `database/migrations` and `database/seeds` in order. Run it again any time you want the original sample data back, and before a full Postman run.

If `db:reset` says `password authentication failed`, the container was created earlier with another password. Since it only holds sample data:

```bash
docker compose down -v
docker compose up -d
npm run db:reset
```

## Running

Inside `backend/`:

```bash
npm run dev
```

The API runs at `http://localhost:3000/api`, and restarts by itself when a file changes. Check it with `GET http://localhost:3000/api/health`.

For a production style run: `npm run build`, then `npm start`.

### Both at once

From the main folder, run `npm run setup` once (it installs the root, backend and frontend packages). After that, one command starts the database, the API and the React app together:

```bash
npm run dev
```

The API logs start with `[api]` and the React app logs with `[web]`. Ctrl + C stops both. `npm test` in the main folder runs the backend and the frontend tests.

### The frontend

Keep the backend running, and in a second terminal, inside `frontend/`:

```bash
npm install
npm run dev
```

Open `http://localhost:5173` and log in with a test account below. Vite sends every `/api/...` call to the backend on port 3000. The frontend commands and folders are in [frontend/README.md](frontend/README.md).

### Test accounts

Every seeded account uses the password **`Password123!`**.

| Email | Role | Linked to |
| --- | --- | --- |
| `admin@hospital.lb` | Admin | |
| `reception@hospital.lb` | Receptionist | |
| `pharmacy@hospital.lb` | Pharmacist | |
| `k.haddad@hospital.lb` | Doctor | Doctor 1, Karim Haddad (Cardiology) |
| `r.khalil@hospital.lb` | Doctor | Doctor 2 |
| `h.fares@hospital.lb` | Doctor | Doctor 5 |
| `r.hamdan@hospital.lb` | Nurse | Nurse 1 |
| `h.mrad@hospital.lb` | Nurse | Nurse 5 |

## Authentication

1. `POST /api/auth/login` with an email and a password. The password is compared with its **bcrypt hash**; the real password is never stored or returned.
2. On success, the server sets 2 cookies:
   - `access_token`: a **JWT** holding only the user id, signed with `JWT_SECRET`, valid **15 minutes**.
   - `refresh_token`: a random token valid **7 days**, sent only to `/api/auth`. The database keeps only its SHA-256 hash.
3. Both cookies are **httpOnly** (page scripts can't read them) and **SameSite=Strict** (other sites can't use them), and **secure** in production. The browser or Postman sends them with every request by itself.
4. On every protected route, `authenticate` checks the token and loads the user from the database (a deleted user gets 401, a disabled account 403). Then `authorize` checks the role (403 if not allowed).
5. `POST /api/auth/refresh` gives a new access token and a **new** refresh token. Each refresh token works once (rotation), so a stolen old one is refused.
6. `POST /api/auth/logout` revokes the refresh token and clears both cookies.
7. Rate limits per 15 minutes: 10 failed logins, 20 register calls, 60 refreshes. Above that, the answer is 429. The counts live in the server's memory, so restarting the server clears them.

There is no public sign up: the Admin creates staff accounts with `POST /api/auth/register`.

## API endpoints

All URLs start with `/api`. Every route except login, refresh and logout needs the login cookie. "Own" means a doctor only reaches records of their own appointments; other roles aren't limited.

Nurses, Suppliers, Rooms and Beds exist in the database and are used by other modules (Admissions uses Rooms and Beds), but they have no endpoints of their own. The Inventory has read only endpoints, so the Prescriptions page can pick a medicine. Our instructor confirmed we don't need CRUD endpoints for every table.

### Auth

| Method | Endpoint | Who | Description |
| --- | --- | --- | --- |
| POST | `/auth/login` | Anyone | Log in, sets the cookies |
| GET | `/auth/me` | Logged in | The logged in user |
| POST | `/auth/refresh` | With a refresh cookie | New tokens (rotation) |
| POST | `/auth/logout` | Anyone | Revoke and clear the cookies |
| POST | `/auth/register` | Admin | Create a staff account |

### Patients

| Method | Endpoint | Who | Description |
| --- | --- | --- | --- |
| GET | `/patients` | Admin, Receptionist, Doctor, Nurse | List (search, gender, sort, pages) |
| GET | `/patients/:id` | Admin, Receptionist, Doctor, Nurse | One patient |
| POST | `/patients` | Admin, Receptionist | Create |
| PUT | `/patients/:id` | Admin, Receptionist | Update (send only what changes) |
| DELETE | `/patients/:id` | Admin | Delete (only a patient with no history) |

### Departments

| Method | Endpoint | Who | Description |
| --- | --- | --- | --- |
| GET | `/departments` | Every role | List (search, sort, pages) |
| GET | `/departments/:id` | Every role | One department, with its head doctor |
| POST | `/departments` | Admin | Create (the head doctor is set later) |
| PUT | `/departments/:id` | Admin | Update, or set the head doctor |
| DELETE | `/departments/:id` | Admin | Delete (only one with no doctors, nurses or rooms) |

### Doctors

| Method | Endpoint | Who | Description |
| --- | --- | --- | --- |
| GET | `/doctors` | Every role | List (search, department, specialization, active, sort, pages) |
| GET | `/doctors/:id` | Every role | One doctor |
| POST | `/doctors` | Admin | Create |
| PUT | `/doctors/:id` | Admin | Update, or deactivate with `{ "isActive": false }` |
| DELETE | `/doctors/:id` | Admin | Delete a doctor added by mistake (one with history is deactivated instead) |

### Doctor schedules

| Method | Endpoint | Who | Description |
| --- | --- | --- | --- |
| GET | `/doctor-schedules` | Every role | List shifts (doctor, day, pages) |
| GET | `/doctor-schedules/:id` | Every role | One shift |
| POST | `/doctor-schedules` | Admin | Add a shift (shifts of one doctor on one day can't overlap) |
| PUT | `/doctor-schedules/:id` | Admin | Change a shift |
| DELETE | `/doctor-schedules/:id` | Admin | Remove a shift |

### Appointments

| Method | Endpoint | Who | Description |
| --- | --- | --- | --- |
| GET | `/appointments` | Admin, Receptionist, Nurse, Doctor (own) | List (status, doctor, patient, dates, sort, pages) |
| GET | `/appointments/:id` | Admin, Receptionist, Nurse, Doctor (own) | One appointment |
| POST | `/appointments` | Admin, Receptionist | Book (in the future, inside the doctor's shift, no double booking) |
| PUT | `/appointments/:id` | Admin, Receptionist, Doctor (own, status only) | Reschedule, cancel, or mark Completed or NoShow |
| DELETE | `/appointments/:id` | Admin | Delete (only for mistakes; to cancel, use PUT) |

### Medical records

| Method | Endpoint | Who | Description |
| --- | --- | --- | --- |
| GET | `/medical-records` | Admin, Nurse, Doctor (own) | List (patient, doctor, dates, search, sort, pages) |
| GET | `/medical-records/:id` | Admin, Nurse, Doctor (own) | One record |
| POST | `/medical-records` | Admin, Doctor (own) | Write the record of a **Completed** appointment (one per appointment) |
| PUT | `/medical-records/:id` | Admin, Doctor (own) | Update the diagnosis, treatment or notes |
| DELETE | `/medical-records/:id` | Admin | Delete (its prescriptions are deleted with it) |

### Prescriptions

| Method | Endpoint | Who | Description |
| --- | --- | --- | --- |
| GET | `/prescriptions` | Admin, Nurse, Pharmacist, Doctor (own) | List (record, item, doctor, pages) |
| GET | `/prescriptions/:id` | Admin, Nurse, Pharmacist, Doctor (own) | One prescription |
| POST | `/prescriptions` | Admin, Doctor (own) | Prescribe a medicine in a visit (only medicines, once per visit) |
| PUT | `/prescriptions/:id` | Admin, Doctor (own) | Change the medicine or how to take it |
| DELETE | `/prescriptions/:id` | Admin, Doctor (own) | Remove |

### Inventory

| Method | Endpoint | Who | Description |
| --- | --- | --- | --- |
| GET | `/inventory` | Admin, Doctor, Nurse, Pharmacist | List (category, search, sort by name, quantity or expiry date, pages) |
| GET | `/inventory/:id` | Admin, Doctor, Nurse, Pharmacist | One item |

### Admissions

| Method | Endpoint | Who | Description |
| --- | --- | --- | --- |
| GET | `/admissions/available-beds` | Admin, Receptionist, Nurse, Doctor | Free beds (room, department, pages) |
| GET | `/admissions` | Admin, Receptionist, Nurse, Doctor (own) | List (patient, doctor, bed, room, department, status, dates, search, sort, pages) |
| GET | `/admissions/:id` | Admin, Receptionist, Nurse, Doctor (own) | One admission |
| POST | `/admissions` | Admin, Receptionist, Doctor (own) | Admit a patient (one patient per bed, one stay per patient) |
| PUT | `/admissions/:id` | Admin, Doctor (own), Nurse | Transfer bed (not Nurse), change doctor (Admin only) or reason |
| POST | `/admissions/:id/discharge` | Admin, Doctor (own) | Discharge (the date is set by the server) |
| DELETE | `/admissions/:id` | Admin | Delete an active admission made by mistake |

### Other

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/health` | The API and the database are up |
| GET | `/docs` | The Swagger page |
| GET | `/docs.json` | The raw OpenAPI document |

## Lists: pagination, search and sorting

Every list takes `page` (default 1) and `limit` (default 10, max 100), and answers:

```json
{
  "data": [ ... ],
  "pagination": { "total": 42, "page": 1, "limit": 10, "totalPages": 5 }
}
```

Example: `GET /api/doctors?page=1&limit=10&departmentId=1&sort=fullName&order=asc`. Sort columns come from a fixed list per module, and unknown query parameters are refused with 400.

## Errors

Every error has the same shape:

```json
{
  "error": "Validation failed.",
  "details": [{ "field": "dob", "message": "Date of birth cannot be in the future." }]
}
```

| Status | Meaning |
| --- | --- |
| 400 | The request is wrong: bad JSON, missing or invalid fields, unknown fields, bad `:id` |
| 401 | Not logged in, or the token is invalid or expired |
| 403 | Logged in, but this role (or this doctor) isn't allowed |
| 404 | Not found, or a linked record doesn't exist |
| 409 | The request is fine but the data says no: duplicate, double booking, overlap, in use, finished |
| 413 | The body is over 10 kb |
| 429 | Too many login, register or refresh attempts |
| 500 | Unexpected error: the user sees a safe message, the details go to the server log |

Every answer has an `X-Request-ID` header that also appears in the logs.

## Testing

Inside `backend/`:

```bash
npm run typecheck           # TypeScript checks
npm test                    # unit tests, no database needed
npm run test:integration    # integration tests, needs the database (run npm run db:reset first)
npm run test:all            # all of the above
```

### Postman

1. In Postman, import `backend/postman/hospital-api.postman_collection.json` and `backend/postman/local.postman_environment.json` (Ctrl + O).
2. Select the **Local** environment at the top right.
3. Run `npm run db:reset`, then restart `npm run dev` (this also clears the rate limit counts).
4. Run the whole collection. Every request checks its status code, and the run must show 0 failed.

The collection logs in with the seeded accounts by itself. Some requests create data (like a new staff account), so always reset the database before a full run.

### Swagger

Open `http://localhost:3000/api/docs`. Run **POST /auth/login** with `admin@hospital.lb` and `Password123!` first; the browser keeps the cookie for the protected routes.

## Team

| Member | Parts |
| --- | --- |
| Mohammad Kassem | Project setup and core, database setup, Patients, Appointments, roles on his routes, Swagger setup |
| Rana Hassan | Error handling and validation, authentication and refresh tokens, rate limiting and audit logs, Admissions |
| Malak Al Rasis | Departments, Doctors, Doctor Schedules, Medical Records, Prescriptions, README |
