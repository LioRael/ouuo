import { expect, test } from '@playwright/test'

test('the collection opens the exhibit and offers a way back without WebGPU', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'gpu', { value: undefined }),
  )
  await page.goto('/')
  await page.getByRole('link', { name: /Peel the Aurora/ }).click()
  await expect(page).toHaveURL(/\/peel-the-aurora\/$/)
  await expect(page).toHaveTitle('Peel the Aurora · ouuo')
  await expect(page.getByRole('status')).toContainText('needs WebGPU')
  await page.getByRole('link', { name: 'Back to ouuo' }).click()
  await expect(
    page.getByRole('link', { name: /Peel the Aurora/ }),
  ).toBeVisible()
})

test('peel, cancel, release and request a replay through the shared agent', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/peel-the-aurora/')
  const gpu = await page.evaluate(
    async () => !!(await navigator.gpu?.requestAdapter()),
  )
  test.skip(!gpu, 'No WebGPU adapter in this browser')
  const film = page.locator('canvas')
  await expect(film).toHaveAccessibleName('Peel the Aurora')
  await expect(film).toHaveAccessibleDescription(/Hold Space/)
  await expect(film).toHaveAttribute('tabindex', '0')
  await expect(film).not.toHaveAttribute('data-demo', 'playing')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await expect(film).toBeFocused()
  await page.keyboard.down('Space')
  await expect(film).toHaveAttribute('data-held', 'keyboard')
  await page.keyboard.up('Space')
  await expect(film).not.toHaveAttribute('data-held', 'keyboard')
  const { width, height } = page.viewportSize()!
  const side = Math.min(0.806 * width, 0.79 * height)
  await page.mouse.move(width / 2 + 0.36 * side, height / 2 + 0.46 * side)
  await page.mouse.down()
  await page.mouse.move(width / 2, height / 2, { steps: 4 })
  await expect(film).toHaveAttribute('data-held', 'pointer')
  await page.keyboard.press('Escape')
  await expect(film).not.toHaveAttribute('data-held', 'pointer')
  await page.mouse.up()
  const result = await page.evaluate(() =>
    window.ouuoAgent.act({
      steps: [{ ref: 'Replay the peel', action: 'press' }],
    }),
  )
  expect(result.ok).toBe(true)
  await expect(film).toHaveAttribute('data-demo', 'playing')
  await page.keyboard.press('Escape')
  await expect(film).not.toHaveAttribute('data-demo', 'playing')
})
