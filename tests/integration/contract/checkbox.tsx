import type { ReactElement } from 'react'
import { Checkbox } from '../../../src'

// Each row passes the contract's `id`: React Aria generates the description's and the error's
// ids, and `canonical()` renames ids by order of appearance.
export const ROWS: Record<string, ReactElement> = {
  plain: <Checkbox>Remember me</Checkbox>,
  checked: <Checkbox defaultChecked>Send receipts</Checkbox>,
  described: <Checkbox description="Once a week">Send the digest</Checkbox>,
  invalid: (
    <Checkbox description="Read the terms first" error="Accept the terms to continue">
      Accept the terms
    </Checkbox>
  ),
  disabled: <Checkbox disabled>Archive on close</Checkbox>,
}
