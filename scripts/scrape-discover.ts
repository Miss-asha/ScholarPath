/**
 * npm run scrape:discover
 *
 * Fetches the NSP All-Scholarships listing and writes the raw HTML to
 * data/scrape/raw/ with a content hash and retrieval timestamp.
 * Does NOT extract or modify any candidate records.
 * Does NOT write to data/schemes/.
 *
 * Usage: npx tsx scripts/scrape-discover.ts [--dry-run]
 */
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fetchPage } from './scrape/fetch'
import { isAllowedUrl } from './scrape/allowlist'

const DRY_RUN = process.argv.includes('--dry-run')

const DISCOVERY_URLS = [
  'https://scholarships.gov.in/All-Scholarships.action',
  'https://scholarships.gov.in/Students',
]

interface DiscoveryRecord {
  url: string
  status: number
  contentType: string
  retrievedOn: string
  byteLength: number
  sha256: string
  skippedReason: string | null
  error: string | null
}

async function main() {
  if (!DRY_RUN) await mkdir('data/scrape/raw', { recursive: true })
  const report: DiscoveryRecord[] = []

  for (const url of DISCOVERY_URLS) {
    if (!isAllowedUrl(url)) {
      console.error('SKIP (not in allowlist):', url)
      continue
    }
    console.log('Fetching:', url)
    const result = await fetchPage(url)
    const hash = result.text
      ? createHash('sha256').update(result.text, 'utf8').digest('hex')
      : '(no content)'

    const record: DiscoveryRecord = {
      url,
      status: result.status,
      contentType: result.contentType,
      retrievedOn: result.retrievedOn,
      byteLength: result.text?.length ?? 0,
      sha256: hash,
      skippedReason: result.skippedReason,
      error: result.error,
    }
    report.push(record)

    if (result.error) {
      console.error('  ERROR:', result.error)
      continue
    }
    if (result.skippedReason) {
      console.log('  SKIPPED (' + result.skippedReason + '): cannot process this content type automatically')
      continue
    }
    if (!result.text) { console.error('  No content'); continue }

   console.log(`  OK: ${new TextEncoder().encode(result.text).byteLength} bytes, SHA-256: ${hash.slice(0, 12)}...`)
    if (!DRY_RUN) {
      const filename = url.replace(/[^a-z0-9]/gi, '_').slice(0, 60)
      const rawPath = `data/scrape/raw/${filename}_${result.retrievedOn}.html`
      await writeFile(rawPath, result.text, 'utf8')
      console.log('  Saved to:', rawPath)
    }
  }

  const reportPath = 'data/scrape/discover-report.json'
  const reportContent = JSON.stringify(report, null, 2)
  if (!DRY_RUN) {
    await writeFile(reportPath, reportContent, 'utf8')
    console.log('\nReport written to', reportPath)
  } else {
    console.log('\n[dry-run] Would write report to', reportPath)
    console.log(reportContent)
  }
}

main().catch(err => { console.error(err); process.exit(1) })
