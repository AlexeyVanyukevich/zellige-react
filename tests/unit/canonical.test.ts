// @vitest-environment jsdom
import { describe, expect, test } from 'vitest'
import { canonical } from '../integration/contract'

interface Case {
  name: string
  html: string
  /** The `href` line the canonical text must hold. */
  line: string
}

const CASES: readonly Case[] = [
  {
    name: 'a fragment naming an id',
    html: '<div><a href="#a">x</a><p id="a">y</p></div>',
    line: '<a href="#id-1">',
  },
  {
    name: 'a fragment naming no id',
    html: '<div><a href="#b">x</a><p id="a">y</p></div>',
    line: '<a href="#missing(b)">',
  },
  {
    name: 'a fragment before and after its id, by first appearance',
    html: '<div><p id="z">y</p><a href="#a">x</a><p id="a">y</p></div>',
    line: '<a href="#id-2">',
  },
  {
    name: 'an href that is not a fragment',
    html: '<div><a href="https://x">x</a><p id="a">y</p></div>',
    line: '<a href="https://x">',
  },
]

describe('canonical renames fragment hrefs', () => {
  for (const { name, html, line } of CASES) {
    test(`${name} → ${line}`, () => {
      const root = document.createElement('div')
      root.innerHTML = html
      const first = root.firstElementChild as Element

      expect(
        canonical(first)
          .split('\n')
          .map((l) => l.trim()),
      ).toContain(line)
    })
  }
})
