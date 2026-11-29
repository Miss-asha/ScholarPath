# Release checklist
- Verify actual account, approved region, credits/budget and role.
- Clean npm ci; production validation and build; check generated pack excludes fixtures.
- sam validate --lint; sam build; inspect artifact entry point and dependency bundling.
- Human approval for infrastructure changes and repository linkage.
- After approval, record deployed stack/API URL and Amplify URL; use least privilege, throttle and CORS.
- Smoke test synthetic requests, parity, errors and hosted page. No profile data in logs.
- Rollback to last known-good Git commit through normal review; review stack changes before rollback or deletion. Do not delete shared resources automatically.
