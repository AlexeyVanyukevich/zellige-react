import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { expect, test } from 'vitest'
import { UiProvider, type UiStrings } from '../../src'
import { useString } from '../../src/provider'

function Probe({ name, own }: { name: keyof UiStrings; own: string | undefined }) {
  return <output>{useString(name, own)}</output>
}

interface Case {
  name: string
  string: keyof UiStrings
  /** The providers around the probe, outermost first; none means no provider at all. */
  providers: readonly Partial<UiStrings>[]
  own: string | undefined
  expected: string
}

const CASES: readonly Case[] = [
  { name: 'no provider', string: 'close', providers: [], own: undefined, expected: 'Close' },
  { name: 'no provider', string: 'retry', providers: [], own: undefined, expected: 'Retry' },
  { name: 'no provider', string: 'loading', providers: [], own: undefined, expected: 'Loading…' },
  { name: 'no provider', string: 'table', providers: [], own: undefined, expected: 'Table' },
  {
    name: 'no provider',
    string: 'codeBlock',
    providers: [],
    own: undefined,
    expected: 'Code block',
  },
  {
    name: 'no provider',
    string: 'footnotes',
    providers: [],
    own: undefined,
    expected: 'Footnotes',
  },
  {
    name: 'no provider',
    string: 'footnote',
    providers: [],
    own: undefined,
    expected: 'Footnote {n}',
  },
  {
    name: 'no provider',
    string: 'backToReference',
    providers: [],
    own: undefined,
    expected: 'Back to reference {n}',
  },
  {
    name: "the provider's value",
    string: 'footnotes',
    providers: [{ footnotes: 'Примечания' }],
    own: undefined,
    expected: 'Примечания',
  },
  {
    name: "the provider's value",
    string: 'footnote',
    providers: [{ footnote: 'Примечание {n}' }],
    own: undefined,
    expected: 'Примечание {n}',
  },
  {
    name: "the provider's value",
    string: 'backToReference',
    providers: [{ backToReference: 'Назад к {n}' }],
    own: undefined,
    expected: 'Назад к {n}',
  },
  {
    name: 'an inner provider over an outer one, for what it names',
    string: 'footnotes',
    providers: [{ footnotes: 'Заметки' }, { footnotes: 'Сноски' }],
    own: undefined,
    expected: 'Сноски',
  },
  {
    name: 'an inner provider over an outer one, for what it names',
    string: 'footnote',
    providers: [{ footnote: 'Заметка {n}' }, { footnote: 'Сноска {n}' }],
    own: undefined,
    expected: 'Сноска {n}',
  },
  {
    name: 'an inner provider over an outer one, for what it names',
    string: 'backToReference',
    providers: [{ backToReference: 'К {n}' }, { backToReference: 'Назад {n}' }],
    own: undefined,
    expected: 'Назад {n}',
  },
  {
    name: "the provider's value",
    string: 'table',
    providers: [{ table: 'Таблица' }],
    own: undefined,
    expected: 'Таблица',
  },
  {
    name: "the provider's value",
    string: 'codeBlock',
    providers: [{ codeBlock: 'Код' }],
    own: undefined,
    expected: 'Код',
  },
  {
    name: "the provider's value",
    string: 'close',
    providers: [{ close: 'Закрыть' }],
    own: undefined,
    expected: 'Закрыть',
  },
  {
    name: 'a provider that leaves the string alone',
    string: 'retry',
    providers: [{ close: 'Закрыть' }],
    own: undefined,
    expected: 'Retry',
  },
  {
    name: 'the own prop over the provider',
    string: 'loading',
    providers: [{ loading: 'Загрузка…' }],
    own: 'Loading the board…',
    expected: 'Loading the board…',
  },
  {
    name: 'the own prop with no provider',
    string: 'retry',
    providers: [],
    own: 'Try again',
    expected: 'Try again',
  },
  {
    name: 'an inner provider over an outer one, for what it names',
    string: 'close',
    providers: [{ close: 'Закрыть', retry: 'Повторить' }, { close: 'Скрыть' }],
    own: undefined,
    expected: 'Скрыть',
  },
  {
    name: "the outer provider's value where the inner one is silent",
    string: 'retry',
    providers: [{ close: 'Закрыть', retry: 'Повторить' }, { close: 'Скрыть' }],
    own: undefined,
    expected: 'Повторить',
  },
]

for (const { name, string, providers, own, expected } of CASES) {
  test(`${string}: ${name} → "${expected}"`, () => {
    const probe: ReactNode = <Probe name={string} own={own} />
    render(
      providers.reduceRight<ReactNode>(
        (inner, strings) => <UiProvider strings={strings}>{inner}</UiProvider>,
        probe,
      ),
    )

    expect(screen.getByRole('status').textContent).toBe(expected)
  })
}
