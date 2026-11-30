// Temporary script to validate review records structurally (not for production use)
import { schemeSchema } from '../src/engine/schema'
import { readFile } from 'node:fs/promises'

async function check(path: string) {
  const raw = JSON.parse(await readFile(path, 'utf8'))
  // Strip the _prefixed documentation keys before schema parse
  for (const key of Object.keys(raw)) { if (key.startsWith('_')) delete raw[key] }
  const result = schemeSchema.safeParse(raw)
  if (!result.success) {
    
    const expected = ['Two distinct named', 'Sources must be reviewed', 'government guideline', 'official URL']
    const unexpected = result.error.issues.filter(issue => {
      if (issue.path.join('.') === 'rule_versions.0.valid_from' && raw.rule_versions[0].valid_from === null) return false
      return !expected.some(ex => issue.message.includes(ex))
    }).map(issue => issue.message)
    if (unexpected.length > 0) {
      console.error('UNEXPECTED ERRORS in ' + path + ':')
      unexpected.forEach((e: string) => console.error('  - ' + e))
      process.exitCode = 1
    } else {
      console.log('OK (expected limitations from missing human review or effective date): ' + path)
    }
  } else {
    console.log('Parses cleanly: ' + path)
  }
}

await check('data/review/nsp-central-sector.json')
await check('data/review/nsp-pmss-rpf.json')
