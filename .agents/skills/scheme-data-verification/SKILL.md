---
name: scheme-data-verification
description: Use when researching, encoding, validating or correcting government scholarship data and provenance.
---

# Scheme Data Verification

Use architecture.md data model and existing schema. Humans must verify real scheme records; AI may prepare candidate extraction for human review, not silently publish it as verified. If web access unavailable, create a research queue; do not use memory as evidence.
1. Retrieve official scheme guideline, government resolution or notification and relevant application page; check academic year, issuing authority, validity, amendment and jurisdiction. Record URL, exact section/page and retrieval date for each claim. Secondary sources are leads only.
2. Extract supported eligibility predicates, required documents, benefits and units, exclusions, dates and external checks into a candidate record. Unknown values remain null; do not infer caps, dates, compatibility or scheme status. Resolve conflicting official versions by date and authority, or flag for review.
3. Keep proposed changes separate from enacted policy; do not mark reported proposals official without primary evidence. Use fictional, explicitly labelled fixtures for algorithm demonstrations.
4. Validate candidates against existing Zod schema and refer to human reviewer. Store candidates outside production data; move into data/schemes only after explicit verification. Keep fixtures outside production pack; build production with strict validation.
5. Run dataset validator and pack generation; record source coverage, reviewer, remaining gaps, and data status in DATA_SOURCES.md.
Acceptance: every published non-null policy fact has provenance; no fictional scheme in production; each verified scheme includes positive, negative and unknown test cases. Never imply nationwide completeness. See references/data-review.md.
