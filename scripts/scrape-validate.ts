import { extractNspSchemeList, isSchemeName } from './scrape/extract'
/**
 * npm run scrape:validate
 *
 * Validates extracted candidates from data/scrape/candidates-extracted.json.
 * Checks:
 * - Required fields present
 * - URLs are on the government domain allowlist
 * - No duplicate IDs
 * - No fact text that looks like it was auto-fabricated (placeholder detection)
 * - No entry has review_status other than 'awaiting_human_review'
 * Does NOT validate against the full scheme Zod schema (candidates are pre-schema).
 *
 * Usage: npx tsx scripts/scrape-validate.ts
 */
import { readdir, readFile } from 'node:fs/promises'
import { isAllowedUrl } from './scrape/allowlist'
import type { ExtractedCandidate } from './scrape/extract'

const PLACEHOLDER_PATTERNS = [/TODO|FIXME|PLACEHOLDER|FAKE|INVENTED|fabricat/i]

async function main() {
  let raw: string
  try {
    raw = await readFile('data/scrape/candidates-extracted.json', 'utf8')
  } catch {
    console.error('No extracted candidates file found. Run npm run scrape:extract first.')
    process.exit(1)
  }

  const candidates: ExtractedCandidate[] = JSON.parse(raw)
  // Reproduce the exact identity, department, scope and guideline from the saved source card.
  const expected = new Map<string, ExtractedCandidate>()
  const snapshots = (await readdir('data/scrape/raw')).filter(f => /All[_-]Scholarships.*\.html$/.test(f)).sort()
  for (const filename of snapshots) {
    const date = filename.match(/\d{4}-\d{2}-\d{2}/)?.[0]
    if (!date) throw new Error('Snapshot missing retrieval date')
    const html = await readFile('data/scrape/raw/'+filename,'utf8')
    for (const row of extractNspSchemeList(html,'https://scholarships.gov.in/All-Scholarships.action',date)) expected.set(row.id,row)
  }
  let errors = candidates.length && expected.size === candidates.length ? 0 : 1
  const ids = new Set<string>()

  for (const candidate of candidates) {
    const prefix = `[${candidate.id}]`

    if (JSON.stringify(expected.get(candidate.id)) !== JSON.stringify(candidate)) {
      console.error(prefix, 'Candidate differs from the department and scheme card in its saved snapshot')
      errors++
    }
    // Duplicate ID
    if (ids.has(candidate.id)) { console.error(prefix, 'Duplicate ID'); errors++ }
    ids.add(candidate.id)

    // Required fields
    if (!candidate.department || !isSchemeName(candidate.name ?? "")) { console.error(prefix, 'Missing name'); errors++ }
    if (!candidate.retrieved_on?.match(/^\d{4}-\d{2}-\d{2}$/)) { console.error(prefix, 'Invalid or missing retrieved_on'); errors++ }
    if (!candidate.source_locator?.trim()) { console.error(prefix, 'Missing source_locator'); errors++ }
    if (candidate.review_status !== 'awaiting_human_review') { console.error(prefix, 'review_status must be awaiting_human_review'); errors++ }
    if (candidate.deadline_status !== 'unknown') { console.error(prefix, 'deadline_status must be unknown'); errors++ }

    // URL allowlist
    for (const url of [candidate.guideline_url, candidate.application_url].filter(Boolean)) {
      if (!isAllowedUrl(url!)) { console.error(prefix, 'URL not in allowlist:', url); errors++ }
    }
    for (const fact of candidate.facts) {
      if (fact.url && !isAllowedUrl(fact.url)) { console.error(prefix, 'Fact URL not in allowlist:', fact.url); errors++ }
    }

    // Placeholder detection
    for (const fact of candidate.facts) {
      if (PLACEHOLDER_PATTERNS.some(p => p.test(fact.text))) {
        console.error(prefix, 'Fact text contains placeholder pattern:', fact.text.slice(0, 60))
        errors++
      }
    }

    // Facts should have text and locator
    for (const fact of candidate.facts) {
      if (!fact.text?.trim()) { console.error(prefix, 'Empty fact text'); errors++ }
      if (!fact.locator?.trim()) { console.error(prefix, 'Empty fact locator'); errors++ }
    }
  }

  if (errors > 0) {
    console.error(`\n${errors} error(s) found in ${candidates.length} candidates.`)
    process.exitCode = 1
  } else {
    console.log(`All ${candidates.length} candidates passed validation checks.`)
    console.log('These candidates are still awaiting human review — do not move to data/schemes/ without completing HUMAN_REVIEW_QUEUE.md.')
  }
}

main().catch(err => { console.error(err); process.exit(1) })
