import { render } from '@testing-library/react'
import { expect, test } from 'vitest'
import { Markdown, UiProvider, type MarkdownProps } from '../../src'
import { canonical } from './contract'

interface Case {
  name: string
  source: string
  headingLevel: MarkdownProps['headingLevel']
  /** The markup inside `div.zl-prose`, as HTML. */
  expected: string
}

const table = (inner: string) =>
  `<div class="zl-prose__scroll" role="group" tabindex="0" aria-label="Table"><table>${inner}</table></div>`
const code = (inner: string) =>
  `<div class="zl-prose__scroll" role="group" tabindex="0" aria-label="Code block"><pre><code>${inner}</code></pre></div>`

// Core's footnote markup, under the prefix `p`: `canonical()` renames ids, so the prefix is free.
const GLYPH = '↩︎'
const ref = (n: number, k = 1) =>
  `<sup><a href="#p-fn-${n}" id="p-fnref-${n}${k > 1 ? `-${k}` : ''}" aria-label="Footnote ${n}">${n}</a></sup>`
const back = (n: number, k = 1) =>
  k === 1
    ? `<a href="#p-fnref-${n}" aria-label="Back to reference ${n}">${GLYPH}</a>`
    : `<a href="#p-fnref-${n}-${k}" aria-label="Back to reference ${n}-${k}">${GLYPH}<sup>${k}</sup></a>`
const note = (n: number, inner: string) => `<li id="p-fn-${n}">${inner}</li>`
const notes = (level: number, inner: string) =>
  `<section class="zl-prose__footnotes"><h${level} class="zl-visually-hidden">Footnotes</h${level}><ol>${inner}</ol></section>`

// Core's `task-list` markup: the label holds the input, one space and the step's inline content.
const task = (done: boolean, inner: string) =>
  `<label><input type="checkbox" disabled${done ? ' checked' : ''} /> ${inner}</label>`

const STOVE =
  'https://example.com/cabins/north/stove-care/d99b16871036a2e7e0d1967ac8fffa46f9ccb709bf5580027d064dee57c3ab32'
const CORE_EXAMPLE = `A cabin holds four guests.[^1] The stove needs dry birch.[^2]\n\nBooking closes in March.[^1]\n\n[^1]: The owner sets the limit.\n\n[^2]: Read ${STOVE}.\n\n    Split the logs in autumn.`

const CASES: readonly Case[] = [
  // Headings
  {
    name: 'a top heading of ## moved down to h4',
    source: '## Top\n\n### Under',
    headingLevel: 4,
    expected: '<h4>Top</h4><h5>Under</h5>',
  },
  {
    name: 'a top heading of #### moved up to h2',
    source: '#### Top\n\n##### Under',
    headingLevel: 2,
    expected: '<h2>Top</h2><h3>Under</h3>',
  },
  {
    name: 'headings past h6 clamped at h6',
    source: '# A\n\n## B\n\n### C',
    headingLevel: 5,
    expected: '<h5>A</h5><h6>B</h6><h6>C</h6>',
  },
  {
    name: "a gap in the source's outline kept",
    source: '# A\n\n### C',
    headingLevel: 2,
    expected: '<h2>A</h2><h4>C</h4>',
  },

  // Tables and code blocks
  {
    name: 'a GFM table in its wrapper',
    source: '| Cabin | Beds |\n| --- | --- |\n| North | 4 |',
    headingLevel: 2,
    expected: table(
      '<thead><tr><th>Cabin</th><th>Beds</th></tr></thead><tbody><tr><td>North</td><td>4</td></tr></tbody>',
    ),
  },
  {
    name: 'an aligned table with no style',
    source: '| Cabin | Beds |\n| :-- | --: |\n| North | 4 |',
    headingLevel: 2,
    expected: table(
      '<thead><tr><th>Cabin</th><th>Beds</th></tr></thead><tbody><tr><td>North</td><td>4</td></tr></tbody>',
    ),
  },
  {
    name: 'a fenced block in its wrapper, its language dropped',
    source: "```js\nbook('north')\n```",
    headingLevel: 2,
    expected: code("book('north')"),
  },

  // Raw HTML
  {
    name: 'inline raw HTML as text',
    source: '<img src=x onerror=alert(1)> and <b>bold</b>',
    headingLevel: 2,
    expected: '<p>&lt;img src=x onerror=alert(1)&gt; and &lt;b&gt;bold&lt;/b&gt;</p>',
  },
  {
    name: 'block raw HTML as text',
    source: '<div onclick="alert(1)">hi</div>',
    headingLevel: 2,
    expected: '&lt;div onclick="alert(1)"&gt;hi&lt;/div&gt;',
  },

  // Links and images
  {
    name: 'a javascript: link as its text',
    source: '[Open](javascript:alert(1))',
    headingLevel: 2,
    expected: '<p>Open</p>',
  },
  {
    name: 'a javascript: link hidden by a tab, as its text',
    source: '[Open](java&#9;script:alert(1))',
    headingLevel: 2,
    expected: '<p>Open</p>',
  },
  {
    name: 'an autolinked javascript: as its text',
    source: '<javascript:alert(1)>',
    headingLevel: 2,
    expected: '<p>javascript:alert(1)</p>',
  },
  {
    name: 'a relative link as its text',
    source: '[Docs](/docs) and [part](#part)',
    headingLevel: 2,
    expected: '<p>Docs and part</p>',
  },
  {
    name: 'an https: link kept, with nothing added',
    source: '[Terms](https://example.com/terms "The terms")',
    headingLevel: 2,
    expected: '<p><a href="https://example.com/terms">Terms</a></p>',
  },
  {
    name: 'an email autolink kept as mailto:',
    source: '<owner@example.com>',
    headingLevel: 2,
    expected: '<p><a href="mailto:owner@example.com">owner@example.com</a></p>',
  },
  {
    name: 'an image as its alt text',
    source: '![A cabin](https://example.com/cabin.png)',
    headingLevel: 2,
    expected: '<p>A cabin</p>',
  },

  // Strikethrough
  {
    name: 'a struck phrase beside a bare URL',
    source: '~~a~~ https://example.com',
    headingLevel: 2,
    expected: '<p><del>a</del> <a href="https://example.com">https://example.com</a></p>',
  },
  {
    name: 'strikethrough holding emphasis and a code span',
    source: '~~**bold** and `code`~~',
    headingLevel: 2,
    expected: '<p><del><strong>bold</strong> and <code>code</code></del></p>',
  },
  {
    name: 'strikethrough holding a link',
    source: '~~[gone](https://example.com)~~',
    headingLevel: 2,
    expected: '<p><del><a href="https://example.com">gone</a></del></p>',
  },
  {
    name: 'strikethrough holding a bare URL, the tildes outside the link',
    source: '~~https://example.com~~',
    headingLevel: 2,
    expected: '<p><del><a href="https://example.com">https://example.com</a></del></p>',
  },
  {
    name: 'strikethrough inside a link',
    source: '[~~gone~~](https://example.com)',
    headingLevel: 2,
    expected: '<p><a href="https://example.com"><del>gone</del></a></p>',
  },
  {
    name: 'strikethrough inside emphasis',
    source: '*~~gone~~*',
    headingLevel: 2,
    expected: '<p><em><del>gone</del></em></p>',
  },
  {
    name: 'a single tilde pair as literal text',
    source: '~a~',
    headingLevel: 2,
    expected: '<p>~a~</p>',
  },
  {
    name: 'single tildes in a sentence as literal text',
    source: '~5 to ~10 minutes',
    headingLevel: 2,
    expected: '<p>~5 to ~10 minutes</p>',
  },
  {
    name: 'a single tilde pair inside a word as literal text',
    source: 'takes ~5 min~ish',
    headingLevel: 2,
    expected: '<p>takes ~5 min~ish</p>',
  },

  // Bare URLs and addresses
  {
    name: 'a bare URL without its final dot',
    source: 'See https://example.com/terms.',
    headingLevel: 2,
    expected: '<p>See <a href="https://example.com/terms">https://example.com/terms</a>.</p>',
  },
  {
    name: 'a bare www. address linked over http',
    source: 'www.example.com',
    headingLevel: 2,
    expected: '<p><a href="http://www.example.com">www.example.com</a></p>',
  },
  {
    name: 'a bare email address linked as mailto:',
    source: 'owner@example.com',
    headingLevel: 2,
    expected: '<p><a href="mailto:owner@example.com">owner@example.com</a></p>',
  },
  {
    name: 'a bare javascript: as its text',
    source: 'javascript:alert(1)',
    headingLevel: 2,
    expected: '<p>javascript:alert(1)</p>',
  },
  {
    name: 'a URL in a code span not linked',
    source: '`https://example.com`',
    headingLevel: 2,
    expected: '<p><code>https://example.com</code></p>',
  },
  {
    name: 'a URL in a fenced block not linked',
    source: '```\nhttps://example.com\n```',
    headingLevel: 2,
    expected: code('https://example.com'),
  },

  // Footnotes
  {
    name: "core's footnotes example",
    source: CORE_EXAMPLE,
    headingLevel: 4,
    expected:
      `<p>A cabin holds four guests.${ref(1)} The stove needs dry birch.${ref(2)}</p>` +
      `<p>Booking closes in March.${ref(1, 2)}</p>` +
      notes(
        4,
        note(1, `<p>The owner sets the limit.${back(1)}${back(1, 2)}</p>`) +
          note(
            2,
            `<p>Read <a href="${STOVE}">${STOVE}</a>.</p><p>Split the logs in autumn.${back(2)}</p>`,
          ),
      ),
  },
  {
    name: 'a footnote with the notes at h2',
    source: 'A.[^1]\n\n[^1]: Note.',
    headingLevel: 2,
    expected: `<p>A.${ref(1)}</p>` + notes(2, note(1, `<p>Note.${back(1)}</p>`)),
  },
  {
    name: 'a footnote with the notes at h6',
    source: 'A.[^1]\n\n[^1]: Note.',
    headingLevel: 6,
    expected: `<p>A.${ref(1)}</p>` + notes(6, note(1, `<p>Note.${back(1)}</p>`)),
  },
  {
    name: "a footnote beside the source's own headings, the notes at headingLevel",
    source: '## Top\n\n### Under\n\nA.[^1]\n\n[^1]: Note.',
    headingLevel: 3,
    expected:
      `<h3>Top</h3><h4>Under</h4><p>A.${ref(1)}</p>` + notes(3, note(1, `<p>Note.${back(1)}</p>`)),
  },
  {
    name: 'a note defined before its reference',
    source: '[^1]: Note.\n\nA.[^1]',
    headingLevel: 2,
    expected: `<p>A.${ref(1)}</p>` + notes(2, note(1, `<p>Note.${back(1)}</p>`)),
  },
  {
    name: 'definitions out of order, numbered by first reference and not by label',
    source: 'A.[^b] B.[^a]\n\n[^a]: first.\n\n[^b]: second.',
    headingLevel: 2,
    expected:
      `<p>A.${ref(1)} B.${ref(2)}</p>` +
      notes(2, note(1, `<p>second.${back(1)}</p>`) + note(2, `<p>first.${back(2)}</p>`)),
  },
  {
    name: 'a third reference to one note',
    source: 'A.[^1] B.[^1] C.[^1]\n\n[^1]: Note.',
    headingLevel: 2,
    expected:
      `<p>A.${ref(1)} B.${ref(1, 2)} C.${ref(1, 3)}</p>` +
      notes(2, note(1, `<p>Note.${back(1)}${back(1, 2)}${back(1, 3)}</p>`)),
  },
  {
    name: 'a note ending in a list, its back links in a paragraph after it',
    source: 'A.[^1]\n\n[^1]: Steps:\n\n    - one\n    - two',
    headingLevel: 2,
    expected:
      `<p>A.${ref(1)}</p>` +
      notes(2, note(1, `<p>Steps:</p><ul><li>one</li><li>two</li></ul><p>${back(1)}</p>`)),
  },
  {
    name: 'a reference inside a kept link, a sup with no a',
    source: '[see[^1]](https://example.com) now\n\n[^1]: Note.',
    headingLevel: 2,
    expected:
      '<p><a href="https://example.com">see<sup id="p-fnref-1">1</sup></a> now</p>' +
      notes(2, note(1, `<p>Note.${back(1)}</p>`)),
  },
  {
    name: 'a reference inside a dropped link, a sup with no a',
    source: '[see[^1]](/docs) now\n\n[^1]: Note.',
    headingLevel: 2,
    expected:
      '<p>see<sup id="p-fnref-1">1</sup> now</p>' + notes(2, note(1, `<p>Note.${back(1)}</p>`)),
  },
  {
    name: 'emphasis and a link in a note',
    source: 'A.[^1]\n\n[^1]: *Mind* the [terms](https://example.com/terms).',
    headingLevel: 2,
    expected:
      `<p>A.${ref(1)}</p>` +
      notes(
        2,
        note(
          1,
          `<p><em>Mind</em> the <a href="https://example.com/terms">terms</a>.${back(1)}</p>`,
        ),
      ),
  },
  {
    name: 'a fragment link as its text beside footnotes',
    source: '[x](#y) A.[^1]\n\n[^1]: Note.',
    headingLevel: 2,
    expected: `<p>x A.${ref(1)}</p>` + notes(2, note(1, `<p>Note.${back(1)}</p>`)),
  },
  {
    name: 'a footnote beside a heading shift, the heading levels as without it',
    source: '## A\n\n### B\n\nText.[^1]\n\n[^1]: Note.',
    headingLevel: 2,
    expected:
      `<h2>A</h2><h3>B</h3><p>Text.${ref(1)}</p>` + notes(2, note(1, `<p>Note.${back(1)}</p>`)),
  },
  {
    name: 'a reference with no definition as text',
    source: 'Text[^9]',
    headingLevel: 2,
    expected: '<p>Text[^9]</p>',
  },
  {
    name: 'a definition no reference cites as nothing',
    source: 'Text.\n\n[^1]: Unused.',
    headingLevel: 2,
    expected: '<p>Text.</p>',
  },

  // Task lists
  {
    name: 'a tight task list with a nested plain list and a code step',
    source: '- [x] done\n- [ ] open\n  - plain\n- [ ] run `npm test`',
    headingLevel: 2,
    expected: `<ul><li>${task(true, 'done')}</li><li>${task(false, 'open')}<ul><li>plain</li></ul></li><li>${task(false, 'run <code>npm test</code>')}</li></ul>`,
  },
  {
    name: 'a loose task list with a second paragraph',
    source: '- [x] done\n\n  more\n\n- [ ] open',
    headingLevel: 2,
    expected: `<ul><li><p>${task(true, 'done')}</p><p>more</p></li><li><p>${task(false, 'open')}</p></li></ul>`,
  },
  {
    name: 'an ordered task list',
    source: '1. [x] done\n2. [ ] open',
    headingLevel: 2,
    expected: `<ol><li>${task(true, 'done')}</li><li>${task(false, 'open')}</li></ol>`,
  },
  {
    name: 'a capital X as done',
    source: '- [X] done',
    headingLevel: 2,
    expected: `<ul><li>${task(true, 'done')}</li></ul>`,
  },
  {
    name: 'a plain item beside a task item',
    source: '- text\n- [ ] step',
    headingLevel: 2,
    expected: `<ul><li>text</li><li>${task(false, 'step')}</li></ul>`,
  },
  {
    name: 'a link kept inside the label',
    source: '- [ ] Read [the terms](https://example.com/terms)',
    headingLevel: 2,
    expected: `<ul><li>${task(false, 'Read <a href="https://example.com/terms">the terms</a>')}</li></ul>`,
  },
  {
    name: 'a link with a dropped scheme as its text inside the label',
    source: '- [ ] Read [the terms](javascript:alert(1))',
    headingLevel: 2,
    expected: `<ul><li>${task(false, 'Read the terms')}</li></ul>`,
  },
  {
    name: 'emphasis and strikethrough in a step',
    source: '- [ ] *a* **b** ~~c~~',
    headingLevel: 2,
    expected: `<ul><li>${task(false, '<em>a</em> <strong>b</strong> <del>c</del>')}</li></ul>`,
  },
  {
    name: 'a footnote reference in a step',
    source: '- [ ] A.[^1]\n\n[^1]: Note.',
    headingLevel: 2,
    expected:
      `<ul><li>${task(false, `A.${ref(1)}`)}</li></ul>` +
      notes(2, note(1, `<p>Note.${back(1)}</p>`)),
  },
  {
    name: 'a task list nested in a task item',
    source: '- [ ] outer\n  - [x] inner',
    headingLevel: 2,
    expected: `<ul><li>${task(false, 'outer')}<ul><li>${task(true, 'inner')}</li></ul></li></ul>`,
  },
  {
    name: 'a task item in an ordered list nested in a list',
    source: '- plain\n  1. [ ] step',
    headingLevel: 2,
    expected: `<ul><li>plain<ol><li>${task(false, 'step')}</li></ol></li></ul>`,
  },
  {
    name: 'raw html in a step as escaped text beside the binding input',
    source: '- [ ] a <input type="checkbox"> b',
    headingLevel: 2,
    expected: `<ul><li>${task(false, 'a &lt;input type="checkbox"&gt; b')}</li></ul>`,
  },

  // Left as text
  {
    name: 'a task marker with no list as a paragraph',
    source: '[ ] step',
    headingLevel: 2,
    expected: '<p>[ ] step</p>',
  },
  {
    name: 'a task marker after the first words as text',
    source: '- step [ ]',
    headingLevel: 2,
    expected: '<ul><li>step [ ]</li></ul>',
  },

  // Text
  {
    name: 'an entity decoded outside a code span and kept inside one',
    source: '`&amp;` and &amp;',
    headingLevel: 2,
    expected: '<p><code>&amp;amp;</code> and &amp;</p>',
  },
  { name: 'an empty source', source: '', headingLevel: 2, expected: '' },
]

function parse(html: string): Element {
  const template = document.createElement('template')
  template.innerHTML = `<div class="zl-prose">${html}</div>`
  return template.content.firstElementChild as Element
}

for (const { name, source, headingLevel, expected } of CASES) {
  test(`${name}, from headingLevel ${headingLevel}`, () => {
    const { container } = render(<Markdown source={source} headingLevel={headingLevel} />)
    const root = container.firstElementChild as Element
    // React writes each text run as its own node; how text is split is not markup.
    root.normalize()

    expect(canonical(root)).toBe(canonical(parse(expected)))
  })
}

test.each(['- [x] step', '- [ ] step'])(
  'the label of %s holds the input, then one space and the text',
  (source) => {
    const { container } = render(<Markdown source={source} headingLevel={2} />)
    const root = container.firstElementChild as Element
    root.normalize()

    const label = root.querySelector('label') as Element
    expect(label.firstChild).toBe(label.querySelector('input'))
    expect(label.childNodes).toHaveLength(2)
    expect(label.childNodes[1]?.nodeType).toBe(Node.TEXT_NODE)
    expect(label.childNodes[1]?.textContent).toMatch(/^ \S/)
  },
)

test('an image makes no request', () => {
  render(<Markdown source="![A cabin](https://example.com/cabin.png)" headingLevel={2} />)

  expect(document.querySelector('img, link[rel="preload"]')).toBeNull()
})

test("the root takes the div's props, and its class after core's", () => {
  const { container } = render(
    <Markdown source="Hi" headingLevel={2} id="plan" className="board__plan" />,
  )

  expect(container.firstElementChild?.outerHTML).toBe(
    '<div id="plan" class="zl-prose board__plan"><p>Hi</p></div>',
  )
})

const NOTE_SOURCE = 'A.[^1]\n\n[^1]: Note.'

function fragmentLinks(container: Element): HTMLAnchorElement[] {
  return Array.from(container.querySelectorAll('a')).filter((a) =>
    a.getAttribute('href')?.startsWith('#'),
  )
}

test('two instances on one page hold each id once, and every fragment href an element', () => {
  const { container } = render(
    <>
      <Markdown source={NOTE_SOURCE} headingLevel={2} />
      <Markdown source={NOTE_SOURCE} headingLevel={2} />
    </>,
  )

  const ids = Array.from(container.querySelectorAll('[id]')).map((element) => element.id)
  const hrefs = fragmentLinks(container).map((a) => (a.getAttribute('href') ?? '').slice(1))
  expect(ids).toHaveLength(4)
  expect(new Set(ids).size).toBe(ids.length)
  expect(hrefs).toHaveLength(4)
  for (const href of hrefs) {
    expect(document.getElementById(href)).not.toBeNull()
    expect(href.startsWith('user-content-')).toBe(false)
    expect(href).not.toBe('footnote-label')
  }
  for (const id of ids) expect(id.startsWith('user-content-')).toBe(false)
})

test('an unrelated re-render keeps the ids', () => {
  const ids = (container: Element) =>
    Array.from(container.querySelectorAll('[id]')).map((element) => element.id)
  const { container, rerender } = render(<Markdown source={NOTE_SOURCE} headingLevel={2} />)
  const before = ids(container)

  rerender(<Markdown source={NOTE_SOURCE} headingLevel={2} className="extra" />)

  expect(before).toHaveLength(2)
  expect(ids(container)).toEqual(before)
})

test.each([
  ['a note ending in a paragraph', 'A.[^1] B.[^1]\n\n[^1]: Limit.', 'Limit. ↩︎ ↩︎2'],
  ['a note ending in a list', 'A.[^1] B.[^1]\n\n[^1]: Limit.\n\n    - one', 'one ↩︎ ↩︎2'],
])('back links are set apart by spaces in %s', (_name, source, expected) => {
  const { container } = render(<Markdown source={source} headingLevel={2} />)

  expect(container.querySelector('li')?.textContent?.replace(/\s+/g, ' ').trim()).toContain(
    expected,
  )
})

test('a footnote carries none of the parser default markup', () => {
  const { container } = render(<Markdown source={CORE_EXAMPLE} headingLevel={4} />)

  for (const forbidden of [
    'data-',
    'user-content',
    'footnote-label',
    'sr-only',
    'aria-describedby',
  ]) {
    expect(container.innerHTML).not.toContain(forbidden)
  }
})

test("the provider's footnote strings label the output", () => {
  const { container } = render(
    <UiProvider strings={{ footnote: 'Note {n}', backToReference: 'Back {n}', footnotes: 'Notes' }}>
      <Markdown source={'A.[^1] B.[^1]\n\n[^1]: Note.'} headingLevel={2} />
    </UiProvider>,
  )

  expect(container.querySelector('a[id$="-fnref-1"]')?.getAttribute('aria-label')).toBe('Note 1')
  expect(container.querySelector('a[id$="-fnref-1-2"]')?.getAttribute('aria-label')).toBe('Note 1')
  expect(
    fragmentLinks(container)
      .map((a) => a.getAttribute('aria-label'))
      .includes('Back 1-2'),
  ).toBe(true)
  expect(container.querySelector('h2.zl-visually-hidden')?.textContent).toBe('Notes')
})

test("a fragment link written in the source is its text, even at the instance's own prefix", () => {
  const { container, rerender } = render(<Markdown source={NOTE_SOURCE} headingLevel={2} />)
  const first = container.querySelector('a[id$="-fnref-1"]')
  const prefix = (first?.id ?? '').slice(0, -'-fnref-1'.length)
  expect(prefix).not.toBe('')

  rerender(
    <Markdown source={`${NOTE_SOURCE}\n\n[x](#${prefix}-fn-1) and [x](#y)`} headingLevel={2} />,
  )

  const links = fragmentLinks(container)
  expect(links.map((a) => a.getAttribute('aria-label'))).toEqual([
    'Footnote 1',
    'Back to reference 1',
  ])
  expect(container.textContent).toContain('x and x')
  expect(document.getElementById(`${prefix}-fn-1`)).not.toBeNull()
})

interface IdCase {
  name: string
  source: string
  /** The ids in document order, after the prefix. */
  ids: readonly string[]
  /** The text of the note with the id after the prefix. */
  note: readonly [id: string, text: string]
  labels: readonly string[]
}

const RAW_IDS: readonly IdCase[] = [
  {
    name: 'two labels written out of order',
    source: 'A.[^b] B.[^a]\n\n[^a]: first.\n\n[^b]: second.',
    ids: ['fnref-1', 'fnref-2', 'fn-1', 'fn-2'],
    note: ['fn-1', 'second.'],
    labels: ['a', 'b'],
  },
  {
    name: 'a word for a label',
    source: 'A.[^note]\n\n[^note]: text.',
    ids: ['fnref-1', 'fn-1'],
    note: ['fn-1', 'text.'],
    labels: ['note'],
  },
]

for (const {
  name,
  source,
  ids,
  note: [noteId, text],
  labels,
} of RAW_IDS) {
  for (const headingLevel of [2, 5] as const) {
    test(`raw ids follow the note's number: ${name}, at h${headingLevel}`, () => {
      const { container } = render(<Markdown source={source} headingLevel={headingLevel} />)

      const found = Array.from(container.querySelectorAll('[id]')).map((element) => element.id)
      const prefix = (found[0] ?? '').slice(0, found[0]?.indexOf('-fnref-1'))
      expect(prefix).not.toBe('')
      expect(found).toEqual(ids.map((id) => `${prefix}-${id}`))
      expect(document.getElementById(`${prefix}-${noteId}`)?.textContent).toContain(text)
      const hrefs = fragmentLinks(container).map((a) => a.getAttribute('href') ?? '')
      for (const value of [...found, ...hrefs]) {
        const rest = value.slice(prefix.length)
        for (const label of labels) expect(rest.split('-')).not.toContain(label)
      }
    })
  }
}
