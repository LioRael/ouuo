import { expect, test, type Page } from '@playwright/test'

test.use({ viewport: { width: 640, height: 480 }, reducedMotion: 'reduce' })

async function stripe(page: Page) {
  return page.locator('canvas').evaluate(
    (canvas: HTMLCanvasElement) =>
      new Promise<number[]>((resolve) => {
        requestAnimationFrame(() => {
          const ctx = document.createElement('canvas').getContext('2d')!
          ctx.canvas.width = 640
          ctx.drawImage(canvas, 0, -264)
          resolve(Array.from(ctx.getImageData(0, 0, 640, 1).data))
        })
      }),
  )
}
function changes(before: number[], after: number[]) {
  return Array.from({ length: 5 }, (_, i) => {
    const start = 4 * (120 + 80 * i)
    return after
      .slice(start, start + 320)
      .reduce((sum, value, j) => sum + Math.abs(value - before[start + j]), 0)
  })
}

test('winter opens from the gallery and accepts keyboard and uninterrupted pointer strokes', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: /A Window in Winter/ }).click()
  await expect(page).toHaveTitle('A Window in Winter · ouuo')
  const canvas = page.locator('canvas')
  await expect(canvas).toHaveAccessibleName('Wipe the fog from the window')
  await expect(canvas).toHaveAccessibleDescription(/arrow keys/)
  await expect
    .poll(async () =>
      (await stripe(page)).some((value, i) => i % 4 !== 3 && value > 20),
    )
    .toBe(true)
  const before = await stripe(page)
  await page.keyboard.press('Tab')
  await expect(canvas).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect
    .poll(async () => changes(before, await stripe(page))[3])
    .toBeGreaterThan(400)
  await page.mouse.move(90, 264)
  await page.mouse.down()
  await page.mouse.move(550, 264)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  await expect
    .poll(async () => Math.min(...changes(before, await stripe(page))))
    .toBeGreaterThan(400)
  const wiped = await stripe(page)
  await page.mouse.move(30, 264)
  await page.mouse.down()
  await page.mouse.up()
  await expect
    .poll(async () =>
      (await stripe(page))
        .slice(0, 200)
        .some((v, i) => Math.abs(v - wiped[i]) > 12),
    )
    .toBe(true)
})
