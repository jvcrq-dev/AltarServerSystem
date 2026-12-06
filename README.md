# Sanctuary — Altar Server Ministry

A working prototype for altar-server membership, meeting and service attendance, points, rankings, and reports. It uses React/Vite, an Express API, and Node's built-in SQLite database. Requires Node 22.13 or newer.

## Run locally

```sh
npm install
npm run dev
```

Open the Vite address shown in the terminal. Data is persisted in `data/altar.sqlite` (excluded from Git). To build and serve the production bundle locally, run `npm run build` then `npm start`. Run `npm test` for API integration tests.

The database is seeded on first run with **fictional demo data** and these demo accounts:

| Role | Username | Password |
| --- | --- | --- |
| Coordinator | `admin` | `admin123` |
| Attendance officer | `officer` | `officer123` |
| Altar server | `member` | `member123` |

These credentials are intentionally visible for evaluation. Remove the sample data and replace the authentication and account-provisioning setup before handling real parish information.

## Included

- Role checks on the API, password hashing, HTTP-only sessions, member-scoped personal data, and an audit log of administrative actions.
- Permanent, automatically generated member IDs; profile management and deactivation; printable ID cards with QR links containing only the member ID. A scanned link still requires an authorized login. Camera scanning uses the browser's `BarcodeDetector` API; manual ID entry is available where unsupported.
- Meeting and service schedules, service assignments and substitute flags. Officers submit attendance and coordinators verify it before points are applied. A coordinator can correct attendance by recording it again for the same meeting/member.
- Meeting points, three consecutive unexcused absence deductions, closed-month/quarter perfect attendance bonuses, and service points calculated from verified attendance. A perfect period means present and on time at every meeting since joining, with at least one meeting in the period. A closed period is refreshed when data is next requested. Missing or unverified attendance does not qualify. On-time service points require arrival at or before call time; early means at least 15 minutes before call time. Weekday, time-of-Mass, and substitute bonuses are additive.
- Coordinator-entered conduct points, duplicate same-day demerit protection, totals, leaderboard filters, dashboard, transaction listing, Excel export and browser print / save-as-PDF reports.

## Important prototype limitations

This is **not production-ready** for sensitive parish records. In particular, the demo users and passwords are fixed on initial seed, account creation/password reset is not implemented, the default session secret is for development, and the default session store is in memory. Production deployment needs unique provisioned accounts, a strong `SESSION_SECRET`, persistent sessions, HTTPS/proxy configuration, rate limiting, CSRF protection, security review, backup/restore, and privacy/retention policies. Node's SQLite API is currently experimental. The `xlsx` dependency has a known upstream security advisory; the app only generates spreadsheets and does not import them.

The prototype does not yet provide schedule editing/deletion, full account administration, editable manual transactions, announcement management, a dedicated PDF renderer, or a complete immutable point-revision ledger. Automatically calculated transactions are regenerated when their source attendance changes; the audit log records the source change, but is not a substitute for an immutable accounting ledger. The repeated-absence report lists unexcused absence records for members with a calculated three-absence deduction; it is not a full streak analysis. Attendance officers can submit service attendance for any assignment, rather than only officer-specific assignments. Sample opening point balances are illustrative, not historical attendance-derived transactions. Verify parish-specific policy and point calculations before live use.
