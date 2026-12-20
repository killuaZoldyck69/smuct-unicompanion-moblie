# SMUCT UniCompanion (Mobile)

Expo / React Native client for Shanto-Mariam University of Creative Technology (SMUCT). It handles day-to-day academic tools, campus utilities, and moderation workflows for students, faculty/CRs, and admins against the [SMUCT UniCompanion API](https://github.com/killuaZoldyck69/smuct-unicompanion-api).

## What it covers

Access and screens depend on the signed-in account's role:

- **Students:** Join Course Hubs by code, read stream announcements, submit coursework, open lecture materials, post reviews, check weekly class routines and exam timetables, calculate CGPA, browse the academic calendar, bus schedules, noticeboard, campus events, faculty and alumni directories, Campus Hub (forum, lost & found, marketplace, memes), Blood Aid, field bookings, complaints, and push notifications.
- **Faculty & CRs:** Create and manage Course Hubs, post announcements and class notices, attach materials and assignments (with Google Drive links), review and grade student submissions, manage reviews, and moderate hub activity.
- **Admins:** Manage users and faculty accounts, restrict accounts, oversee Course Hubs and Campus Hubs, moderate complaints, blood requests, and forum reports, edit academic calendars, bus routes, notices, events, and alumni records, approve field bookings, and inspect the system monitor.

## Stack

- Expo (`~57`), React Native (`0.86`), React `19`, TypeScript
- Expo Router (file-based routes under `src/app`)
- TanStack React Query and Axios
- Better Auth (`@better-auth/expo`) with `expo-secure-store` for native sessions
- Expo Notifications (FCM via `google-services.json`)
- Cloudinary image uploads (proxied through the API) and Google Drive OAuth relay for hub attachments
- Bricolage Grotesque and Onest via `@expo-google-fonts`

## Local setup

You will need Node.js 20+, npm, and a running instance of the backend API.

```bash
git clone https://github.com/killuaZoldyck69/smuct-unicompanion-moblie.git
cd smuct-unicompanion-moblie
npm install
cp .env.example .env
```

Set `EXPO_PUBLIC_API_BASE_URL` in `.env`:

```env
EXPO_PUBLIC_API_BASE_URL=http://192.168.x.x:5000
```

If you are running on a physical phone, `localhost` points to the phone itself — use your machine's LAN IP (or a deployed HTTPS URL). Never put secrets in `EXPO_PUBLIC_*` variables; Expo bundles them into the client JS.

Start the dev server:

```bash
npm start
```

From there, press `a` for Android emulator, `i` for iOS simulator, `w` for web, or scan the QR code in Expo Go.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Starts the Expo dev server |
| `npm run android` | Starts Expo and opens Android |
| `npm run ios` | Starts Expo and opens iOS |
| `npm run web` | Starts Expo web |
| `npm run typecheck` | Runs `tsc --noEmit` |
| `npm run lint` | Runs ESLint across JS/TS files |
| `npm test` | Runs all 41 `node:test` audit/unit suites in `tests/` |

## Building Android APKs (EAS)

Build profiles live in `eas.json`:

- `development` — internal dev client build
- `preview` — internal Android APK pointing at the hosted Render API
- `production` — production build with `autoIncrement: true`

```bash
eas build --platform android --profile preview
```

A few things to keep in mind:

- `eas.json` sets `"appVersionSource": "remote"`. Changing `versionCode` in `app.json` alone will not change what EAS uses for `preview` builds; update the remote counter with `eas build:version:set --platform android --profile preview` when bumping.
- `google-services.json` is referenced by `app.json` and is required for FCM push notifications in native builds.

## Project layout

```text
src/
├── app/            # Expo Router routes: (auth), (tabs), hub/, campus-hub/, blood/, admin/, oauth/
├── screens/        # Screen implementations grouped by feature
├── features/       # React Query hooks, types, and pure logic modules
├── services/       # Axios client, Better Auth client, SecureStore, push token & API modules
├── hooks/          # Shared hooks (current user, network status, clock, weather, Drive)
├── components/     # Shared UI components (header bell, Lottie wrapper, toasts, modals)
├── data/           # Static program/academic lookup data
├── theme/          # Color tokens, layout shadows, and typography lock
├── types/          # Shared TypeScript definitions
└── utils/          # Date, ordinal, exam schedule, and password helpers
tests/              # node:test unit and source-guard suites (*.test.mjs)
```

## Notes and caveats

- **Android Expo Go push limit:** Remote push notifications do not work in Expo Go on Android (SDK 53+). `src/services/notifications-runtime.ts` detects Expo Go and skips loading `expo-notifications` there. Use a `development` or `preview` build to test push notifications.
- **Cold-start timeouts:** Course Hub, calendar, bus, notice, and notification calls use a 45-second timeout to tolerate free-tier Render cold starts.
- **Fixed font scale:** `src/theme/typography.ts` locks `allowFontScaling: false` and `maxFontSizeMultiplier: 1` globally so card layouts stay predictable across Android system text-size presets.
- **Google Drive attachments:** Uploading files from Course Hubs depends on the backend having Google OAuth credentials configured and matching redirect URIs.
- **Web vs. native auth:** Web relies strictly on HttpOnly cookies (`withCredentials: true`). Native uses `@better-auth/expo` cookies plus a Bearer token backed by `expo-secure-store`.

## License

MIT. See [LICENSE](LICENSE).
