import type { Heading, Nodes, Root } from 'mdast'
import { gfmAutolinkLiteralFromMarkdown } from 'mdast-util-gfm-autolink-literal'
import { gfmStrikethroughFromMarkdown } from 'mdast-util-gfm-strikethrough'
import { gfmTableFromMarkdown } from 'mdast-util-gfm-table'
import { gfmAutolinkLiteral } from 'micromark-extension-gfm-autolink-literal'
import { gfmStrikethrough } from 'micromark-extension-gfm-strikethrough'
import { gfmTable } from 'micromark-extension-gfm-table'
import { useMemo, type ComponentPropsWithRef, type ReactNode } from 'react'
import ReactMarkdown, { type Components } from 'react-markdown'
import { cx } from './class'
import { useString, type UiStrings } from './provider'

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6

export interface MarkdownProps extends Omit<ComponentPropsWithRef<'div'>, 'children'> {
  /** The Markdown: CommonMark and GFM tables, strikethrough (double tilde only) and autolink literals. Untrusted: it decides no element of its own. */
  source: string
  /** The level the source's shallowest heading renders at; deeper ones keep their distance. */
  headingLevel: HeadingLevel
}

/** Core's prose markup for a Markdown string, written by someone the page does not trust. */
export function Markdown({ source, headingLevel, className, ...props }: MarkdownProps) {
  // The element is what is memoised: React skips `ReactMarkdown`'s render, and so the parse, when it
  // is handed the same element. The `div`'s props stay outside it.
  const parsed = useMemo(
    () => (
      <ReactMarkdown remarkPlugins={[gfm, [headings, headingLevel]]} components={COMPONENTS}>
        {source}
      </ReactMarkdown>
    ),
    [source, headingLevel],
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

// GFM's tables, strikethrough (`~~` only) and autolink literals, and nothing else of GFM: what
// `remark-gfm` does for all of it. The processor is `unified`'s, which is `react-markdown`'s
// dependency and not this package's, so its data is typed here by the two lists the parser reads.
function gfm(this: { data(): object }) {
  const data = this.data() as ParserData
  ;(data.micromarkExtensions ??= []).push(
    gfmTable(),
    gfmStrikethrough({ singleTilde: false }),
    gfmAutolinkLiteral(),
  )
  ;(data.fromMarkdownExtensions ??= []).push(
    gfmTableFromMarkdown(),
    gfmStrikethroughFromMarkdown(),
    gfmAutolinkLiteralFromMarkdown(),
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
