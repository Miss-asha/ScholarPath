# Release test evidence · 30 November 2026

| Command or check | Observed result |
| --- | --- |
| npm run scrape:extract | Exit 0. Replayed the saved NSP listing, produced 31 unique card identities. The Students snapshot is informational. |
| npm run scrape:validate | Exit 0. All 31 rows match replayed department, scheme, links, IDs and other fields. |
| npm exec -- tsx scripts/check-review.ts | Exit 0. Both drafts remain blocked by missing review and effective dates. |
| npm run check | Exit 0. Verified-pack validation, strict TypeScript compilation, 83 passing Vitest checks across 7 files, Vite production build and Node 22 Lambda bundle. |
| npm run test:browser | Exit 0. All 30 desktop/mobile executions passed against the production preview in Chrome. |
| SAM validate --lint and SAM build, ap-south-1 | Both passed. The final packaged handler SHA-256 matches backend/dist/handler.mjs. |
| Automated accessibility | axe WCAG 2 A, AA and 2.1 AA tags on the eight default workspaces after transitions settled with reduced motion. Zero reported violations. This is a sample of UI states. |
| Local server | HTTP 200 at http://127.0.0.1:5173/. |
| Hosted website, API, CORS, CloudWatch | Await AWS authentication, deployment approval and a live stack. |

The 83 tests include typed predicate boundaries, nested alternatives and unknowns, pending-draft fresh versus renewal branches, course-entry marks, unresolved financial alternatives, monthly durations, application versus receipt compatibility, exact search, roadmap and adapter parity. The browser sweep checked 360, 390, 768, 1024 and 1440 px layouts for horizontal overflow and application errors. Carousel checks exercised image decoding, wraparound, keyboard input, autoplay, pause and reduced motion.

Two requests in an early browser run returned 404 while two commands rebuilt dist concurrently. The final sequential build and browser run passed. Rollup emitted third-party annotation warnings for Zod and completed successfully. One intermediate SAM packaging attempt hit an Application Control DLL block. A normal retry succeeded with matching handler hashes.

[Desktop screenshot](docs/screenshots/release-desktop.jpg) · [Mobile screenshot](docs/screenshots/release-mobile.jpg) · [Verification queue](HUMAN_REVIEW_QUEUE.md)
