import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { z } from 'zod'
import { schemeSchema } from '../src/engine/schema'
import { readCollection } from './data'

const [verified, fixtures] = await Promise.all([
  readCollection('data/schemes', false), readCollection('data/fixtures', true),
])
await mkdir('src/generated', { recursive: true })
const serialize = (value: unknown) => JSON.stringify(value, null, 2) + '\n'
async function writeIfChanged(file: string, content: string) {
  let current: string | undefined
  try {
    current = await readFile(file, 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
  }
  if (current === content) return
  const temp = file + '.' + randomUUID() + '.tmp'
  await writeFile(temp, content, 'utf8')
  await rename(temp, file)
}
const pack = serialize(verified)
const sha256 = createHash('sha256').update(pack, 'utf8').digest('hex')
await Promise.all([
  writeIfChanged('src/generated/pack.json', pack),
  writeIfChanged('src/generated/pack-meta.json', serialize({ sha256 })),
  writeIfChanged('src/generated/demo-pack.json', serialize(fixtures)),
  writeIfChanged('data/scheme.schema.json', serialize(z.toJSONSchema(schemeSchema))),
])
console.log('Built ' + verified.length + ' verified and ' + fixtures.length + ' fictional records in separate packs.')
