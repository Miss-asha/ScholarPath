---
name: frontend-vertical-slice
description: Use for building or reviewing ScholarPath React screens, forms, proof views, roadmap and responsive UX.
---

# Frontend Vertical Slice

Read architecture.md section 3, existing UI and engine contracts. Keep React/Vite/TypeScript/Tailwind v4; no new routing or component dependency unless needed. Use in-memory profile only; no accounts, uploads or localStorage of sensitive attributes.
1. Build first complete workflow: profile -> shared engine -> results -> proof tree with official citations. Make each input optional and distinguish omitted from zero. Provide synthetic demo personas with explicit labels.
2. Add policy comparison, compatibility and cost gap, three-stage editable roadmap, then document checklist as milestones permit. Never render fake scholarship counts or guaranteed funding. Clearly distinguish local and cloud modes; show failure or explicit fallback if API unavailable.
3. Design mobile-first with accessible contrast, semantic forms, visible focus, keyboard navigation, readable status text, loading/empty/error states. Use direct government links and disclaimer; avoid government branding impersonation.
4. Run app, use browser if available, test 375px and desktop widths, keyboard workflow, profile changes and empty state. If browser unavailable, state that; do not claim visual verification.
Acceptance: a student can complete the journey without assistance; every result explains evidence and uncertainty; responsive, no console/build errors observed in actual tests.
