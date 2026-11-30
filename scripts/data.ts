import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { evaluate, schemeSchema } from '../src/engine'
import type { Scheme } from '../src/engine'

export function validateCollection(records: unknown[], fixture: boolean): Scheme[] {
  const schemes = records.map(record => schemeSchema.parse(record))
  const byId = new Map(schemes.map(scheme => [scheme.id, scheme]))
  if (byId.size !== schemes.length) throw new Error('Duplicate scheme ID in collection')
  for (const scheme of schemes) {
    if (scheme.fixture !== fixture) throw new Error('Record in incorrect data collection: ' + scheme.id)
    for (const edge of scheme.conflicts) {
      const other = byId.get(edge.scheme_id)
      if (!other) throw new Error('Missing compatibility target: ' + edge.scheme_id)
      const reciprocal = other.conflicts.find(row => row.scheme_id === scheme.id && row.scope === edge.scope)
      if (reciprocal && reciprocal.type !== edge.type) throw new Error('Conflicting compatibility evidence for ' + other.id)
    }
    for (const group of scheme.excluded_groups ?? []) {
      if (group.scheme_ids.some(id => !byId.has(id))) throw new Error('Missing excluded-group member for ' + scheme.id)
    }
    for (const example of scheme.test_cases) {
      const [decision] = evaluate(example.profile, [scheme], example.scenario, example.as_of)
      if (decision.state !== example.expected_state) {
        throw new Error(scheme.id + ' failed data case "' + example.why + '": expected ' + example.expected_state + ', got ' + decision.state)
      }
    }
  }
  return schemes
}

export async function readCollection(directory: string, fixture: boolean): Promise<Scheme[]> {
  const names = (await readdir(directory)).filter(name => name.endsWith('.json')).sort()
  const records = await Promise.all(names.map(async name => {
    const raw = JSON.parse(await readFile(join(directory, name), 'utf8'))
    if (raw?.id + '.json' !== name) throw new Error('File name must match scheme ID: ' + name)
    return raw
  }))
  return validateCollection(records, fixture)
}
