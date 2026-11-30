/**
 * Fetch utilities for the extraction pipeline.
 * - Enforces the domain allowlist.
 * - Rate-limits to one request per RATE_LIMIT_MS.
 * - Bounded retries with exponential back-off.
 * - Rejects PDF responses (cannot parse them here; record as a manual import needed).
 * - Never follows redirects to non-HTTPS or off-allowlist hosts.
 * - Never stores PII. Never stores session cookies.
 */
import { isAllowedUrl } from './allowlist'

const RATE_LIMIT_MS = 1500        // minimum ms between requests to any single host
const REQUEST_TIMEOUT_MS = 15000  // per-request timeout
const MAX_RETRIES = 2
const RETRY_BASE_DELAY_MS = 2000

const lastRequestTime = new Map<string, number>()

async function sleep(ms: number) {
  await new Promise<void>(resolve => setTimeout(resolve, ms))
}

async function rateLimitedFetch(url: string, attempt = 0): Promise<Response> {
  const { hostname } = new URL(url)
  const last = lastRequestTime.get(hostname) ?? 0
  const wait = last + RATE_LIMIT_MS - Date.now()
  if (wait > 0) await sleep(wait)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  lastRequestTime.set(hostname, Date.now())

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'ScholarPath-data-research/1.0 (non-commercial scholarship research; contact via repo)' },
      redirect: 'error',
    })
    return response
  } catch (err) {
    if (attempt < MAX_RETRIES) {
      await sleep(RETRY_BASE_DELAY_MS * 2 ** attempt)
      return rateLimitedFetch(url, attempt + 1)
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
}

export interface FetchResult {
  url: string
  status: number
  contentType: string
  text: string | null
  retrievedOn: string  // YYYY-MM-DD in UTC
  error: string | null
  skippedReason: 'pdf' | 'disallowed' | 'non-text' | null
}

export async function fetchPage(url: string): Promise<FetchResult> {
  const today = new Date().toISOString().slice(0, 10)

  if (!isAllowedUrl(url)) {
    return { url, status: 0, contentType: '', text: null, retrievedOn: today, error: null, skippedReason: 'disallowed' }
  }

  let response: Response
  try {
    response = await rateLimitedFetch(url)
  } catch (err) {
    return { url, status: 0, contentType: '', text: null, retrievedOn: today, error: String(err), skippedReason: null }
  }

  const contentType = response.headers.get('content-type') ?? ''

  if (contentType.includes('application/pdf')) {
    return { url, status: response.status, contentType, text: null, retrievedOn: today, error: null, skippedReason: 'pdf' }
  }

  if (!contentType.includes('text/') && !contentType.includes('application/json') && !contentType.includes('application/xhtml')) {
    return { url, status: response.status, contentType, text: null, retrievedOn: today, error: null, skippedReason: 'non-text' }
  }

  if (!response.ok) {
    return { url, status: response.status, contentType, text: null, retrievedOn: today, error: `HTTP ${response.status}`, skippedReason: null }
  }

  const text = await response.text()
  return { url, status: response.status, contentType, text, retrievedOn: today, error: null, skippedReason: null }
}
