# ScholarPath

ScholarPath helps students explore government scholarship sources, inspect dated eligibility decisions and plan educational costs. The workspace runs on-device. Profiles, cost assumptions and document checklists clear on refresh.

## Try the prototype

Use Node.js 22.12+ with npm. From the repository root run:

~~~powershell
npm ci
npm run dev
~~~

Open http://127.0.0.1:5173/. Select **Check my eligibility** for a private assessment, or **Explore demo** for a fictional student and six sample schemes. The demo includes a policy comparison, cited predicate proofs, capped annual cost coverage and a three-stage roadmap. Exit demo to return to your real session.

## Coverage

The 30 November release contains 23 researched candidates and 31 NSP listing cards. Eight listing identities link to existing catalogue records. Two detailed drafts await independent verification. There are zero human-approved eligibility records. Candidate facts remain informational. The two rates in each pending draft represent alternatives. The optimizer leaves unresolved rates unpriced.

| Directory | Contents |
| --- | --- |
| src/engine, src/ui | Shared TypeScript evaluator, exact funding search and React student workspace |
| data/candidates, data/scrape, data/review | Researched sources, saved public listings and pending rule drafts |
| data/schemes, data/fixtures | Human-approved lane and separate fictional lane |
| scripts, src/generated | Validation and deterministic rule-pack generation |
| backend, infra | Lambda HTTP adapter and AWS SAM |
| tests, browser | Vitest properties and Playwright journeys |
| public/images/hero | Six locally hosted photographs and source credits |
| .github/workflows | Continuous integration |

~~~powershell
npm run scrape:extract
npm run scrape:validate
npm run check
npm run test:browser
~~~

The existing Rollup WASM override supports Windows Application Control. Playwright uses its installed Chromium by default. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH to your existing Chrome executable if needed. Run browser checks after the main build finishes, because both commands write dist.

[Data sources](DATA_SOURCES.md) · [Review queue](HUMAN_REVIEW_QUEUE.md) · [Test evidence](TEST_REPORT.md) · [Deployment](DEPLOYMENT.md) · [Jury demonstration](DEMO_SCRIPT.md) · [Photograph credits](public/images/hero/credits.txt)

Built for the Campus to Cloud Hackathon presented by Techfest, IIT Bombay. ScholarPath is an independent prototype.
