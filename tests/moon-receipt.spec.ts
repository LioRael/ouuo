import { expect, test } from '@playwright/test'
test.use({ viewport: { width: 960, height: 720 }, locale: 'zh-TW' })

test('Moon Receipt opens from the collection and supports keyboard and agent controls', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByRole('link', { name: /Moon Receipt/ }).click()
  await expect(page).toHaveURL(/\/moon-receipt\/$/)
  await page.reload()
  await expect(page).toHaveTitle('Moon Receipt · ouuo')
  const button = page.getByRole('button', { name: 'Fold receipt', exact: true })
  const unfold = page.getByRole('button', {
    name: 'Unfold receipt',
    exact: true,
  })
  const ink = page.getByRole('status')
  await expect(button).toHaveText('Drag either edge inward')
  await expect(page.getByRole('button', { name: 'Reset' })).toHaveText('Reset')
  await page.keyboard.press('Tab')
  await expect(button).toBeFocused()
  await page.keyboard.press('Space')
  await expect(unfold).toBeFocused()
  await expect(unfold).toHaveText('Drag outward to unfold')
  await expect(ink).toHaveText('Mineral water')
  await page.keyboard.press('Enter')
  await expect(ink).toHaveText('One more night')
  await expect(button).toBeFocused()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const labels = await page.evaluate(() =>
    window.ouuoAgent.snapshot().map((entry) => entry.label),
  )
  expect(labels).toEqual(expect.arrayContaining(['Fold receipt', 'Reset']))
  for (const ref of ['Reset', 'Fold receipt', 'Unfold receipt']) {
    const result = await page.evaluate(
      (ref) => window.ouuoAgent.act({ steps: [{ ref, action: 'press' }] }),
      ref,
    )
    expect(result.ok).toBe(true)
    if (ref === 'Fold receipt') await expect(unfold).toBeVisible()
    else
      await expect(ink).toHaveText(
        ref === 'Reset' ? 'Mineral water' : 'One more night',
      )
  }
  await page.keyboard.press('r')
  await expect(ink).toHaveText('Mineral water')
  await page.getByRole('link', { name: 'Back to ouuo' }).click()
  await expect(page).toHaveURL('/')
})

test('canceled drags restore the print, then either edge can fold and unfold again', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/moon-receipt')
  const paper = page.getByRole('main', { name: 'Moon Receipt' })
  const ink = page.getByRole('status')
  await expect(ink).toHaveText('Mineral water')
  for (const action of ['escape', 'blur', 'fold', 'unfold', 'fold', 'unfold']) {
    const opening = action === 'unfold'
    await page.mouse.move(opening ? 560 : 354, 340)
    await page.mouse.down()
    await page.mouse.move(opening ? 680 : 461, 340, { steps: 2 })
    await expect(paper).toHaveAttribute('data-held', 'true')
    if (action === 'escape') await page.keyboard.press('Escape')
    if (action === 'blur')
      await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    if (action === 'escape' || action === 'blur')
      await expect(paper).toHaveAttribute('data-held', 'false')
    await page.mouse.up()
    await expect(paper).toHaveAttribute(
      'data-folded',
      String(action === 'fold'),
    )
    if (action !== 'fold')
      await expect(ink).toHaveText(opening ? 'One more night' : 'Mineral water')
  }
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(ink).toHaveText('Mineral water')
})

test('single touch can reverse in one gesture on a narrow screen', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/moon-receipt/')
  const ink = page.getByRole('status')
  await expect(ink).toHaveText('Mineral water')
  const client = await context.newCDPSession(page)
  const touch = (
    type: 'touchStart' | 'touchMove' | 'touchCancel' | 'touchEnd',
    x?: number,
  ) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: x === undefined ? [] : [{ id: 1, x, y: 300 }],
    })
  const main = page.getByRole('main')
  for (const cancel of [true, false]) {
    await touch('touchStart', 253)
    await touch('touchMove', 175)
    await expect(main).toHaveAttribute('data-held', 'true')
    if (cancel) await touch('touchCancel')
    else {
      await touch('touchMove', 253)
      await expect(ink).toHaveText('One more night')
      await touch('touchEnd')
    }
    await expect(main).toHaveAttribute('data-held', 'false')
    await expect(ink).toHaveText(cancel ? 'Mineral water' : 'One more night')
  }
})
