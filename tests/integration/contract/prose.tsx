import type { ReactElement } from 'react'
import { Markdown } from '../../../src'

// Each row is the Markdown an agent would write for the example. The document's top heading is
// `#`, rendered at core's `h4`.
const DOCUMENT = `# Booking a cabin

A **confirmed** booking holds the cabin for the *whole* stay. Check the
\`arrival\` date first, then read the
<https://example.com/cabins/north/booking-terms/6f375e1628a7d5af5c11fa555c75604197af6497e527d1f023b80f9ee0384aa3>. Arrival is from ~~2 pm~~ 4 pm.

## Before you arrive

- Pack warm clothes
- Bring food for the stay
  - Dry goods
  - Fresh produce
- Tell the owner when you will arrive

### Steps

1. Choose the dates
2. Confirm the guests
3. Pay the deposit

> The stove burns best with dry birch.

---

| Cabin | Beds |
| ----- | ---- |
| North | 4    |
| South | 2    |

\`\`\`
const cabin = book('north', '2026-12-24')
console.log(cabin.status)
\`\`\`

That is all.
`

const WIDE_TABLE = `| Requirement | Description | Responsible | Milestone | Estimate |
| --- | --- | --- | --- | --- |
| Authentication | Registration | Backend-team | Milestone-one | Two-weeks |
| Authorisation | Permissions | Platform-team | Milestone-two | Three-weeks |
`

const LONG_CODE_LINE = `\`\`\`
const reservation = await bookings.reserve({ cabin: 'north', arrival: '2026-12-24', nights: 7, guests: 4 })
\`\`\`
`

const FOOTNOTES = `A cabin holds four guests.[^1] The stove needs dry birch.[^2]

Booking closes in March.[^1]

[^1]: The owner sets the limit.

[^2]: Read https://example.com/cabins/north/stove-care/d99b16871036a2e7e0d1967ac8fffa46f9ccb709bf5580027d064dee57c3ab32.

    Split the logs in autumn.
`

const TASK_LIST = `- [x] Pack warm clothes
- [ ] Bring food for the stay
  - Dry goods
  - Fresh produce
- [ ] Set the \`arrival\` date

* [x] Book the cabin

  The owner confirms by email.

* [ ] Pay the deposit

1. [x] Choose the dates
2. [ ] Confirm the guests
`

export const ROWS: Record<string, ReactElement> = {
  document: <Markdown source={DOCUMENT} headingLevel={4} />,
  // The hidden "Footnotes" heading is core's `h4`, so the notes' `headingLevel` is 4, as the document's.
  footnotes: <Markdown source={FOOTNOTES} headingLevel={4} />,
  // The example has no heading, so any level renders the same markup.
  'task-list': <Markdown source={TASK_LIST} headingLevel={2} />,
  'wide-table': <Markdown source={WIDE_TABLE} headingLevel={2} />,
  'long-code-line': <Markdown source={LONG_CODE_LINE} headingLevel={2} />,
}
