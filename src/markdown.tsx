import type {
  FootnoteDefinition,
  Heading,
  Nodes,
  Paragraph,
  Parent,
  PhrasingContent,
  Root,
} from 'mdast'
import { gfmAutolinkLiteralFromMarkdown } from 'mdast-util-gfm-autolink-literal'
import { gfmFootnoteFromMarkdown } from 'mdast-util-gfm-footnote'
import { gfmStrikethroughFromMarkdown } from 'mdast-util-gfm-strikethrough'
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table'
import { gfmTaskListItemFromMarkdown } from 'mdast-util-gfm-task-list-item'
import { gfmAutolinkLiteral } from 'micromark-extension-gfm-autolink-literal'
import { gfmFootnote } from 'micromark-extension-gfm-footnote'
import { gfmStrikethrough } from 'micromark-extension-gfm-strikethrough'
import { gfmTable } from 'micromark-extension-gfm-table'
import { gfmTaskListItem } from 'micromark-extension-gfm-task-list-item'
import { useId, useMemo, type ComponentPropsWithRef, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import { cx } from './class'
import { substitute, useString, type UiStrings } from './provider'

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export interface MarkdownProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** The Markdown: CommonMark and GFM tables, strikethrough (double tilde only), autolink literals, footnotes and task lists. Untrusted: it decides no element of its own. */
  source: string
  /** The level the source's shallowest heading renders at; deeper ones keep their distance. */
  headingLevel: HeadingLevel
}

/** Core's prose markup for a Markdown string, written by someone the page does not trust. */
export function Markdown({ source, headingLevel, className, ...props }: MarkdownProps) {
  // The element is what is memoised: React skips `ReactMarkdown`'s render, and so the parse, when it
  // is handed the same element. The `div`'s props stay outside it.
  // The prefix of the footnotes' ids, so that two instances on one page never share an id.
  const prefix = useId()
  const parsed = useMemo(
    () => (
      <ReactMarkdown
        remarkPlugins={[
          gfm,
          [headings, headingLevel],
          tasks,
          [footnotes, { prefix, headingLevel }],
        ]}
        components={{ ...COMPONENTS, ...FOOTNOTE_COMPONENTS, ...TASK_COMPONENTS }}
      >
        {source}
      </ReactMarkdown>
    ),
    [source, headingLevel, prefix],
  )
  return (
    <div {...props} className={cx('zl-prose', className)}>
      {parsed}
    </div>
  )
}

// What reaches the DOM. Each takes only what core's markup has, so `react-markdown`'s `node`, a
// link's `title`, a code block's language class and a cell's alignment style are all dropped.
const COMPONENTS: Components = {
  a: ({ href, children }) => (allowed(href) ? <a href={href}>{children}</a> : children),
  // Not loaded: the URL is the source's, and a request to it tells that host who is reading.
  img: ({ alt }) => alt,
  code: ({ children }) => <code>{children}</code>,
  th: ({ children }) => <th>{children}</th>,
  td: ({ children }) => <td>{children}</td>,
  table: ({ children }) => (
    <Scroll name="table">
      <table>{children}</table>
    </Scroll>
  ),
  pre: ({ children }) => (
    <Scroll name="codeBlock">
      <pre>{children}</pre>
    </Scroll>
  ),
}

// Core's wrapper for anything that may be wider than the page. It is a Tab stop whether or not it
// overflows, so a keyboard can always scroll it.
function Scroll({ name, children }: { name: keyof UiStrings; children: ReactNode }) {
  const label = useString(name, undefined)
  return (
    // ZLR-7: the markup is core's, and charter's `section` allowance does not cover a `div` with `role="group"`.
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role, jsx-a11y/no-noninteractive-tabindex -- core's markup (ZLR-7)
    <div className="zl-prose__scroll" role="group" tabIndex={0} aria-label={label}>
      {children}
    </div>
  )
}

const SCHEMES = new Set(['http:', 'https:', 'mailto:'])

// An absolute URL with a scheme the page can follow safely. A relative one would resolve against
// the application's page, not wherever the text was written.
function allowed(href: string | undefined): href is string {
  if (!href || !URL.canParse(href)) return false
  return SCHEMES.has(new URL(href).protocol)
}

interface ParserData {
  micromarkExtensions?: unknown[]
  fromMarkdownExtensions?: unknown[]
}

// GFM's tables, strikethrough (`~~` only), autolink literals, footnotes and task lists, and nothing else of GFM: what
// `remark-gfm` does for all of it. The processor is `unified`'s, which is `react-markdown`'s
// dependency and not this package's, so its data is typed here by the two lists the parser reads.
function gfm(this: { data(): object }) {
  const data = this.data() as ParserData
  ;(data.micromarkExtensions ??= []).push(
    gfmTable(),
    gfmStrikethrough({ singleTilde: false }),
    gfmAutolinkLiteral(),
    gfmFootnote(),
    gfmTaskListItem(),
  )
  ;(data.fromMarkdownExtensions ??= []).push(
    gfmTableFromMarkdown(),
    gfmStrikethroughFromMarkdown(),
    gfmAutolinkLiteralFromMarkdown(),
    gfmFootnoteFromMarkdown(),
    gfmTaskListItemFromMarkdown(),
  )
}

// The shallowest heading becomes `level`; the rest keep their distance from it, up to `h6`.
function headings(level: HeadingLevel) {
  return (tree: Root) => {
    const found: Heading[] = []
    const walk = (node: Nodes) => {
      if (node.type === 'heading') found.push(node)
      if ('children' in node) for (const child of node.children) walk(child)
    }
    walk(tree)
    const top = Math.min(...found.map((heading) => heading.depth))
    for (const heading of found) {
      heading.depth = Math.min(6, heading.depth - top + level) as Heading['depth']
    }
  }
}

// Task lists. The parser's own rendering is not used: it writes a class on the `li` and `ul` and a
// bare `input`, which fails axe's `label` rule. The item's `checked` is cleared, and the first
// paragraph's content is wrapped in a node that renders as an element of a name no source can write,
// so the component below is the only way an `input` reaches the DOM. In a tight list the paragraph is
// unwrapped by the renderer, which leaves the label as the `li`'s first child.
const TASK = 'zl-task'

function tasks() {
  return (tree: Root) => {
    const walk = (node: Nodes) => {
      if (node.type === 'listItem' && typeof node.checked === 'boolean') {
        const done = node.checked
        node.checked = null
        const first = node.children[0]
        if (first?.type === 'paragraph') {
          first.children = [
            tag({ type: 'emphasis', children: first.children }, TASK, { checked: String(done) }),
          ]
        }
      }
      if ('children' in node) for (const child of node.children) walk(child)
    }
    walk(tree)
  }
}

function Task({ checked, children }: { checked?: string; children?: ReactNode }) {
  return (
    <label>
      <input type="checkbox" disabled checked={checked === 'true'} /> {children}
    </label>
  )
}

const TASK_COMPONENTS = { [TASK]: Task }

// Footnotes. The parser's own rendering is not used: its ids follow the source's labels and its
// markup is not core's. Every reference and definition is rewritten here into a node that renders
// as an element of a name no source can write (raw HTML is text), so the footnote components below
// are the only way such markup reaches the DOM, and a source's own link to a fragment never does.
// The properties carry strings, since the labels are read at render time, from `UiProvider`.
const REF = 'zl-footnote-ref'
const BACK = 'zl-footnote-back'
const NOTE = 'zl-footnote-note'
const NOTES = 'zl-footnotes'

interface Note {
  definition: FootnoteDefinition
  /** The references made to it so far. */
  count: number
}

function tag<T extends Nodes>(node: T, hName: string, hProperties: Record<string, string>): T {
  node.data = { hName, hProperties }
  return node
}

function footnotes({ prefix, headingLevel }: { prefix: string; headingLevel: HeadingLevel }) {
  return (tree: Root) => {
    const definitions = new Map<string, FootnoteDefinition>()
    const collect = (parent: Parent) => {
      parent.children = parent.children.filter((child) => {
        if ('children' in child) collect(child)
        if (child.type !== 'footnoteDefinition') return true
        if (!definitions.has(child.identifier)) definitions.set(child.identifier, child)
        return false
      })
    }
    collect(tree)

    const order: Note[] = []
    const byIdentifier = new Map<string, Note>()
    const rewrite = (parent: Parent, inLink: boolean) => {
      parent.children = parent.children.map((child) => {
        if (child.type === 'footnoteReference') {
          const definition = definitions.get(child.identifier)
          // A reference to nothing is the text it was written as.
          if (!definition) return { type: 'text', value: `[^${child.label ?? child.identifier}]` }
          let note = byIdentifier.get(child.identifier)
          if (!note) {
            note = { definition, count: 0 }
            byIdentifier.set(child.identifier, note)
            order.push(note)
          }
          note.count += 1
          const props: Record<string, string> = {
            prefix,
            note: String(order.indexOf(note) + 1),
            repeat: String(note.count),
          }
          // A link cannot hold a link, so a reference inside one is a bare `sup`.
          if (inLink) props['bare'] = 'true'
          return tag({ type: 'emphasis', children: [] }, REF, props)
        }
        if ('children' in child) {
          rewrite(child, inLink || child.type === 'link' || child.type === 'linkReference')
        }
        return child
      })
    }
    rewrite(tree, false)
    // A note's own content may cite more notes, which are numbered after the rest.
    for (let index = 0; index < order.length; index++) {
      const note = order[index]
      if (note) rewrite(note.definition, false)
    }
    if (order.length === 0) return

    const items = order.map(({ definition, count }, index) => {
      const n = String(index + 1)
      const children = [...definition.children]
      const links = Array.from({ length: count }, (_, repeat) =>
        tag({ type: 'emphasis' as const, children: [] }, BACK, {
          prefix,
          note: n,
          repeat: String(repeat + 1),
        }),
      )
      const space = (): PhrasingContent => ({ type: 'text', value: ' ' })
      const last = children.at(-1)
      if (last?.type === 'paragraph') {
        last.children.push(...links.flatMap((link) => [space(), link]))
      } else {
        children.push({
          type: 'paragraph',
          children: links.flatMap((link, at) => (at === 0 ? [link] : [space(), link])),
        } satisfies Paragraph)
      }
      return tag({ type: 'blockquote' as const, children }, NOTE, { prefix, note: n })
    })
    tree.children.push(
      tag({ type: 'blockquote', children: items }, NOTES, { level: String(headingLevel) }),
    )
  }
}

interface FootnoteProps {
  prefix?: string
  note?: string
  repeat?: string
  bare?: string
  level?: string
  children?: ReactNode
}

// U+21A9 then U+FE0E, which asks for the text glyph, as core's markup writes it.
const GLYPH = '↩︎'

const label = (note = '', repeat = '1') => (repeat === '1' ? note : `${note}-${repeat}`)

function Reference({ prefix, note, repeat, bare }: FootnoteProps) {
  const text = useString('footnote', undefined)
  const id = `${prefix}-fnref-${label(note, repeat)}`
  if (bare) return <sup id={id}>{note}</sup>
  return (
    <sup>
      <a href={`#${prefix}-fn-${note}`} id={id} aria-label={substitute(text, note ?? '')}>
        {note}
      </a>
    </sup>
  )
}

function BackLink({ prefix, note, repeat }: FootnoteProps) {
  const text = useString('backToReference', undefined)
  const target = label(note, repeat)
  return (
    <a href={`#${prefix}-fnref-${target}`} aria-label={substitute(text, target)}>
      {GLYPH}
      {repeat === '1' ? null : <sup>{repeat}</sup>}
    </a>
  )
}

function Note({ prefix, note, children }: FootnoteProps) {
  return <li id={`${prefix}-fn-${note}`}>{children}</li>
}

function Notes({ level, children }: FootnoteProps) {
  const text = useString('footnotes', undefined)
  const Heading = `h${level}` as `h${HeadingLevel}`
  return (
    <section className="zl-prose__footnotes">
      <Heading className="zl-visually-hidden">{text}</Heading>
      <ol>{children}</ol>
    </section>
  )
}

const FOOTNOTE_COMPONENTS = {
  [REF]: Reference,
  [BACK]: BackLink,
  [NOTE]: Note,
  [NOTES]: Notes,
}
