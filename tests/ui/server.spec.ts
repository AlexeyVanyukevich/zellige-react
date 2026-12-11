import { expect, test, type Response } from '@playwright/test'
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { openPlayground } from './playground'

const playground = realpathSync(fileURLToPath(new URL('../../playground', import.meta.url)))

// The suite must load the playground this tree's Vite serves, never one left running elsewhere.
test('every response from the playground names this tree as its root', async ({
  page,
  baseURL,
}) => {
  expect(baseURL).toBeDefined()
  const origin = new URL(baseURL ?? '').origin
  const responses: Response[] = []
  page.on('response', (response) => {
    if (new URL(response.url()).origin === origin) responses.push(response)
  })

  await openPlayground(page)

  expect(responses.some((response) => response.request().resourceType() === 'document')).toBe(true)
  const roots = await Promise.all(
    responses.map(async (response) => {
      const root = await response.headerValue('x-zellige-root')
      return {
        url: response.url(),
        root: root === null ? null : realpathSync(root),
        expected: playground,
      }
    }),
  )
  expect(roots.filter(({ root, expected }) => root !== expected)).toEqual([])
})
