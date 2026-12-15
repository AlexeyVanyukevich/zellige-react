import { expect, test } from '@playwright/test'
import { openPlayground } from './playground'

test("by keyboard: the link, the task step's link, then the bare URL, then the table, then the code block", async ({
  page,
}) => {
  await openPlayground(page)
  // A click on the heading starts the Tab order there; the heading itself takes no focus.
  await page.getByRole('heading', { name: 'Markdown', level: 2 }).click()

  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'the booking terms' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'flue permit' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'https://example.com/rates' })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('group', { name: 'Table', exact: true })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('group', { name: 'Code block', exact: true })).toBeFocused()
})

test('task steps are disabled checkboxes named by their text', async ({ page }) => {
  await openPlayground(page)

  const done = page.getByRole('checkbox', { name: 'Order the birch', exact: true })
  const open = page.getByRole('checkbox', { name: 'Check the flue permit', exact: true })
  await expect(done).toBeChecked()
  await expect(done).toBeDisabled()
  await expect(open).not.toBeChecked()
  await expect(open).toBeDisabled()
  await expect(page.locator('.zl-prose').getByRole('checkbox')).toHaveCount(2)
})

test('the plain list holds no paragraph and none of the task steps', async ({ page }) => {
  await openPlayground(page)

  const plain = page.getByRole('listitem').filter({ hasText: 'Sweep the chimney' })
  await expect(plain.locator('p')).toHaveCount(0)
  const list = page.getByRole('list').filter({ hasText: 'Sweep the chimney' }).first()
  await expect(list.getByRole('checkbox')).toHaveCount(0)
})

test('at 320 px, Arrow Right scrolls the focused table and not the page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await openPlayground(page)
  const wrapper = page.getByRole('group', { name: 'Table', exact: true })
  await wrapper.focus()

  await page.keyboard.press('ArrowRight')

  await expect.poll(() => wrapper.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0)
  expect(await page.evaluate(() => window.scrollX)).toBe(0)
})

test('by keyboard: the footnote reference, its note, and back', async ({ page }) => {
  await openPlayground(page)
  await page.getByRole('group', { name: 'Code block', exact: true }).focus()

  await page.keyboard.press('Tab')
  const reference = page.getByRole('link', { name: 'Footnote 1', exact: true })
  await expect(reference).toBeFocused()
  await page.keyboard.press('Enter')
  await expect.poll(() => page.evaluate(() => window.location.hash)).toMatch(/-fn-1$/)

  await page.getByRole('link', { name: 'Back to reference 1', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => page.evaluate(() => window.location.hash)).toMatch(/-fnref-1$/)
})
