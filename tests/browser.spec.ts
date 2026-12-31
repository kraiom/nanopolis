import { test, expect, type Page } from '@playwright/test'
import { existsSync } from 'node:fs'
async function open(page: Page, url: string) {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url())
  })
  page.on('console', (m) => {
    if (m.type() === 'warning' && m.text().includes('built-in scenery')) errors.push(m.text())
  })
  await page.goto(url)
  await expect(page.locator('canvas')).toBeVisible()
  expect(errors).toEqual([])
  return errors
}
async function place(page: Page, offset: number) {
  const canvas = page.locator('canvas'),
    rect = (await canvas.boundingBox())!
  const unit = Math.min(rect.width / 7.49, rect.height / 6.07)
  await canvas.click({
    position: {
      x: rect.width / 2 + offset * 0.707 * unit,
      y: rect.height / 2 + (0.1 + offset * 0.44) * unit
    }
  })
}
test('production: play, queue, repair, advance, persist, no editor', async ({ page }) => {
  const errors = await open(page, 'http://127.0.0.1:4181/?editor')
  await expect(page.locator('aside')).toHaveCount(0)
  await page.click('#speed')
  await page.click('#speed')
  await page.click('#go')
  await expect(page.locator('#status')).toContainText('waiting')
  await place(page, -1)
  await place(page, 1)
  await expect(page.locator('#next')).toBeVisible({ timeout: 20000 })
  await page.click('#next')
  await page.reload()
  await expect(page.locator('#name')).toHaveText('Garden Bend')
  expect(errors).toEqual([])
})
test('mobile: rotate, undo, music and remembered mute', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const errors = await open(page, '/')
  const audio = page.waitForResponse(
    (r) => r.url().includes('.mp3') && r.request().resourceType() === 'media'
  )
  await place(page, -1)
  expect(decodeURI((await audio).url())).toContain(
    existsSync('local-art/2-Lazy Tides.mp3') ? 'Lazy Tides' : 'Lively_Lumpsucker'
  )
  await expect(page.locator('#road0 b')).toHaveText('1')
  await place(page, -1)
  await page.click('#undo')
  await page.click('#undo')
  await expect(page.locator('#road0 b')).toHaveText('2')
  await page.click('#music')
  await page.reload()
  await expect(page.locator('#music')).toHaveAttribute('aria-pressed', 'false')
  expect(errors).toEqual([])
})
test('editor: paint, validate, playtest, export and reimport', async ({ page }) => {
  const errors = await open(page, '/?editor')
  await page.click('#test')
  await expect(page.locator('#notice')).toContainText('equal numbers')
  await place(page, -1)
  await page.click('[data-tile=w]')
  await place(page, 1)
  await page.click('#test')
  await page.click('#levels')
  await expect(page.locator('aside')).toBeVisible()
  const promise = page.waitForEvent('download')
  await page.click('#export')
  const file = await promise
  await page.selectOption('select', '0')
  await page.locator('[type=file]').setInputFiles(await file.path())
  await expect(page.locator('#title')).toHaveValue('New district')
  await expect(page.locator('.pin')).toHaveCount(2)
  expect(errors).toEqual([])
})

test('Pages uses the eight campaign models and switches music without standalone files', async ({
  page
}) => {
  const looseFiles: string[] = []
  page.on('request', (request) => {
    if (
      /^https?:/.test(request.url()) &&
      /\.(glb|gltf|mp3|wav|bin)(?:[?#]|$)|\/local-art\//i.test(request.url())
    )
      looseFiles.push(request.url())
  })
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = async function () {
      await play.call(this)
      if (this.currentSrc.startsWith('blob:'))
        document.body.dataset.playing = document.querySelector('#track')?.textContent ?? ''
    }
  })
  const errors = await open(page, 'http://127.0.0.1:4181/')
  await expect(page.locator('#scene')).toHaveAttribute('data-models', '8')
  await page.click('#levels')
  await expect(page.locator('body')).toHaveAttribute('data-playing', 'Lazy Tides')
  await page.click('[data-level="2"]')
  await expect(page.locator('body')).toHaveAttribute('data-playing', 'Coastal Daydreams')
  await page.click('#levels')
  await page.click('[data-level="4"]')
  await expect(page.locator('body')).toHaveAttribute('data-playing', 'Sunlit Shores')
  expect(looseFiles).toEqual([])
  expect(errors).toEqual([])
})
