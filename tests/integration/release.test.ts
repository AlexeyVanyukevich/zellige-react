// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'

// `charter release` bumps each file in `release.files` by replacing the full version. A file it
// lists that does not hold the version, or a copy it cannot see, goes stale at the next release.
const root = fileURLToPath(new URL('../..', import.meta.url))

function read(path: string): string {
  return readFileSync(`${root}/${path}`, 'utf8')
}

const charter = JSON.parse(read('charter.json')) as { release?: { files?: string[] } }
const version = (JSON.parse(read('package.json')) as { version: string }).version
const files: string[] = charter.release?.files ?? []

interface Row {
  path: string
}

const rows: Row[] = files.map((path) => ({ path }))

test('release.files is not empty', () => {
  expect(files.length).toBeGreaterThan(0)
})

describe('release.files', () => {
  test.each(rows)('$path exists and holds the version', ({ path }) => {
    expect(existsSync(`${root}/${path}`), `${path} is listed and missing`).toBe(true)
    expect(read(path)).toContain(version)
  })
})

test("architecture.md's first Version line names the binding's version in full", () => {
  const line = read('docs/architecture.md')
    .split('\n')
    .find((candidate) => candidate.startsWith('Version '))

  expect(line, 'no line begins `Version `').toBeDefined()
  expect(line?.startsWith(`Version ${version} holds`)).toBe(true)
})
