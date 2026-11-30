/**
 * Normalises and deduplicates extracted candidates.
 * Merges new candidates with the existing catalog, never overwriting a manually-researched entry.
 */
import { createHash } from 'node:crypto'
import type { ExtractedCandidate } from './extract'

export interface CatalogEntry extends ExtractedCandidate {
  _source: 'automated_extraction' | 'manual_research'
  _extracted_at: string   // ISO timestamp
}

/** Returns a stable content hash for duplicate detection */
export function contentHash(candidate: ExtractedCandidate): string {
  const stable = JSON.stringify({ name: candidate.name, source_locator: candidate.source_locator })
  return createHash('sha256').update(stable, 'utf8').digest('hex').slice(0, 12)
}

/** Merge new extractions into an existing catalog, flagging conflicts rather than overwriting */
export function mergeCandidates(
  existing: CatalogEntry[],
  incoming: ExtractedCandidate[],
): { merged: CatalogEntry[]; added: number; skipped: number; conflicts: string[] } {
  const byId = new Map(existing.map(e => [e.id, e]))
  let added = 0, skipped = 0
  const conflicts: string[] = []

  for (const candidate of incoming) {
    if (byId.has(candidate.id)) {
      const existing_ = byId.get(candidate.id)!
      if (existing_._source === 'manual_research') {
        // Never overwrite a manually-researched entry with an automated one
        skipped++
        continue
      }
      if (existing_.source_hash !== candidate.source_hash) {
        conflicts.push(`${candidate.id}: source page changed (hash ${existing_.source_hash} -> ${candidate.source_hash})`)
      }
      // Update automated entries with fresh data
      byId.set(candidate.id, {
        ...candidate,
        _source: 'automated_extraction',
        _extracted_at: new Date().toISOString(),
      })
    } else {
      byId.set(candidate.id, {
        ...candidate,
        _source: 'automated_extraction',
        _extracted_at: new Date().toISOString(),
      })
      added++
    }
  }

  return { merged: [...byId.values()], added, skipped, conflicts }
}
