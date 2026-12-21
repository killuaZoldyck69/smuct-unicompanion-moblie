<img src="./src/assets/icon.png" width="56" height="56" alt="SMUCT UniCompanion app icon" />

# SMUCT UniCompanion (Mobile)

Expo / React Native client for Shanto-Mariam University of Creative Technology (SMUCT). It handles day-to-day academic tools, campus utilities, and moderation workflows for students, faculty/CRs, and admins against the [SMUCT UniCompanion API](https://github.com/killuaZoldyck69/smuct-unicompanion-api).

## Download

<img src="https://cdn.simpleicons.org/android" width="16" height="16" alt="Android" /> Get the latest Android APK from [GitHub Releases](https://github.com/killuaZoldyck69/smuct-unicompanion-moblie/releases/latest).

## What it covers

Access and screens depend on the signed-in account's role:

- **Students:** Join Course Hubs by code, read stream announcements, submit coursework, open lecture materials, post reviews, check weekly class routines and exam timetables, calculate CGPA, browse the academic calendar, bus schedules, noticeboard, campus events, faculty and alumni directories, Campus Hub (forum, lost & found, marketplace, memes), Blood Aid, field bookings, complaints, and push notifications.
- **Faculty & CRs:** Create and manage Course Hubs, post announcements and class notices, attach materials and assignments (with Google Drive links), review and grade student submissions, manage reviews, and moderate hub activity.
- **Admins:** Manage users and faculty accounts, restrict accounts, oversee Course Hubs and Campus Hubs, moderate complaints, blood requests, and forum reports, edit academic calendars, bus routes, notices, events, and alumni records, approve field bookings, and inspect the system monitor.

### Modules

| | Module | Covers |
| :---: | :--- | :--- |
| <img src="./src/assets/icons/lecture.png" width="20" height="20" alt="Course Hubs" /> | **Course Hubs** | Join by code, announcements, assignments, lecture materials, Drive links, reviews |
| <img src="./src/assets/icons/program.png" width="20" height="20" alt="Class Routine" /> | **Class Routine** | Weekly class timetable built from active Course Hubs |
| <img src="./src/assets/icons/exam-time.png" width="20" height="20" alt="Exam Routine" /> | **Exam Routine** | Upcoming exam schedule across enrolled courses |
| <img src="./src/assets/icons/grades.png" width="20" height="20" alt="CGPA Calculator" /> | **CGPA Calculator** | Semester and cumulative GPA calculation |
| <img src="./src/assets/icons/calendar.png" width="20" height="20" alt="Academic Calendar" /> | **Academic Calendar** | Semester dates, holidays, and university events |
| <img src="./src/assets/icons/bus.png" width="20" height="20" alt="Bus Schedule" /> | **Bus Schedule** | Campus shuttle routes and timings |
| <img src="./src/assets/icons/notice.png" width="20" height="20" alt="Noticeboard" /> | **Noticeboard** | University notices and class announcements |
| <img src="./src/assets/icons/event-list.png" width="20" height="20" alt="Campus Events" /> | **Campus Events** | Campus event listings and schedules |
| <img src="./src/assets/icons/teacher.png" width="20" height="20" alt="Faculty Directory" /> | **Faculty Directory** | Department faculty contacts and profiles |
| <img src="./src/assets/icons/alumni.png" width="20" height="20" alt="Alumni Directory" /> | **Alumni Directory** | Alumni directory and records |
| <img src="./src/assets/icons/forum.png" width="20" height="20" alt="Campus Hub" /> | **Campus Hub** | Forum, Lost & Found, Marketplace, and Memes |
| <img src="./src/assets/icons/blood-bag.png" width="20" height="20" alt="Blood Aid" /> | **Blood Aid** | Blood donation requests and donor responses |
| <img src="./src/assets/icons/soccer-field.png" width="20" height="20" alt="Field Booking" /> | **Field Booking** | Campus sports field slot reservations |
| <img src="./src/assets/icons/complain.png" width="20" height="20" alt="Complaints" /> | **Complaints** | Ticket submission and moderation tracking |
| <img src="./src/assets/icons/user-management.png" width="20" height="20" alt="User Management" /> | **User & Faculty Admin** | Account creation, roles, and account restrictions |
| <img src="./src/assets/icons/system-monitor.png" width="20" height="20" alt="System Monitor" /> | **System Monitor** | Admin dashboard metrics and storage/RAM health |

## Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | <picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.simpleicons.org/expo/ffffff" /><img src="https://cdn.simpleicons.org/expo/000020" width="16" height="16" alt="Expo" /></picture> Expo (`~57`), <img src="https://cdn.simpleicons.org/react" width="16" height="16" alt="React" /> React Native (`0.86`) & React `19`, Expo Router (`src/app`) |
| **Language** | <img src="https://cdn.simpleicons.org/typescript" width="16" height="16" alt="TypeScript" /> TypeScript |
| **Data & HTTP** | <img src="https://cdn.simpleicons.org/reactquery" width="16" height="16" alt="TanStack React Query" /> TanStack React Query, <img src="https://cdn.simpleicons.org/axios" width="16" height="16" alt="Axios" /> Axios |
| **Auth** | <picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.simpleicons.org/betterauth/ffffff" /><img src="https://cdn.simpleicons.org/betterauth/000000" width="16" height="16" alt="Better Auth" /></picture> Better Auth (`@better-auth/expo`) with `expo-secure-store` for native sessions |
| **Notifications** | <img src="https://cdn.simpleicons.org/firebase" width="16" height="16" alt="Firebase" /> Expo Notifications via FCM (`google-services.json`) |
| **Media & Files** | <img src="https://cdn.simpleicons.org/cloudinary" width="16" height="16" alt="Cloudinary" /> Cloudinary image uploads (proxied through the API), <img src="https://cdn.simpleicons.org/googledrive" width="16" height="16" alt="Google Drive" /> Google Drive OAuth relay for hub attachments |
| **Typography** | <img src="https://cdn.simpleicons.org/googlefonts" width="16" height="16" alt="Google Fonts" /> Bricolage Grotesque and Onest via `@expo-google-fonts` |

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
