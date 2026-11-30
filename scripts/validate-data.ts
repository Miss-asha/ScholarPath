import { readCollection } from './data'

const verified = await readCollection('data/schemes', false)
console.log('Verified collection passed: ' + verified.length + ' record(s).')
if (!process.argv.includes('--prod')) {
  const fixtures = await readCollection('data/fixtures', true)
  console.log('Separate fictional collection passed: ' + fixtures.length + ' record(s).')
}
