<div align="center">

<img src="assets/images/logo.png" alt="Worthly logo" width="96" height="96" />

# Worthly

### Make every rupee and every hour count.

Track your **money** and your **time** in one calm, offline-first Android app.<br/>
Log in three taps, stay inside your budgets, and see where your month really went.

[![Download APK](https://img.shields.io/github/v/release/ritam03/worthly?label=Download%20APK&logo=android&logoColor=white&color=047857&style=for-the-badge)](https://github.com/ritam03/worthly/releases/latest)

[![CI](https://github.com/ritam03/worthly/actions/workflows/ci.yml/badge.svg)](https://github.com/ritam03/worthly/actions/workflows/ci.yml)
![Platform](https://img.shields.io/badge/platform-Android-3DDC84?logo=android&logoColor=white)
![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3FCF8E?logo=supabase&logoColor=white)

<img src="docs/screenshots/hero.png" alt="Worthly: Home, New entry, Insights and Money screens" width="100%" />

</div>

---

## Why Worthly?

Most expense trackers stop at money. But for a student or an early-career professional living on
a fixed stipend, the real question is broader: **are my money _and_ my hours going where I want?**

Worthly answers that with one habit: log as you go, even with no signal on the metro. It turns
those entries into budgets, warnings and plain-language insights. Your phone is the source of
truth; the cloud quietly keeps every device in sync.

## Features

|                                        |                                                                                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ⚡ **Three-tap logging**               | Category → quick item → Save. Presets like _Chai ₹15_ or _Lunch 45m_ prefill amount or duration. Long-press Save to log another.                                   |
| ✈️ **Fully offline**                   | Every feature except sign-up works with no internet. Data lives in SQLite on the phone and is never lost.                                                          |
| 🔄 **Automatic sync**                  | Changes upload and download on their own (app open, back online, a few seconds after a write). One account works on several phones.                                |
| 💰 **Money and ⏱️ time, side by side** | Separate category lists for spending and for hours, each with its own icons and colors. A 24-hour ring shows how much of today is logged.                          |
| 🎯 **Budgets that speak calmly**       | Monthly limits per category and overall. An amber banner at 90%, red at 100%: _"₹400 left in Food"_, never _"You're overspending!!"_                               |
| 📊 **Insights**                        | Week / Month / Year donuts, spend and hours over time, top 5 expenses, change vs the last period, and rule-based highlights like _"PG Rent is 79% of your spend."_ |
| 🧾 **Your data is yours**              | CSV export of every entry, account deletion that wipes cloud and phone, and a plain-English privacy policy in the app.                                             |
| 🌗 **Premium feel**                    | Material 3 with a custom emerald-and-gold brand, Inter type, tabular figures for amounts, light and dark themes, haptics, Indian number format (₹1,23,456).        |

## Screenshots

<div align="center">

|                              Home                              |                                          Add an expense                                           |                                        Money                                         |                                         Time                                          |
| :------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------: |
| <img src="docs/screenshots/home.png" width="200" alt="Home" /> | <img src="docs/screenshots/add-expense.png" width="200" alt="New entry sheet with quick items" /> | <img src="docs/screenshots/money.png" width="200" alt="Money list grouped by day" /> | <img src="docs/screenshots/time.png" width="200" alt="Time list with 24-hour ring" /> |

|                                     Insights · money                                     |                                       Top expenses and budgets                                       |                                 Insights · time                                  |                                Settings                                |
| :--------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------: | :--------------------------------------------------------------------: |
| <img src="docs/screenshots/insights-money.png" width="200" alt="Money insights donut" /> | <img src="docs/screenshots/insights-top.png" width="200" alt="Top 5 expenses and budget progress" /> | <img src="docs/screenshots/insights-time.png" width="200" alt="Time insights" /> | <img src="docs/screenshots/settings.png" width="200" alt="Settings" /> |

</div>

## Try it

1. On an Android phone (Android 7.0 or newer; tested on Android 13), open the **[latest release](https://github.com/ritam03/worthly/releases/latest)** and download `worthly-v1.0.0.apk`.
2. Open the file and allow installing from your browser when Android asks (the APK is not on the Play Store yet).
3. **Create an account with email and password.** Google sign-in is limited to invited testers while the Google app is in testing.

The APK is 64-bit (arm64) only, which covers practically every phone from the last several years.

## How it works

```mermaid
flowchart LR
    subgraph Phone["📱 Android phone"]
        UI["Screens<br/>Expo Router + Paper"] --> Hooks["Feature hooks"]
        Hooks --> Domain["Domain<br/>pure TS: budgets, insights, money, dates"]
        Hooks --> Repo["Repositories"]
        Repo <--> DB[("SQLite<br/>Drizzle ORM")]
        Sync["Sync engine"] <--> DB
    end
    subgraph Cloud["☁️ Supabase (free tier)"]
        Auth["Auth<br/>email, Google, OTP"]
        PG[("Postgres<br/>+ Row Level Security")]
        Fn["Edge Function<br/>delete-account"]
    end
    Sync <-- "HTTPS, only when online" --> PG
    Hooks -. sign-in .-> Auth
```

**Offline-first, for real.** The UI reads only from the local SQLite database, so it is instant
and works in airplane mode. Every write marks the row `dirty` and asks the sync engine for a run.

**Sync without lost edits.** Push uploads dirty rows parent-first with idempotent upserts (IDs
are UUIDs created on the phone, so retries never duplicate). A row is marked clean only if it was
not edited again while the upload was in flight. Pull pages through rows by a server-set
`server_updated_at` cursor, with a small overlap window so clock skew can't skip a change.
Conflicts follow one simple rule, **the latest edit wins**, and deletes are soft (`deleted_at`),
so they sync like any edit.

**Secure by default.** Postgres Row Level Security on every table means each user can only read
and write their own rows, even with the public app key. There is no client delete policy at all,
and a server trigger stops clients from changing a row's owner and stamps the sync time itself.

**Layer rules, enforced.** Screens never touch SQL; only `src/db` talks to SQLite; only
`src/sync` talks to Supabase tables; `src/domain` is pure TypeScript with no React or I/O, which
is what makes the budget and insight math easy to test.

Deep dives: [Architecture](docs/ARCHITECTURE.md) · [Data model](docs/DATA_MODEL.md) ·
[Sync and security](docs/SYNC_AND_SECURITY.md) · [UX flows](docs/UX_FLOWS.md) ·
[Brand](docs/BRAND.md)

## Tech stack

| Area           | Choice                                                                                                                                  |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| App            | Expo SDK 58 (managed, Continuous Native Generation), React Native 0.88 (New Architecture), React 19 + React Compiler, TypeScript strict |
| UI             | Expo Router (file-based), React Native Paper (Material 3), react-native-gifted-charts + react-native-svg, Inter                         |
| State and data | expo-sqlite + Drizzle ORM (versioned migrations), Zustand, Zod, date-fns                                                                |
| Backend        | Supabase: Auth, Postgres with RLS, an Edge Function, SQL migrations in [`supabase/`](supabase)                                          |
| Quality        | Jest (`jest-expo`) + React Native Testing Library, ESLint, Prettier, husky + lint-staged + commitlint, GitHub Actions                   |
| Release        | EAS Build (cloud APK), R8 code and resource shrinking, arm64-only (~40 MB)                                                              |

## Engineering highlights

- **Money is never a float.** Amounts are integer paise, durations integer minutes, and INR is
  formatted by hand (`formatInr`) rather than `Intl`, so it looks the same on every phone.
- **Tests that hit a real database.** Repository, sync and screen tests run on an in-memory
  SQLite with the real migrations (`better-sqlite3`), against a fake Supabase that mimics the
  server trigger. 340+ tests, all in `Asia/Kolkata` time so date math is deterministic.
- **CI builds what ships.** Every push type-checks, lints, tests and runs the exact JavaScript
  bundling step EAS uses for the release, so a broken APK fails in CI instead of in the cloud.
- **Debugged on the device.** A release-only crash was traced with `adb` crash logs and a native
  view dump down to one moving view in a closing screen. See [PROGRESS.md](docs/PROGRESS.md) for
  the write-up.

## Run it locally

You need [Node.js LTS](https://nodejs.org/) and, on your Android phone, **Expo Go** for SDK 58.

```bash
git clone https://github.com/ritam03/worthly.git
cd worthly
npm install
npm start          # scan the QR code with Expo Go
```

Without a `.env`, the app runs **local-only**: everything works offline, nothing syncs. To use
your own backend, create a free Supabase project, apply the SQL in
[`supabase/migrations`](supabase/migrations), copy [`.env.example`](.env.example) to `.env` and
fill in the two public values. The full setup, including email, Google sign-in and EAS builds,
is in the [Runbook](docs/RUNBOOK.md).

| Command                           | What it does                                                          |
| --------------------------------- | --------------------------------------------------------------------- |
| `npm start`                       | Start the Expo dev server                                             |
| `npm run check`                   | Type-check → lint → format check → tests (stops at the first failure) |
| `npm test` / `npm run test:watch` | Jest once / in watch mode                                             |
| `npm run bundle:check`            | The exact release bundling step EAS Build runs                        |
| `npm run db:generate`             | Generate a SQLite migration after editing `src/db/schema.ts`          |

Project layout:

```
src/
├─ app/         routes only (Expo Router): tabs, add sheet, edit screens, auth, onboarding
├─ features/    UI + hooks per feature: money, time, budgets, insights, settings, auth
├─ domain/      pure, tested logic: money, dates, budgets, insights, CSV
├─ db/          Drizzle schema, migrations, repositories (the only SQLite code)
├─ sync/        push, pull, merge, scheduler (the only Supabase data code)
├─ components/  shared UI      theme/  brand tokens      store/  Zustand stores
supabase/       Postgres migrations, auth config, email templates, Edge Function
docs/           PRD, architecture, data model, sync, UX, brand, runbook, progress
```

## Roadmap

Worthly is actively developed. Planned next, roughly in order:

- [ ] Recurring expenses (rent, subscriptions)
- [ ] Reminders and notifications to log the day
- [ ] Home-screen widgets for one-tap logging
- [ ] Natural-language logging and LLM insights: _"spent 200 on auto"_
- [ ] Web dashboard on the same backend
- [ ] Play Store release and iOS

Release notes for every version are in the [Changelog](CHANGELOG.md) and on the
[Releases](https://github.com/ritam03/worthly/releases) page.

## How it was built

Worthly was planned before it was coded: a [PRD](docs/PRD.md), architecture, data model, sync
design and UX flows came first, then the app was built in ten vertical slices, each one tested on
a real phone (including airplane mode) before the next began. [PROGRESS.md](docs/PROGRESS.md)
records every slice, decision and deviation. Development was AI-assisted with
[Claude Code](https://claude.com/claude-code); the project rules it follows are in
[CLAUDE.md](CLAUDE.md).

## License

Copyright © 2026 Ritam Pal. **All rights reserved.** The source is public for reading and
evaluation; it is not licensed for reuse, redistribution or publishing as another app. See
[LICENSE](LICENSE). For anything else, open an issue.
