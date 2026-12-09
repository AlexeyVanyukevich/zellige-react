import { createRef } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { Checkbox, type CheckboxProps } from '../../src'

/** The text of each element `aria-describedby` names, in its order. */
function description(element: Element): string[] {
  return (element.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent ?? `missing #${id}`)
}

const digest = (props: Partial<CheckboxProps> = {}) =>
  render(<Checkbox {...props}>Send me the digest</Checkbox>)
const box = () => screen.getByRole<HTMLInputElement>('checkbox', { name: 'Send me the digest' })

interface StartCase {
  name: string
  props: Partial<CheckboxProps>
  expected: boolean
}

const STARTS: readonly StartCase[] = [
  { name: 'no props', props: {}, expected: false },
  { name: 'defaultChecked', props: { defaultChecked: true }, expected: true },
  { name: 'checked', props: { checked: true }, expected: true },
  {
    name: 'checked={false} over defaultChecked',
    props: { checked: false, defaultChecked: true },
    expected: false,
  },
]

describe('the checkbox at first is', () => {
  for (const { name, props, expected } of STARTS) {
    test(`${name}: ${expected ? 'ticked' : 'unticked'}`, () => {
      digest(props)
      expect(box().checked).toBe(expected)
    })
  }
})

describe('toggling', () => {
  test('uncontrolled, two clicks report true then false', () => {
    const onChange = vi.fn()
    digest({ onChange })
    fireEvent.click(box())
    fireEvent.click(box())
    expect(onChange.mock.calls).toEqual([[true], [false]])
    expect(box().checked).toBe(false)
  })

  interface ControlledCase {
    checked: boolean
    reported: boolean
  }
  const CONTROLLED: readonly ControlledCase[] = [
    { checked: false, reported: true },
    { checked: true, reported: false },
  ]
  for (const { checked, reported } of CONTROLLED) {
    test(`controlled at ${checked}, a click reports ${reported} and shows only checked`, () => {
      const onChange = vi.fn()
      digest({ checked, onChange })
      fireEvent.click(box())
      expect(onChange).toHaveBeenCalledWith(reported)
      expect(box().checked).toBe(checked)
    })
  }

  test('disabled, a click neither toggles nor reports', () => {
    const onChange = vi.fn()
    digest({ disabled: true, onChange })
    // The element's own `click()`, as a user's: `fireEvent` dispatches through a disabled input.
    box().click()
    expect(box().disabled).toBe(true)
    expect(box().checked).toBe(false)
    expect(onChange).not.toHaveBeenCalled()
  })
})

interface DescribeCase {
  name: string
  props: Partial<CheckboxProps>
  described: string[]
  invalid: string | null
}

// The description, then the error: React Aria's order, which core's contract records.
const DESCRIBE: readonly DescribeCase[] = [
  { name: 'neither', props: {}, described: [], invalid: null },
  { name: 'a description', props: { description: 'Weekly' }, described: ['Weekly'], invalid: null },
  { name: 'an error', props: { error: 'Tick it' }, described: ['Tick it'], invalid: 'true' },
  {
    name: 'both',
    props: { description: 'Weekly', error: 'Tick it' },
    described: ['Weekly', 'Tick it'],
    invalid: 'true',
  },
]

describe('a checkbox with', () => {
  for (const { name, props, described, invalid } of DESCRIBE) {
    test(`${name} is described in order`, () => {
      digest(props)
      expect(description(box())).toEqual(described)
      expect(box().getAttribute('aria-invalid')).toBe(invalid)
    })
  }

  test('a description is named apart from its label', () => {
    digest({ description: 'Weekly' })
    expect(box().closest('label')?.textContent?.trim()).toBe('Send me the digest')
  })

  test('takes its ref and its own attributes on the input', () => {
    const ref = createRef<HTMLInputElement>()
    digest({ ref, className: 'first', 'data-row': 'one' } as Partial<CheckboxProps>)
    expect(ref.current).toBe(box())
    expect([...box().classList].sort()).toEqual(['first', 'zl-checkbox__input'])
    expect(box().dataset.row).toBe('one')
  })
})
