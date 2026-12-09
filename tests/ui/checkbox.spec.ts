import { expect, test } from '@playwright/test'
import { openPlayground } from './playground'

test.beforeEach(async ({ page }) => {
  await openPlayground(page)
})

test('by keyboard: Space ticks and unticks, a failed send focuses the checkbox, a good one is announced, a disabled one is skipped', async ({
  page,
}) => {
  const rules = page.getByRole('checkbox', { name: 'I agree to the house rules' })
  const digest = page.getByRole('checkbox', { name: 'Send me the digest' })
  const archive = page.getByRole('checkbox', { name: 'Archive on close' })
  const send = page.getByRole('button', { name: 'Send the agreement' })

  // Tab alone from the top of the page reaches the required checkbox.
  for (let stops = 0; stops < 80; stops += 1) {
    if (await rules.evaluate((node) => node === document.activeElement)) break
    await page.keyboard.press('Tab')
  }
  await expect(rules).toBeFocused()
  await page.keyboard.press('Space')
  await expect(rules).toBeChecked()
  await page.keyboard.press('Space')
  await expect(rules).not.toBeChecked()

  await page.keyboard.press('Tab')
  await expect(send).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(rules).toBeFocused()
  await expect(rules).toHaveAttribute('aria-invalid', 'true')
  await expect(rules).toHaveAccessibleDescription('Agree to the house rules to continue')

  await page.keyboard.press('Space')
  await expect(rules).toBeChecked()
  await expect(rules).not.toHaveAttribute('aria-invalid')
  await page.keyboard.press('Tab')
  await expect(send).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(page.getByRole('status').filter({ hasText: 'Agreement sent' })).toBeVisible()

  // Focus is still on the send button. Past the Notice is the digest, one stop; the disabled
  // checkbox after it has none, so the next stop is the first button of the next section.
  await expect(send).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(digest).toBeFocused()
  await expect(digest).toHaveAccessibleDescription('Once a week, on Monday')
  await expect(archive).toBeDisabled()
  await page.keyboard.press('Tab')
  await expect(archive).not.toBeFocused()
  await expect(page.getByRole('button', { name: 'Load the issues' })).toBeFocused()
})
