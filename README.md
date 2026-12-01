# TableTurn — Full-Stack Restaurant Discovery & Smart Reservation Platform

TableTurn is a multi-tenant restaurant discovery and table reservation mobile application built with **Flutter (Riverpod + GoRouter)** and backed by a **Node.js, Express, and MongoDB** REST API deployed on **Vercel**. It features JWT authentication, SMTP-backed email OTP verification and password resets, Google OAuth 2.0 ID token verification, role-based access control (Customer, Restaurant Manager, Administrator), atomic double-booking prevention, verifiable QR dining passes, and nationwide venue discovery across Bangladesh.

---

## 🏛️ System Architecture

```mermaid
flowchart TD
    subgraph Client["Flutter Mobile Client (Android, iOS & Web)"]
        UI[Custom Screens & Widgets]
        Riverpod[Riverpod State Providers]
        Router[GoRouter with Role Guards]
        ApiService[ApiService HTTP Client + JWT Interceptor]
        Storage[SharedPreferences Session Cache]
    end

    subgraph Backend["Node.js / Express Backend (Vercel / Local)"]
        AuthMid[Auth & Role Guard Middleware]
        Controllers[Auth, Restaurant, Table, Reservation, Menu, Review, User, Notification Controllers]
        EmailSvc[Nodemailer SMTP Email Service]
        Mongoose[Mongoose ODM with Serverless Connection Reuse & Compound Indexes]
    end

    subgraph DataStore["Persistence & External Services"]
        MongoAtlas[(MongoDB Atlas / Local Community Server)]
        GoogleAuth[Google OAuth 2.0 API]
        SMTP[SMTP Provider e.g. Gmail]
    end

    UI --> Riverpod
    Riverpod --> ApiService
    Router --> Storage
    ApiService -->|Bearer JWT| AuthMid
    AuthMid --> Controllers
    Controllers --> Mongoose
    Controllers --> EmailSvc
    Mongoose --> MongoAtlas
    Controllers -->|Token Verify| GoogleAuth
    EmailSvc --> SMTP
```

---

## 👥 User Roles & Security Matrix

| Role | Access Level | Primary Capabilities | Guard Enforcement |
| :--- | :--- | :--- | :--- |
| **Customer** | Client Consumer | Browse restaurants, live search & division filter, view categorized menus and reviews, select available dining tables, book reservations, view QR passes, cancel reservations, manage favorites & notifications. | Cannot access `/manager*` or `/admin*`. Scoped to own reservations & favorites. |
| **Manager** | Venue Host | Access Manager Dashboard, manage assigned restaurant only (`managedRestaurantId`), cycle table availability, view incoming bookings, update booking status, scan and verify customer QR passes. | Tenant isolation: `403 Forbidden` on foreign restaurant tables, bookings, or QR passes. |
| **Admin** | Platform Operator | Global oversight, manage registered customers & managers, inspect nationwide partner restaurants, audit platform reservations, view system telemetry. | Enforced by backend allowlist (`ADMIN_EMAIL`) and signed JWT role claims. Cannot be self-assigned. |

---

## 🌐 Backend API Modules

Mounted in `backend/server.js`:

- `/api/health` — Service health check
- `/api/auth` — Registration, login, Google OAuth, OTP email send/verify, forgot/reset password, `/me`, token refresh
- `/api/restaurants` — Restaurant discovery, filtering, details, and management
- `/api/tables` — Table listing, availability status, and capacity checks
- `/api/reservations` — Booking creation with conflict checks, cancellation, QR verification, status updates
- `/api/menu` — Categorized restaurant menu endpoints
- `/api/users` — User profile, favorites, and admin user management
- `/api/notifications` — In-app booking alerts and read state

---

## 🚀 Getting Started

### 1. Prerequisites
- **Flutter SDK** with **Dart `^3.13.7`** (see `pubspec.yaml`)
- **Node.js** v18.0.0 or higher
- **MongoDB**: Local MongoDB Community Server (`127.0.0.1:27017`) or a MongoDB Atlas cluster URI

---

### 2. Backend Setup (Local)

1. Navigate to the `backend/` directory and install dependencies:
   ```bash
   cd backend
   npm install
   ```

2. Create `backend/.env` (based on `backend/.env.example`) with your own credentials—never commit `.env` or real secrets to Git:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGO_URI=mongodb://127.0.0.1:27017/tableturn
   JWT_SECRET=your_strong_jwt_secret
   JWT_EXPIRES_IN=7d
   GOOGLE_CLIENT_ID=your-google-oauth-client-id.apps.googleusercontent.com
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=465
   SMTP_SECURE=true
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-google-app-password
   EMAIL_FROM=TableTurn <your-email@gmail.com>
   ADMIN_EMAIL=admin@tableturn.app
   ```

3. Seed the database with sample venues, tables, menus, and users:
   ```bash
   npm run seed
   ```

4. Start the backend API server:
   ```bash
   npm run dev
   # Or standard start:
   npm start
   ```
   The backend runs on `http://localhost:5000` (use `http://10.0.2.2:5000/api` from the Android Emulator).

---

### 3. Deploying the Backend to Vercel

1. Import this Git repository into Vercel and set the project's **Root Directory** to `backend`.
2. Add the backend environment variables in Vercel Project Settings:
   - `MONGO_URI` (MongoDB Atlas connection string — required in production)
   - `JWT_SECRET` and `JWT_EXPIRES_IN`
   - `ADMIN_EMAIL` and `GOOGLE_CLIENT_ID` (if used)
   - SMTP variables for OTP & password-reset emails: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM` (for Gmail, enable 2-Step Verification and use a Google App Password matching `EMAIL_FROM`)
3. Deploy the project. Vercel detects the Express app exported from `backend/server.js`; `backend/config/db.js` connects to MongoDB on requests and reuses the existing connection across warm serverless invocations.
4. Verify the deployment at `https://<your-vercel-domain>/api/health`.

---

### 4. Pre-Seeded Accounts (`backend/seed/seeder.js`)

| Role | Email Address | Phone | Password | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **System Admin** | `admin@tableturn.app` | `+8801900000000` | `adminpassword123` | Authoritative platform administrator. |
| **Restaurant Manager** | `manager@theforestlounge.com` | `+8801711223344` | `managerpassword123` | Assigned to *The Forest Lounge* (Gulshan-2, Dhaka). |
| **Customer** | `raiyan@tableturn.app` | `+8801571284636` | `customerpassword123` | Default customer with sample bookings & favorites. |
| **Guest Customer** | `tasmia@tableturn.app` | `+8801711998877` | `dinerpassword123` | Secondary diner account. |

> **Note:** Running `npm run seed` clears and re-seeds the collections above.

---

### 5. Running the Flutter Application

1. From the repository root, install dependencies:
   ```bash
   flutter pub get
   ```

2. Run static analysis and tests:
   ```bash
   flutter analyze
   flutter test
   ```

3. Run the app:
   ```bash
   # Uses default production Vercel API (https://table-turn-mobile.vercel.app/api)
   flutter run -d android

   # Or point to local backend on Android Emulator
   flutter run -d android --dart-define=API_BASE_URL=http://10.0.2.2:5000/api

   # Desktop / Web with local backend
   flutter run -d chrome --dart-define=API_BASE_URL=http://localhost:5000/api
   ```

> **API URL Configuration:** `ApiService.baseUrl` in `lib/core/services/api_service.dart` defaults to `https://table-turn-mobile.vercel.app/api` and can be overridden at build/run time via `--dart-define=API_BASE_URL=...`. Database and SMTP credentials belong strictly in the backend environment, never in the Flutter app.

---

## 🔒 Security Architecture Highlights

1. **Zero-Trust Role-Based Access Control (RBAC):**
   - Self-registered accounts are always assigned `customer` unless their email matches `ADMIN_EMAIL` on the backend.
   - GoRouter and backend JWT middleware enforce route and resource boundaries across Customer, Manager, and Admin roles.
2. **Atomic Double-Booking Prevention:**
   - Backend checks for overlapping reservations for the same table, time slot, and date, returning `409 Conflict` on collisions, backed by MongoDB compound indexing.
3. **Verifiable Digital QR Dining Passes:**
   - Confirmed reservations generate a pass token in the format `TT-2026-XXXXXX:REST_ID:TABLE_ID:USER_ID:TIMESTAMP`.
   - Managers scanning passes are restricted to their `managedRestaurantId`; cross-restaurant scans return `403 Forbidden`.
4. **SMTP OTP & Password Reset + Google OAuth 2.0:**
   - Email verification codes (10-minute expiry) and password-reset codes (15-minute expiry) are delivered via Nodemailer (`backend/services/emailService.js`).
   - Google Sign-In ID tokens are verified server-side via `google-auth-library`.

---

## 🧪 Testing Suite

- **Backend Tests (`backend/`):**
  ```bash
  # Run authentication test suite (node test/auth.test.js)
  npm test

  # Run full backend integration test suite
  node test/backend.test.js

  # Run live auth verification script against a running server
  node test/auth_live_verification.js
  ```

- **Flutter Tests (`test/`):**
  ```bash
  flutter test
  ```
  Covers:
  - `test/widget_test.dart`
  - `test/interaction_test.dart`
  - `test/milestone_1_features_test.dart`
  - `test/security_and_phase1_test.dart`
  - `test/phase5_phase7_integration_test.dart`

---

## 📱 Android App Icon & Release Build

1. **Launcher Icon:** Configured with custom TableTurn adaptive (`android/app/src/main/res/mipmap-anydpi-v26/`) and legacy (`mipmap-*/ic_launcher.png`) launcher icons derived from `assets/images/logo.png` on a `#FAF7F1` background.
2. **Gradle / SDK Setup:** Configured in `android/app/build.gradle.kts` with Java 17 (`JavaVersion.VERSION_17`) and Kotlin JVM target 17.
3. **Build Release APK / App Bundle:**
   ```bash
   # Release APK pointing to the deployed Vercel backend
   flutter build apk --release --dart-define=API_BASE_URL=https://table-turn-mobile.vercel.app/api

   # On Windows, if the project drive (e.g. D:\) differs from the Pub cache drive (C:\),
   # disable Kotlin incremental compilation to avoid cross-drive path errors:
   flutter build apk --release --dart-define=API_BASE_URL=https://table-turn-mobile.vercel.app/api -P kotlin.incremental=false

   # Play Store App Bundle (.aab)
   flutter build appbundle --release --dart-define=API_BASE_URL=https://table-turn-mobile.vercel.app/api
   ```
   Output APK path: `build/app/outputs/flutter-apk/app-release.apk`.
