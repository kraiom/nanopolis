import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { rolldown } from 'rolldown'

const inputs = [
  'src/main.ts',
  'src/game.ts',
  'src/art.ts',
  'src/view.ts',
  'src/levels.ts',
  'tools/edition.js',
  'tools/bake-city.py',
  'tools/pack-game.mjs'
]
const hash = createHash('sha256')
for (const file of inputs) hash.update(readFileSync(file, 'utf8').replaceAll('\r\n', '\n'))
const fingerprint = hash.digest('hex') + '\n'
if (process.argv.includes('--check')) {
  if (readFileSync('release/source.sha256', 'utf8').trim() !== fingerprint.trim()) {
    throw Error('Stale campaign executable. Run npm run pack:game on the licensed workstation.')
  }
  process.exit(0)
}
const game = await rolldown({
  input: 'src/main.ts',
  platform: 'browser',
  external: [/^@fontsource-variable\//, './style.css', 'three'],
  transform: { define: { 'import.meta.env.DEV': 'false' } },
  resolve: { alias: { './assets': resolve('tools/edition.js') } },
  moduleTypes: { '.bin': 'binary', '.mp3': 'binary' }
})
const { output } = await game.generate({ format: 'es', minify: true })
await game.close()
const [entry] = output
if (
  output.length !== 1 ||
  !entry.isEntry ||
  entry.exports.length ||
  !entry.moduleIds.some((id) => id.endsWith('/tools/edition.js'))
) {
  throw Error('Expected one playable Nanopolis entry with no exported assets')
}
writeFileSync('release/nanopolis.js.gz', gzipSync(entry.code))
writeFileSync('release/source.sha256', fingerprint)
