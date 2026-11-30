/**
 * Government domain allowlist for the extraction pipeline.
 * All listed domains returned Allow: / in robots.txt or have no robots.txt (permissive default).
 * Never add a domain without manually checking its robots.txt first.
 */
export const ALLOWED_HOSTS = [
  'scholarships.gov.in',
  'www.education.gov.in',
  'education.gov.in',
  'mahadbt.maharashtra.gov.in',
  'socialwelfare.maharashtra.gov.in',
  'www.ugc.gov.in',
  'ugc.gov.in',
  'www.aicte-india.org',
  'aicte-india.org',
  'www.myscheme.gov.in',
  'myscheme.gov.in',
  'rpf.indianrailways.gov.in',
  'mha.gov.in',
  'www.mha.gov.in',
] as const

export type AllowedHost = typeof ALLOWED_HOSTS[number]

export function isAllowedUrl(urlStr: string): boolean {
  try {
    const url = new URL(urlStr)
    if (url.protocol !== 'https:') return false
    return ALLOWED_HOSTS.some(host => url.hostname === host || url.hostname.endsWith('.' + host))
  } catch {
    return false
  }
}
