import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
export default defineConfig(({ command, mode }) => {
  const licensed = mode === 'licensed'
  const files =
    (command === 'serve' || licensed) && existsSync('local-art')
      ? readdirSync('local-art')
          .filter((f) => f === 'city.glb' || /^[125]-[a-z ]+\.mp3$/i.test(f))
          .sort()
      : []
  if (licensed && !files.includes('city.glb')) throw Error('Run npm run assets first')
  return {
    base: './',
    build: { outDir: licensed ? 'dist-private' : 'dist' },
    define: { __LOCAL_FILES__: JSON.stringify(files) },
    plugins: licensed
      ? [
          {
            name: 'licensed-art',
            writeBundle() {
              mkdirSync('dist-private/local-art', { recursive: true })
              for (const file of files)
                copyFileSync(`local-art/${file}`, `dist-private/local-art/${file}`)
            }
          }
        ]
      : []
  }
})
