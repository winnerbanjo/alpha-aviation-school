# Alpha Aviation Server

Professional Node.js Express backend with MongoDB, JWT authentication, and payment logging.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file in the server root with the following variables:
```
MONGODB_URI=mongodb://localhost:27017/alpha-aviation
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
MODE=development
PORT=5000
RESEND_API_KEY=re_...
ZOHO_USER=support@aslaviationschool.co
ZOHO_PASS=your-zoho-password
CLIENT_URL=https://www.aslaviationschool.co
CERTIFICATE_SIGNING_SECRET=a-long-random-secret-used-only-for-certificates
ADMIN_EMAIL=admissions-inbox@example.com
CONTACT_EMAIL=enquiries-inbox@example.com
```

`ADMIN_EMAIL` receives new-enrolment alerts and `CONTACT_EMAIL` receives contact-form enquiries (it falls back to `ADMIN_EMAIL`). Both default to info@alphasteplinksaviationschool.com, which is not the info@aslaviationschool.co address the website publishes, so set them to the inbox the admissions team actually reads.

`CLIENT_URL` is the public site address; certificate QR codes and emails link to `${CLIENT_URL}/verify/<code>`, so it must be the production domain in production.
`CERTIFICATE_SIGNING_SECRET` signs every issued certificate so edits made outside the app are detected. Set it once and never rotate it without re-signing existing certificates; if it is missing the server falls back to `JWT_SECRET` (and logs a warning), which would tie certificate validity to that secret.

`RESEND_API_KEY` is the preferred mail transport. `ZOHO_USER` and `ZOHO_PASS` stay in place as a fallback and for the sender identity.
Set `MODE=development` if you want student registration to go through the email OTP flow. Set `MODE=production` if you want direct enrollment without the enrollment OTP step. If `MODE` is omitted, the server defaults to `production`.

3. Start the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## Maintenance scripts

Run these from the `server/` folder. They read `MONGODB_URI` from `server/.env` (or the environment) and act on whatever database it points at, so check it before running anything that writes. No script contains credentials: emails and passwords come from flags or environment variables, and passwords are never printed.

### Create or reset an admin (`scripts/createAdmin.js`)

Put the password in an environment variable rather than on the command line, so it stays out of shell history.

PowerShell:
```powershell
$env:CREATE_ADMIN_PASSWORD = Read-Host "Admin password"
node scripts/createAdmin.js --email admin@example.com --first-name Jane --last-name Doe
Remove-Item Env:CREATE_ADMIN_PASSWORD
```

bash:
```bash
read -rs -p "Admin password: " CREATE_ADMIN_PASSWORD; export CREATE_ADMIN_PASSWORD; echo
node scripts/createAdmin.js --email admin@example.com --first-name Jane --last-name Doe
unset CREATE_ADMIN_PASSWORD
```

| Flag | Environment variable | Notes |
| --- | --- | --- |
| `--email` | `CREATE_ADMIN_EMAIL` | Required |
| `--password` | `CREATE_ADMIN_PASSWORD` | Required, at least 12 characters. Prefer the variable |
| `--first-name` | `CREATE_ADMIN_FIRST_NAME` | Required |
| `--last-name` | `CREATE_ADMIN_LAST_NAME` | Optional |
| `--level` | `CREATE_ADMIN_LEVEL` | `super` (default) or `standard` |
| `--update` | | Reset the password, name and level of an existing admin |

These are deliberately not `ADMIN_EMAIL`, which is the enrolment-alert inbox.

The script never deletes accounts. If the email already belongs to an admin it stops without changing anything unless you pass `--update`; if it belongs to a student or agent it always refuses. Use `--update` to rotate an admin's password.

### Check an account (`scripts/checkAdmin.js`)

```bash
node scripts/checkAdmin.js --email admin@example.com
```

Prints the account's role, name and whether it has a password set (never the password). The email can also come from `CHECK_ADMIN_EMAIL`. Exits with code 1 when there is no admin with that email.

### Seed a local database (`scripts/seed.js`)

**Deletes every user** in the target database, then creates `admin@alpha.com` and `student1@alpha.com` … `student5@alpha.com`, all with the password in `SEED_PASSWORD` (at least 8 characters). It refuses to run without `--confirm-wipe` and always refuses when `NODE_ENV=production`. Only point it at a local or throwaway database.

```bash
SEED_PASSWORD='choose-a-local-password' node scripts/seed.js --confirm-wipe
```

### Read-only and migration scripts

- `scripts/checkUsers.js` lists every admin and student.
- `scripts/checkStudents.js` lists students and flags invalid `status` values.
- `scripts/migrateStatus.js` rewrites old student `status` values to the current set (writes to the database).

## Project Structure

```
server/
├── models/
│   ├── User.js          # User model (Student/Admin roles)
│   └── Payment.js       # Payment model (linked to User)
├── controllers/
│   ├── authController.js    # Authentication logic (register, login, profile)
│   └── paymentController.js # Payment logging logic
├── routes/
│   ├── authRoutes.js        # Authentication routes
│   └── paymentRoutes.js     # Payment routes
├── middleware/
│   ├── authMiddleware.js    # JWT authentication middleware
│   └── errorHandler.js      # Global error handling
├── server.js            # Main server entry point
└── package.json
```

## API Endpoints

### Authentication (`/api/auth`)
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get current user profile (protected)

### Payments (`/api/payments`)
- `POST /api/payments` - Create payment record (protected)
- `GET /api/payments` - Get all user payments (protected)
- `GET /api/payments/:id` - Get payment by ID (protected)
- `PATCH /api/payments/:id/status` - Update payment status (protected)

### Health Check
- `GET /api/health` - Server health check

## Authentication

Protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

## Models

### User
- `email` (String, unique, required)
- `password` (String, required, min 6 chars, hashed)
- `role` (String, enum: ['Student', 'Admin'], default: 'Student')
- `firstName` (String)
- `lastName` (String)
- `timestamps` (createdAt, updatedAt)

### Payment
- `user` (ObjectId, ref: User, required)
- `amount` (Number, required, min: 0)
- `status` (String, enum: ['Pending', 'Completed', 'Failed', 'Refunded'], default: 'Pending')
- `description` (String)
- `paymentMethod` (String)
- `timestamps` (createdAt, updatedAt)

## Certificates

Admins issue verifiable certificates from **Admin → Certificates**. Each certificate gets:

- a registry number (`ASL-CRT-YYYY-NNNNN`, sequential per year, allocated atomically),
- a 12-character verification code (Crockford base32, 60 bits) encoded in the QR code,
- an HMAC-SHA256 signature over the printed fields (see `CERTIFICATE_SIGNING_SECRET`),
- an audit trail (issued, emailed, downloaded, revoked, reinstated, replaced).

The certificate artwork and PDF/PNG files are rendered in the browser from the stored record, so the server stores data only.

### Admin endpoints (`/api/admin/certificates`, admin JWT required)
- `GET /` — registry list (`search`, `status`, `type`, `programme`, `from`, `to`, `sort`, `page`, `limit`)
- `GET /stats` — totals, verification/download counts, six-month issuance series
- `GET /export` — CSV of the filtered registry
- `POST /` — issue one certificate. Send an `Idempotency-Key` header; returns `409 DUPLICATE` when the recipient already holds an active certificate of the same type for one of the programmes (resend with `confirmDuplicate: true` to override)
- `POST /bulk` — issue up to 250 rows; invalid rows and existing holders are skipped and reported per row
- `GET /:id` — full record with audit trail
- `POST /:id/revoke`, `POST /:id/reinstate` — require a `reason`
- `POST /:id/reissue` — corrected replacement; the original is marked superseded and its QR points to the replacement
- `POST /:id/send` — (re)send the certificate email, optionally correcting the address
- `POST /:id/events` — record a download (`{ type: "downloaded", format: "pdf" | "png" }`)

### Public endpoints (`/api/certificates`, rate limited)
- `GET /verify/:code` — `valid`, `revoked`, `superseded`, `integrity_failed` or 404 `not_found`. Never returns email, student link or revocation reason
- `POST /lookup` — `{ serial, surname }`; responds identically for an unknown ID and a wrong surname

### Student endpoint
- `GET /api/student/certificates` — the signed-in student's active and revoked certificates
