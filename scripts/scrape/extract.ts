/**
 * Extracts scholarship candidate records from fetched HTML pages.
 * Produces candidate records in a shape compatible with data/candidates/catalog.json.
 * Never writes to data/schemes/. Never marks records as human-verified.
 */
import { createHash } from 'node:crypto'

export interface ExtractedFact {
  kind: 'eligibility' | 'benefit' | 'geography' | 'documents' | 'application' | 'compatibility' | 'period'
  text: string
  url: string
  locator: string
}

export interface ExtractedCandidate {
  catalog_id?: string
  id: string
  name: string
  department: string | null
  jurisdiction: string | null
  stage_tags: string[]
  academic_year: string | null
  application_url: string | null
  guideline_url: string | null
  source_locator: string
  retrieved_on: string
  review_status: 'awaiting_human_review'
  deadline_status: 'unknown'
  source_hash: string
  facts: ExtractedFact[]
  review_notes: string[]
}

/** Strip HTML tags and decode common entities */
function stripHtml(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ').replace(/&#8211;/g, '–').replace(/&#8212;/g, '—')
    .replace(/\u2013/g, '–').replace(/\u2019/g, "'").replace(/\u2014/g, '—')
    .replace(/\s{2,}/g, ' ').trim()
}

/** Extract href and text from all anchor tags */
function extractLinks(html: string, baseUrl: string): Array<{ text: string; href: string }> {
  const links: Array<{ text: string; href: string }> = []
  const pattern = /<a[^>]+href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi
  let match: RegExpExecArray | null
  while ((match = pattern.exec(html)) !== null) {
    try {
      const href = new URL(match[1], baseUrl).toString()
      const text = stripHtml(match[2]).trim()
      if (text && href.startsWith('https://')) links.push({ text, href })
    } catch { /* skip malformed URLs */ }
  }
  return links
}


// Crosswalk between the listing authority and researched identity, including academic variants.
const catalogMatches: [RegExp, RegExp, string][] = [
  [/means cum merit/i,/school education/i,'central-nmmss'],
  [/university students .*CSSS/i,/higher education/i,'central-csss'],
  [/special scholarship scheme for jammu/i,/technical education/i,'central-pmusp-jkl'],
  [/pragati.*diploma/i,/technical education/i,'aicte-pragati-diploma'],
  [/pragati.*degree/i,/technical education/i,'aicte-pragati-degree'],
  [/saksham.*diploma/i,/technical education/i,'aicte-saksham-diploma'],
  [/national scholarship for post graduate/i,/^UGC$/i,'ugc-national-pg'],
  [/wards of states.*police/i,/home affairs/i,'central-pmss-police'],
]

export function isSchemeName(name: string) {
  return Boolean(name.trim()) && !/^(academic year|by\s|ministry of|department of|view all|schemes on nsp|login)/i.test(name)
}

export function extractNspSchemeList(html: string, sourceUrl: string, retrievedOn: string): ExtractedCandidate[] {
  const source_hash = createHash('sha256').update(html).digest('hex')
  const clean = html.replace(/<!--[\s\S]*?-->/g, '')
  const year = stripHtml(clean).match(/Academic Year\s+(20\d{2}-\d{2})/i)?.[1] ?? null
  const output: ExtractedCandidate[] = []
  for (const section of clean.split(/<div class="accordion-item"[^>]*>/i).slice(1)) {
    const department = stripHtml(section.match(/<button[^>]*accordion-button[^>]*>([\s\S]*?)<\/button>/i)?.[1] ?? '')
    for (const row of section.split(/<div class="row mb-4 border-1 border-bottom"[^>]*>/i).slice(1)) {
      const card = row.split(/<\/fieldset>/i)[0]
      const name = stripHtml(card.match(/<div class="col-md-10">\s*<h6>([\s\S]*?)<\/h6>/i)?.[1] ?? '')
      if (!isSchemeName(name) || !department) continue
      const guideline = extractLinks(card, sourceUrl).find(a => /^specifications?$/i.test(a.text))
      const id = 'nsp-' + createHash('sha256').update(department.toLowerCase() + '|' + name.toLowerCase()).digest('hex').slice(0,24)
      const catalog_id = catalogMatches.find(([title, owner]) => title.test(name) && owner.test(department))?.[2]
      const stage_tags = catalog_id === 'central-nmmss' ? ['Class 9–10','SSC','Class 11–12','HSC']
        : /nts-pg/i.test(name) ? ['Postgraduate'] : /nts-ug/i.test(name) ? ['Undergraduate']
        : /under graduate and post graduate/i.test(name) ? ['Undergraduate','Postgraduate']
        : /technical diploma/i.test(name) ? ['Diploma']
        : /post.?graduate|PG Scholarship/i.test(name) ? ['Postgraduate']
        : /technical degree/i.test(name) ? ['Undergraduate'] : []
      const locator = department + ' / ' + name
      output.push({ id,catalog_id,name,department,jurisdiction:/^(Ministry of|All India Council|UGC$|Department of (Higher Education|School Education|Agriculture Research|Social Justice|Empowerment of Persons)|North Eastern Council)/i.test(department)?'Central':null,
        stage_tags,academic_year:year,application_url:null,guideline_url:guideline?.href ?? null,
        source_locator:locator,retrieved_on:retrievedOn,review_status:'awaiting_human_review',deadline_status:'unknown',
        source_hash,facts:[{kind:'application',text:'Listed on the National Scholarship Portal.',url:sourceUrl,locator}],
        review_notes:['Confirm the academic variant, current notification and application window before approval.'] })
    }
  }
  return output
}
