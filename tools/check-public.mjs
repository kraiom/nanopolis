import { readFileSync, readdirSync } from 'node:fs'
import { join, relative as relativePath } from 'node:path'

const tracks = ['Hyperfun', 'Lively_Lumpsucker']
const allowed = [
  /^index\.html$/,
  /^NOTICE\.txt$/,
  /^licenses\/(Apache-2\.0|Three|Fredoka|Nunito)\.txt$/,
  /^levels\/[a-z0-9-]+\.json$/,
  /^assets\/(index|GLTFLoader)-[\w-]+\.(js|css)$/,
  /^assets\/(fredoka|nunito)-[\w-]+\.woff2$/
]

for (const file of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (file.isDirectory()) continue
  const path = join(file.parentPath, file.name)
  const relative = relativePath('dist', path).replaceAll('\\', '/')
  if (file.isFile() && allowed.some((pattern) => pattern.test(relative))) continue
  const track = tracks.find((name) => relative.startsWith(`assets/${name}-`))
  if (
    file.isFile() &&
    track &&
    relative.endsWith('.mp3') &&
    readFileSync(path).equals(readFileSync(`src/audio/music/${track}.mp3`))
  )
    continue
  throw Error(`Unexpected public file: ${relative}. Do not deploy.`)
}
