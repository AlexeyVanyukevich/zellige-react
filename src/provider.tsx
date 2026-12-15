import { createContext, useContext, useMemo, type ReactNode } from 'react'

/** The kit's only own text. Everything else a component shows comes from its props. */
export interface UiStrings {
  close: string
  retry: string
  loading: string
  /** The name of the scroll wrapper around a table in rendered Markdown. */
  table: string
  /** The name of the scroll wrapper around a code block in rendered Markdown. */
  codeBlock: string
  /** The hidden heading over the notes of rendered Markdown. */
  footnotes: string
  /** The name of a footnote reference in rendered Markdown; `{n}` is the note's number, or `1-2` for a repeat. */
  footnote: string
  /** The name of a note's back link in rendered Markdown; `{n}` is the note's number, or `1-2` for a repeat. */
  backToReference: string
}

const DEFAULTS: UiStrings = {
  close: 'Close',
  retry: 'Retry',
  loading: 'Loading…',
  table: 'Table',
  codeBlock: 'Code block',
  footnotes: 'Footnotes',
  footnote: 'Footnote {n}',
  backToReference: 'Back to reference {n}',
}

const Strings = createContext<UiStrings>(DEFAULTS)

/** Sets the kit's strings for everything inside; a nested provider overrides only what it names. */
export function UiProvider({
  strings,
  children,
}: {
  strings: Partial<UiStrings>
  children: ReactNode
}) {
  const outer = useContext(Strings)
  const value = useMemo(() => ({ ...outer, ...strings }), [outer, strings])
  return <Strings value={value}>{children}</Strings>
}

/** One of the kit's strings: a component's own prop, else the nearest provider's, else the default. */
export function useString(name: keyof UiStrings, own: string | undefined): string {
  const strings = useContext(Strings)
  return own ?? strings[name]
}

/** Replaces every `{n}` of a string template by a footnote's label, `1` or `1-2`. */
export function substitute(template: string, label: string): string {
  return template.replaceAll('{n}', () => label)
}
