import { act, render } from '@testing-library/react'
import { useState } from 'react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { Markdown, UiProvider, type MarkdownProps } from '../../src'

const parses = vi.hoisted(() => ({ count: 0 }))

vi.mock('react-markdown', async (importOriginal) => {
  const real = await importOriginal<typeof import('react-markdown')>()
  const Real = real.default
  return {
    ...real,
    default: (props: Parameters<typeof Real>[0]) => {
      parses.count += 1
      return Real(props)
    },
  }
})

beforeEach(() => {
  parses.count = 0
})

const BASE: MarkdownProps = { source: '## Top\n\n### Under', headingLevel: 2 }

interface Case {
  name: string
  next: MarkdownProps
  parsed: number
  /** The root's markup after the re-render, as HTML. */
  html: string
}

const CASES: readonly Case[] = [
  {
    name: 'a new className',
    next: { ...BASE, className: 'extra' },
    parsed: 1,
    html: '<div class="zl-prose extra"><h2>Top</h2><h3>Under</h3></div>',
  },
  {
    name: 'a new id',
    next: { ...BASE, id: 'doc' },
    parsed: 1,
    html: '<div class="zl-prose" id="doc"><h2>Top</h2><h3>Under</h3></div>',
  },
  {
    name: 'a new source',
    next: { ...BASE, source: '## Other' },
    parsed: 2,
    html: '<div class="zl-prose"><h2>Other</h2></div>',
  },
  {
    name: 'a new headingLevel',
    next: { ...BASE, headingLevel: 4 },
    parsed: 2,
    html: '<div class="zl-prose"><h4>Top</h4><h5>Under</h5></div>',
  },
]

describe('Markdown parses on source and headingLevel only', () => {
  test.each(CASES)('$name', ({ next, parsed, html }) => {
    const { container, rerender } = render(<Markdown {...BASE} />)
    expect(parses.count).toBe(1)
    rerender(<Markdown {...next} />)
    expect(parses.count).toBe(parsed)
    expect(container.innerHTML.replaceAll('>\n<', '><')).toBe(html)
  })
})

test('a parent that re-renders with unrelated state does not parse again', () => {
  function Parent() {
    const [n, setN] = useState(0)
    return (
      <div data-n={n}>
        <button onClick={() => setN((value) => value + 1)}>bump</button>
        <Markdown {...BASE} />
      </div>
    )
  }
  const { container, getByRole } = render(<Parent />)
  for (let n = 1; n <= 3; n++) {
    act(() => getByRole('button').click())
    expect(container.firstElementChild?.getAttribute('data-n')).toBe(String(n))
  }
  expect(parses.count).toBe(1)
})

test('a provider string change still renames the scroll wrapper without a parse', () => {
  const source = '| a |\n| - |\n| b |'
  const { getByRole, rerender } = render(
    <UiProvider strings={{ table: 'Table' }}>
      <Markdown source={source} headingLevel={2} />
    </UiProvider>,
  )
  expect(getByRole('group').getAttribute('aria-label')).toBe('Table')
  rerender(
    <UiProvider strings={{ table: 'Tableau' }}>
      <Markdown source={source} headingLevel={2} />
    </UiProvider>,
  )
  expect(getByRole('group').getAttribute('aria-label')).toBe('Tableau')
  expect(parses.count).toBe(1)
})
