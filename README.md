# DEGO Mobility Ecosystem — MVP

Authoritative, full-stack ride-hailing vertical slice uniting Customer, Driver, and Operations interfaces powered by a single authoritative TypeScript backend.

---

## 🏗️ Architecture & Technology Stack

- **Backend**: Node.js + Express + TypeScript (Modular Monolith)
- **Database**: MongoDB with Mongoose ODM (GeoJSON 2dsphere indexing)
- **Real-Time Stream**: Socket.IO (room-based dispatch, GPS tracking, and operations stream)
- **Authentication & Security**: Stateless JWT (Access + Refresh tokens), bcrypt password hashing, RBAC middleware
- **Operations Web**: Next.js 16 (Turbopack), React 19, Tailwind CSS, Lucide Icons
- **Mobile Apps**: React Native + Expo (unified Customer & Driver interface)
- **Infrastructure**: Docker, Docker Compose, Nginx reverse proxy

### Domain Services

The existing `backend/` remains the ride-share service and authentication
authority. Independent Node.js/TypeScript services for Movers, Shopping, Car
Rentals, and Delivery are under [`services/`](services/README.md). Each has
its own process, Docker image, and MongoDB database name.
Service APIs are routed through Nginx under `/api/v1/{service}`. See the
[domain services guide](services/README.md) for local and Docker instructions.

---

## 🚀 Quick Start & Development

### 1. Authoritative Backend

```bash
cd backend
npm install
npm test          # Run Jest unit and E2E lifecycle test suites
npm run seed      # Seed initial pricing rules, admin, demo customer & driver
npm run dev       # Start dev server on http://localhost:5000
```

### 2. Operations Web Dashboard

```bash
cd ops-web
npm install
npm run dev       # Start Next.js Operations Console on http://localhost:3000
```

### 3. Mobile Apps (Expo)

```bash
cd mobile
npm install
npx expo run:android   # Build/install the native development client (first run or after native dependency changes)
npx expo start --dev-client --clear
```

The mobile project uses native Expo modules and a custom development client.
Rebuild and reinstall that client whenever native dependencies or app plugins
change; a JavaScript reload cannot add native modules to an already-installed
app. For iOS, run `npx expo run:ios` on macOS, or create/install the EAS
development build with `eas build --profile development --platform ios`.

Customer and driver maps use Leaflet in a WebView with OpenStreetMap tiles, so
they do not require a Google Maps API key. Map tiles and the Leaflet assets
require an internet connection. Keep visible OpenStreetMap attribution and
identify the app in map requests. The WebView uses its normal cache behavior;
do not disable tile caching. Follow the public tile server's usage policy; it
is not an offline map service or a guaranteed production tile provider.

---

## 🧪 Automated Testing

Run the full end-to-end integration and lifecycle tests:

```bash
cd backend
npm test
```

### Verified E2E Flow:
1. **Registration & Auth**: Customer, Driver, and Admin users registered with JWT tokens.
2. **Driver Availability**: Driver sets `ONLINE` and reports GPS coordinates.
3. **Fare Estimation**: Pricing engine calculates dynamic estimates for categories (`STANDARD`, `COMFORT`, `PREMIUM`, `XL`).
4. **Booking & Dispatch**: Customer requests ride; dispatch engine matches nearest eligible candidate and offers ride.
5. **Driver Acceptance & Race-Condition Lock**: Driver accepts; duplicate acceptances are atomically rejected.
6. **Execution & Live Breadcrumbs**: Driver marks arrived, starts trip, and streams GPS updates.
7. **Completion & Settlement**: Final fare calculated, cash payment recorded (duplicate payment prevented).
8. **Feedback**: Customer submits 1-5 star rating; driver score updated.
9. **Operations Oversight**: Admin monitors active metrics, completed trips, and revenue KPIs.

## Driver onboarding and Operations access

Public registration supports customer and driver accounts only. A newly
registered driver remains pending and cannot go online or receive dispatch
offers until Operations reviews and approves the application and an active
vehicle is assigned.

The mobile driver onboarding flow collects identity and contact details,
address, driving-licence information, and vehicle details. Drivers must upload
a profile photo, vehicle photo, identity document, driving licence, and vehicle
registration/vignette; insurance is optional. Drivers can save a draft, submit
it for review, and correct and resubmit a rejected application. Uploaded files
are private: authenticated, authorized requests are required to view them.

Operations permissions are enforced by the backend, not just hidden in the
web UI:

| Role | Default access |
| --- | --- |
| `SYSTEM_OWNER`, `ADMIN` | All operations |
| `OPERATIONS` | View operations, verify drivers, dispatch, manage fleet and users |
| `DISPATCHER` | View operations and dispatch |
| `AGENT`, `VIEWER` | Read-only operations |
| `CUSTOMER`, `DRIVER` | No Operations permissions |

An authorized administrator can manage accounts and fleet records in the
Operations console. Grant staff roles only to trusted team members; the public
registration endpoint rejects staff and administrator roles. The console
provides the onboarding review queue, dashboard, users, drivers, vehicles,
dispatch, and trip views according to the signed-in user's permissions.

## Account recovery, deletion, and email

Customer and driver registration requires email verification. Password recovery
and account deletion use short-lived, single-use email codes. Login 2FA is not
enabled. Customers and drivers can request deletion in the mobile Account
screen; the public deletion-request page is available at
`/delete-account` in the Operations web deployment. The public privacy policy
is available at `/privacy-policy`. Set the public deletion-page URL in the
Google Play Console Data safety account-deletion section, and configure
`NEXT_PUBLIC_API_URL` in the Operations web deployment to point to the public
backend API.
Account verification, password reset, and deletion codes are emailed; successful
password changes and account deletions also trigger a security notification.
Trip and payment event emails are not included yet.

Deletion is blocked while the account has an active ride, rental, moving, or
delivery request. Once eligible, personal account details, saved contacts,
driver identity uploads, and precise trip locations are removed or anonymized.
Financial, safety, and operational records may be retained in anonymized form
where required. Review the published privacy policy against actual retention
periods, service providers, and applicable legal obligations before release.

Configure email delivery **on the backend only**. Never put credentials or the
Mailtrap API token in the mobile app or `mobile/.env`. Mailtrap Email Sending is
the default; verify your sending domain and configure its DNS authentication
records before sending production email. Copy `backend/.env.example` to the
backend's environment configuration and set:

```env
EMAIL_PROVIDER=mailtrap
MAILTRAP_API_TOKEN=your-mailtrap-api-token
EMAIL_FROM=verified-sender@your-domain.com
EMAIL_FROM_NAME=DEGO Mobility
EMAIL_VERIFICATION_URL=https://your-web-domain/verify-email
```

`EMAIL_VERIFICATION_URL` is optional. Set it to the deployed web app's
`/verify-email` page to include a direct verification link in account-code
emails; otherwise, the email points to the DEGO app listing.

To use Gmail SMTP instead, set `EMAIL_PROVIDER=smtp` and configure
`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_APP_PASSWORD`, and
`EMAIL_FROM`. For Gmail, use a Google App Password and use a sender address
authorized for that account.

In Docker Compose, provide these as deployment secrets/environment variables.
Leave them out of source control and build-time mobile configuration.

## Mobile appearance and language

The mobile app provides light/dark appearance and English, French, and
Kiswahili preferences. English and the existing dark appearance are the
defaults; selections are saved on the device and available from the sign-in
screen, the customer Account tab, and the driver header. Mobile labels,
messages, dates, times, and number formatting follow the selected language.

Uploads use local disk storage by default (`UPLOAD_DIR`, defaulting to
`backend/uploads`). Docker Compose sets this to `/app/uploads` and persists it
in the named `driver-uploads` volume. Back up this volume with the database;
for multi-instance production deployments, use shared persistent object storage
instead of instance-local storage.

---

## 🐳 Docker Deployment

To launch the full production stack using Docker Compose:

```bash
cd docker
docker-compose up -d --build
```
Services exposed:
- `http://localhost/` -> Nginx Reverse Proxy
- `http://localhost/health` -> API Healthcheck
- `http://localhost/api/v1` -> Authoritative REST API
- `http://localhost/socket.io/` -> Real-Time WebSocket Engine
