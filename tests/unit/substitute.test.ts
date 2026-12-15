import { describe, expect, test } from 'vitest'
import { substitute } from '../../src/provider'

interface Case {
  name: string
  template: string
  label: string
  expected: string
}

const CASES: readonly Case[] = [
  { name: 'one placeholder', template: 'Footnote {n}', label: '1', expected: 'Footnote 1' },
  { name: 'two placeholders', template: '{n} of {n}', label: '2', expected: '2 of 2' },
  { name: 'no placeholder', template: 'Footnotes', label: '1', expected: 'Footnotes' },
  {
    name: 'a label of the form 1-2 inserted whole',
    template: 'Back to reference {n}',
    label: '1-2',
    expected: 'Back to reference 1-2',
  },
  { name: 'a placeholder alone', template: '{n}', label: '3', expected: '3' },
]

describe('substitute', () => {
  for (const { name, template, label, expected } of CASES) {
    test(`${name} → "${expected}"`, () => {
      expect(substitute(template, label)).toBe(expected)
    })
  }
})
