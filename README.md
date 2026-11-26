# Worthly

**Is it worth it?** Worthly is an offline-first Android app that helps you see where your
**money and time** go. You log spending and time in a few taps, even with no internet, and get
charts, budgets and warnings that help you plan your week and month.

> Status: early development. Slice 1 (foundation) is done: navigation shell, theme, tooling and
> core money/date/budget logic. See [docs/PROGRESS.md](docs/PROGRESS.md).

Built with Expo (React Native), TypeScript, Expo Router and React Native Paper.

## Run it on your phone

You need [Node.js LTS](https://nodejs.org/) and the **Expo Go** app from the Google Play Store
(it must support **Expo SDK 58**; check under Settings in Expo Go).

```powershell
git clone <this repo>
cd worthly
npm install
npm start
```

1. A QR code appears in the terminal.
2. Open **Expo Go** on your Android phone, tap **Scan QR code**, and scan it.
3. The phone and laptop must be on the same Wi-Fi. If it cannot connect, stop the server and run
   `npx expo start --tunnel`.

Edit any file and save: the app reloads on the phone in a second or two.

## Scripts

| Script                            | What it does                                            |
| --------------------------------- | ------------------------------------------------------- |
| `npm start`                       | Start the Expo dev server                               |
| `npm run typecheck`               | TypeScript check                                        |
| `npm run lint`                    | ESLint                                                  |
| `npm run format`                  | Format all files with Prettier                          |
| `npm run format:check`            | Check formatting                                        |
| `npm test`                        | Run unit tests once                                     |
| `npm run test:watch`              | Run tests in watch mode                                 |
| `npm run check`                   | Type-check, lint, format check and tests, in that order |
| `npm run ship -- "feat: message"` | Run `check`, then commit (and push if `origin` exists)  |

Commits follow [Conventional Commits](https://www.conventionalcommits.org/) and are checked by a
git hook.

## Configuration

Copy `.env.example` to `.env` when a later slice needs it. `.env` is never committed.

## Docs

- [Product requirements](docs/PRD.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Data model](docs/DATA_MODEL.md)
- [Sync and security](docs/SYNC_AND_SECURITY.md)
- [UX flows and design system](docs/UX_FLOWS.md)
- [Progress, decisions and open questions](docs/PROGRESS.md)
- [Changelog](CHANGELOG.md)
