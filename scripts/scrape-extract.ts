/**
 * npm run scrape:extract
 *
 * Reads the raw HTML files from data/scrape/raw/, extracts scholarship candidate
 * records and writes them to data/scrape/candidates-extracted.json.
 * Never writes to data/schemes/ or data/candidates/catalog.json directly.
 * A human must review and approve any extracted record before it enters the catalog.
 *
 * Usage: npx tsx scripts/scrape-extract.ts
 */
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { extractNspSchemeList } from './scrape/extract'
import type { ExtractedCandidate } from './scrape/extract'

async function main() {
  await mkdir('data/scrape', { recursive: true })

  let rawFiles: string[]
  try {
    rawFiles = (await readdir('data/scrape/raw')).filter(f => f.endsWith('.html')).sort().reverse()
  } catch {
    console.error('No raw HTML files found. Run npm run scrape:discover first.')
    process.exit(1)
  }

  if (!rawFiles.length) {
    console.error('No .html files in data/scrape/raw/. Run npm run scrape:discover first.')
    process.exit(1)
  }

  const all: ExtractedCandidate[] = []

  for (const filename of rawFiles) {
    const path = join('data/scrape/raw', filename)
    const html = await readFile(path, 'utf8')
    const retrievedOn = filename.match(/(\d{4}-\d{2}-\d{2})/)?.[1] ?? ''
    if (!retrievedOn) throw new Error('Snapshot missing retrieval date: '+filename)

    let candidates: ExtractedCandidate[] = []

    if (filename.includes('All-Scholarships') || filename.includes('All_Scholarships')) {
      candidates = extractNspSchemeList(html, 'https://scholarships.gov.in/All-Scholarships.action', retrievedOn)
      console.log(`Extracted ${candidates.length} candidates from ${filename}`)
    } else {
      console.log(`No extractor for ${filename} — skipping`)
      continue
    }

    all.push(...candidates)
  }

  // Deduplicate by ID, keeping the first occurrence
  const seen = new Set<string>()
  const deduped = all.filter(c => { if (seen.has(c.id)) return false; seen.add(c.id); return true })
  console.log(`Total after deduplication: ${deduped.length} candidates`)

  const outputPath = 'data/scrape/candidates-extracted.json'
  await writeFile(outputPath, JSON.stringify(deduped, null, 2) + '\n', 'utf8')
  console.log(`\nWritten to ${outputPath}`)
  console.log('\nNEXT STEP: Review data/scrape/candidates-extracted.json manually.')
  console.log('Copy individually verified entries to data/candidates/catalog.json after human review.')
  console.log('Do NOT move anything to data/schemes/ without the two-person verification described in HUMAN_REVIEW_QUEUE.md.')
}

main().catch(err => { console.error(err); process.exit(1) })
