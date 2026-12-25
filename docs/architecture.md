# Architecture

What `@zellige/react` is today. This document is authoritative for that: where it and the design
record disagree, this one is right. The design record,
[`docs/superpowers/specs/2026-10-14-zellige-react-design.md`](superpowers/specs/2026-10-14-zellige-react-design.md),
says **why** the binding has the shape it does; read it for reasons, never for behaviour. Known
defects that were found and not yet fixed are the repository's open GitHub issues, not here.

Roles used below:

- **Core** — `@zellige/core`, in its own repository: the tokens, the CSS and each component's
  reference markup in `contract/`. Every class, token and element the binding renders is core's.
- **An application** — anything that installs both packages, loads core's CSS and renders the
  binding's components.

Version 0.5.1 holds the eleven components of core 0.6 — Button, Field with Input, Select and
Textarea, RadioGroup with Radio, Checkbox, Card, Badge, Notice, Empty / Loading / Trouble, Dialog, Tabs,
and Markdown for core's prose — plus `UiProvider` and `buttonClass`. It ships no CSS.

## What ships

One entry, `@zellige/react`: `package.json`'s `exports` maps `"."` to `dist/index.js` and its
`dist/index.d.ts`, and `files` ships `dist/` alone. `tsc -p tsconfig.build.json` compiles `src/`
to ES modules with declarations; it is the `prepare` script, so an install over git builds it.
Relative imports in `dist/` carry no extension, as the source's do: the output is for an
application's bundler, not for Node.

| Dependency                                                                    | Kind                       | Range                        |
| ----------------------------------------------------------------------------- | -------------------------- | ---------------------------- |
| `react-aria`, `react-stately`                                                 | Dependency                 | Exactly 3.53.1 and 3.51.0    |
| `react-markdown`, `micromark-extension-gfm-table`, `mdast-util-gfm-table`     | Dependency                 | Exactly 10.1.0, 2.1.2, 2.0.0 |
| `micromark-extension-gfm-strikethrough`, `mdast-util-gfm-strikethrough`       | Dependency                 | Exactly 2.1.0, 2.0.1         |
| `micromark-extension-gfm-autolink-literal`, `mdast-util-gfm-autolink-literal` | Dependency                 | Exactly 2.1.0, 2.1.0         |
| `micromark-extension-gfm-footnote`, `mdast-util-gfm-footnote`                 | Dependency                 | Exactly 2.1.0, 2.1.0         |
| `micromark-extension-gfm-task-list-item`, `mdast-util-gfm-task-list-item`     | Dependency                 | Exactly 2.1.0, 2.0.1         |
| `react`, `react-dom`                                                          | Peer                       | `^19.0.0`                    |
| `@zellige/core`                                                               | Peer, and dev at a git tag | `~0.6.0`; dev `#v0.6.1`      |

`react-stately` 3.51.0 is the version `react-aria` 3.53.1 itself depends on. Both are exact
because core's Tabs and radio group contracts record 3.53.1's attributes; raising them is a commit of its own,
with the contract test run against the new version. The Markdown parsers are exact for the same
reason: what they emit is held to core's prose contract, and to the binding's own rows for
untrusted input.

An application imports core's CSS itself: `@zellige/core/tokens.css`, then `@zellige/core/zl.css`
or the `@zellige/core/css/<file>.css` files it picks.

## Conventions

- **Props extend the root element's** (`ComponentPropsWithRef<'button'>` and so on). The rest
  are spread onto the root, `className` is appended to the kit's classes by `cx` in
  `src/class.ts`, and `ref` is a prop. **`Radio` and `Checkbox` are the exceptions**: their props, `ref`
  and `className` go to their input, the element an application focuses after a failed submit, as
  Field's controls' do; their wrapper and label are core's and take none.
- **Behaviour is borrowed.** Dialog's is the platform's `<dialog>`; Tabs', RadioGroup's and Checkbox's
  are React Aria's hooks with React Stately's state. No component writes a keyboard model of its own.
- **The kit's only own text** is `close`, `retry`, `loading`, `table`, `codeBlock`, `footnotes`,
  `footnote` and `backToReference`, defaulting to `Close`, `Retry`, `Loading…`, `Table`,
  `Code block`, `Footnotes`, `Footnote {n}` and `Back to reference {n}`. `<UiProvider
strings={…}>` sets any of them for everything inside; a nested provider overrides only what it
  names. A component's own prop (`closeLabel`, `retryLabel`, `label`) wins over every provider;
  `table`, `codeBlock` and the three footnote strings have none. Components read them through
  `useString` in `src/provider.tsx`, which returns the raw value: `footnote` and
  `backToReference` are templates, and `substitute()` in the same file (not exported from the
  package) replaces every `{n}` by the note's label, `1` or `1-2`. Only `Markdown` uses it.
- **A `jsx-a11y` finding is fixed, not silenced.** The one `oxlint-disable` comment in `src/` is
  on an element that is core's: prose's scroll wrapper (ZLR-7); charter's allowance for a
  `<section>` does not reach core's `div role="group"`.

## Components

| Component                     | Root                                  | Props beyond the root's                                                                                               |
| ----------------------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `Button`                      | `button`, `type="button"`             | `variant?`, `busy?`                                                                                                   |
| `Field`                       | `div.zl-field`                        | `label`, `hint?`, `error?`; one control as children                                                                   |
| `Input`, `Select`, `Textarea` | the native control                    | —                                                                                                                     |
| `RadioGroup`                  | `div.zl-radio-group`                  | `label`, `description?`, `error?`, `value?`, `defaultValue?`, `onChange?`, `name?`, `disabled?`; `Radio`s as children |
| `Radio`                       | `div.zl-radio`; props to its input    | `value`, `description?`; the label as children                                                                        |
| `Checkbox`                    | `div.zl-checkbox`; props to its input | `checked?`, `defaultChecked?`, `onChange?(checked)`, `description?`, `error?`; the label as children                  |
| `Card`                        | `div.zl-card`                         | —                                                                                                                     |
| `Badge`                       | `span.zl-badge`                       | `tone?`: neutral, accent, success, warning, danger                                                                    |
| `Notice`                      | `div`, `role` by tone                 | `tone?`: info (`status`), danger (`alert`); `title?`                                                                  |
| `Empty`                       | `div.zl-empty`                        | `title`; children as the body                                                                                         |
| `Loading`                     | `output`, implicitly `status`         | `label?`                                                                                                              |
| `Trouble`                     | `div` with `role="alert"`             | `title`, `detail?`, `onRetry?`, `retryLabel?`                                                                         |
| `Dialog`                      | `dialog.zl-dialog`                    | `open`, `onClose`, `title`, `placement?`, `footer?`, `closeLabel?`                                                    |
| `Tabs`                        | `div.zl-tabs`                         | `label`, `items`, `value?`, `defaultValue?`, `onChange?`                                                              |
| `Markdown`                    | `div.zl-prose`; no `children`         | `source`, `headingLevel` (1–6)                                                                                        |

`buttonClass(variant?, extra?)` returns core's button classes for an element that is not a
`<button>`, such as an application's router link.

### Button

`type` defaults to `"button"`. `busy` sets `aria-busy="true"`; the button stays focusable, and a
click neither calls `onClick` nor does its default, so a busy submit button does not submit
again.

### Field and its controls

`Field` makes the control's id with `useId` and passes it, the description and the validity
through context. `Input`, `Select` and `Textarea` take `id`, `aria-describedby` (the hint's id,
then the error's) and `aria-invalid="true"` (only with an `error`) from it. Any of the three set
on the control wins; a control's own `id` is reported back to the field, so the `<label for>`
still names it. Each control works without a field and takes `ref`, which is how an application
focuses the first invalid control after a failed submit. The binding never moves focus or
announces an error itself.

### RadioGroup

`useRadioGroup` and `useRadio` from `react-aria`, with `useRadioGroupState` from `react-stately`,
spread onto core's markup; the state reaches each `Radio` through a context, and a `Radio` outside
a group throws "Radio must be inside a RadioGroup". Controlled when `value` is given (`null`
checks none); otherwise it starts at `defaultValue`, or with none checked. `onChange` receives
the checked radio's `value`. `name` is React Aria's generated one unless given; the contract rows
give core's.

- `error` is React Aria's `isInvalid` and `errorMessage`, with `validationBehavior: 'aria'`, so
  the browser's own validation never runs. As with Field, the application sets it and moves focus,
  through a `ref` on a `Radio`.
- Each radio is described by its own description, the group's error, then the group's
  description. A radio's description is rendered beside its `<label>`, with `useRadio`'s
  `descriptionProps` and their `ref`: React Aria lists the description in the input's
  `aria-describedby` only once that ref has seen it rendered.
- From React Aria: the group is one tab stop, the checked radio or the first; Down and Right move
  to the next radio, Up and Left to the previous, wrapping at both ends, and check it. React Aria
  swaps Right and Left in a right-to-left locale only for a horizontal group, and core's is
  vertical, so they keep their meaning there.

### Checkbox

`useCheckbox` from `react-aria` with `useToggleState` from `react-stately`, spread onto core's
markup. Controlled when `checked` is given; otherwise it starts at `defaultChecked`, or unticked.
`onChange` receives the new `checked`, in both modes. There is no indeterminate state and no
group.

- `error` is React Aria's `isInvalid` and `errorMessage`, with `validationBehavior: 'aria'`. The
  application sets it and moves focus, through a `ref`; the binding never does.
- The input is described by the description, then the error. Both are `p`s beside the `<label>`,
  rendered with `descriptionProps` and `errorMessageProps` and their `ref`s: React Aria lists each
  in `aria-describedby` only once its ref has seen it rendered.
- `disabled` is React Aria's `isDisabled` and the input's native `disabled`.
- From React Aria and the platform: one tab stop; Space and a click on the label toggle it. The
  file has no key or pointer handler.

### Notice and the status states

Notice, Loading and Trouble are live regions on their own root. A live region announces what is
written into it, not reliably what it was mounted with, so an application that announces an
outcome keeps the component mounted and changes its title or children. Empty announces nothing.
Trouble renders its retry button only with `onRetry`; a retry usually unmounts that button, and
the application moves focus, as the playground does to the region's heading.

### Dialog

The `<dialog>` is always rendered; `open` drives it.

- `open` turning true calls `showModal()` and then focuses the frame. Turning false, or
  unmounting, calls `close()`; the platform returns focus to the opener. An unmounted dialog is
  already detached when its cleanup runs, and the platform returns no focus from a detached
  one, so the cleanup focuses the element that was active when the dialog opened.
- A dialog mounted with `open` already true, as in `{open && <Dialog open …>}`, stays open under
  `StrictMode`, whose extra effect and cleanup would otherwise call `onClose`. A browser journey
  covers it, and covers a dialog unmounted by `onClose`.
- Escape: the `cancel` event is prevented and calls `onClose`. The application's state alone
  closes the dialog.
- A `close` the binding did not make — a browser closing the dialog on its own, as Chrome does
  after repeated Escape presses — calls `onClose` while `open` is still true. The binding marks
  its own `close()` calls so their `close` events are not taken for the browser's.
- Backdrop: `pointerdown` records whether its target was the `<dialog>` itself, which core's CSS
  makes the backdrop, and `click` calls `onClose` only when both were. A press that began inside
  and ended on the backdrop does not close it, nor does the tap that opened the dialog.
- The title is core's `h2`, named to the dialog by `aria-labelledby`. The head and foot are
  `div`s; the foot is rendered only with `footer`, where a submit button names its form with
  `form`.

The listeners are added once with `addEventListener` and read the latest props through a ref.

### Tabs

`useTabList`, `useTab` and `useTabPanel` from `react-aria`, with `useTabListState` from
`react-stately`, spread onto core's markup. `items` (`{ id, label, panel }[]`) becomes React
Stately's collection inside the component. Controlled when `value` is given; otherwise it starts
at `defaultValue` or the first item. `onChange` receives the selected item's `id`.

From React Aria: activation follows focus; only the selected tab is in the tab order; the arrow
keys move and wrap, following the locale's direction, and `Home` and `End` go to the ends; only
the selected panel is rendered, and it takes `tabindex="0"` only when it holds nothing focusable.
React Aria reads the direction from its `I18nProvider` locale, not from the DOM's `dir`: a
right-to-left application wraps itself in `I18nProvider` from `react-aria`, which the binding does
not re-export.

### Markdown

`react-markdown` parses `source` as CommonMark plus GFM tables, strikethrough (double tilde only,
`~~text~~`, rendered as `<del>`) and autolink literals (bare `http://`, `https://`, `www.` and
email addresses, each passing the same scheme filter as a written link), footnotes and task
lists. A remark plugin in
`src/markdown.tsx` adds them from the `micromark-extension-gfm-*` and `mdast-util-gfm-*` packages
of the dependency table, and nothing else of GFM. `<del>` is the native element with no class or
attribute, as core's prose contract renders it. The parse is memoised on `source`, `headingLevel` and the
instance's id prefix (`useId`, called once at the top of `Markdown`): a re-render with all three
unchanged does not parse again, whatever the other props are. No state; not a live region.

- **Headings**: a second remark plugin renders the source's shallowest heading at
  `headingLevel` and every other at the same distance from it, capped at `h6`. Gaps in the
  source's outline are kept.
- **Footnotes**: the parser's own rendering is not used, since its ids follow the source's labels
  and its markup is not core's. A third remark plugin, after the heading shift, takes every
  footnote definition out of the tree and rewrites every reference into a node that renders as an
  element no source can write (raw HTML is text), so only the binding's own components
  produce footnote markup. Notes are numbered from 1 by first reference, whatever the labels or
  the order of the definitions, and the ids follow that number under the instance's generated
  prefix: `<prefix>-fnref-<n>` (`-<k>` for the k-th repeat) and `<prefix>-fn-<n>`. The prefix
  makes two instances on one page distinct. The markup is core's: a reference is
  `sup > a[href][id][aria-label]`, the notes are the last child of the prose, a
  `section.zl-prose__footnotes` holding a `zl-visually-hidden` heading at `headingLevel` (not at
  the source's headings, which the shift has already placed) and an `ol` of `li`s, and each
  note's last paragraph ends with one `↩︎` back link per reference, in a paragraph of its own
  after a note that ends in a list. A reference with no definition stays text, and a definition
  no reference cites renders nothing. A reference inside a source link is a `sup` with the id and
  no `a`, since a link cannot hold a link, and the back link still points to it. The three texts
  are read at render time through `useString`, so a provider change relabels the notes without a
  parse.
- **Task lists**: `- [ ] step` and `- [x] step` (or `[X]`), first in an item's first paragraph and
  followed by text, render as core's `task-list` markup. The parser's own rendering is not used
  (it writes `task-list-item` and `contains-task-list` classes and a bare `input`): a remark plugin
  before the footnotes one clears the item's `checked` and wraps the first paragraph's inline content
  in a node that renders as an element no source can write, so only the binding's own component
  writes the `input`. The markup is `label > input[type=checkbox][disabled]` (plus `checked` for a
  done step), one space, then the paragraph's inline content, with no attribute on the label, the
  list or the item. In a tight list the `label` is the `li`'s first child; in a loose list it is the
  only child of the first `p`; a nested list or a second paragraph follows as a sibling outside it.
  The label wraps the text because a bare `input` fails axe's `label` rule, and it names the box.
  A link in a step stays inside the label, so the name holds the link's text (`Order [the birch](…)`
  is named "Order the birch"); the link is still a Tab stop, in document order. A screen reader
  exposes each box as a checkbox with that name, checked or not checked, and unavailable
  (disabled); a disabled box is not a Tab stop, so it is reached with the reader's own browse
  commands. Text that is not a task item (`[ ] step` as a paragraph, `- step [ ]`) stays text.
- **The source is untrusted**, and `react-markdown`'s `components` decide what reaches the DOM:
  - Raw HTML, inline or block, is text: `react-markdown` turns `raw` nodes into text by default.
  - A link keeps its `a` only when `new URL(href)` parses and its protocol is `http:`, `https:`
    or `mailto:`; otherwise it is its children. Relative links, fragment links included, are
    dropped too: the only `a` with a fragment `href` is one the footnote components write. The `a` takes
    `href` alone, so a Markdown link title is dropped. `react-markdown`'s default
    `urlTransform` stays on before this.
  - An image is its alt text: no `img`, and so no request and no preload `<link>`.
  - `code` drops the fence's `language-*` class; `th` and `td` drop the alignment `style`.
- **Scroll wrappers**: each `table` and `pre` is wrapped in core's
  `div.zl-prose__scroll`, `role="group"`, `tabindex="0"`, named by the `table` or `codeBlock`
  string. Each is a Tab stop whether or not it overflows.

## The contract test

`tests/integration/contract.test.tsx` holds the binding to core's `contract/*.html`, read from the
installed `@zellige/core` through its `exports`.

- Each file is split on its `<!-- example: <name> -->` comments. `tests/integration/contract/<component>.tsx`
  exports `ROWS`, one element per example name, rendered in jsdom.
- Both sides are reduced by `canonical()` in `tests/integration/contract.ts` to one line per
  element and text node: the tag name; every attribute except `data-*`, sorted, with `class` as
  a sorted set; text with whitespace collapsed. Ids are renamed by order of first appearance, and
  `for`, `aria-labelledby`, `aria-describedby` and `aria-controls` with them, and so is the
  fragment of an `href` that starts with `#`, so a reference to a missing id fails (it reads
  `#missing(x)`).
- A contract file with no rows file fails, an example with no row fails, a row with no example
  fails, and a rows file with no contract file fails. A core release that adds or renames an
  example therefore fails here until the binding follows.
- Dialog's rows render `open={false}`: the contract has no `open` attribute. Button's `link`
  example is rendered as an application would, `<a className={buttonClass()}>`. Prose's rows are
  `Markdown` with the source an agent would write, the `document` one's top heading at
  `headingLevel={4}`, and so is the `footnotes` one's, since core renders its hidden "Footnotes" heading
  as `h4`.

## The playground

A React page in `playground/`, served by Vite (`vite.config.ts`) on `127.0.0.1:5181`, one port
above core's. `./run dev` serves it there. The dev server adds the `x-zellige-root` header, the
absolute path of its root, to every response, so a test can tell which tree answered. It is not
shipped. It imports core's CSS by package name and the binding from `src/`.

- One `h1`, a `main`, an `h2` section per component (`playground/sections/`).
- `?scheme=light|dark` sets `color-scheme` on the root; a Scheme select switches it. Themes are
  core's to test: the binding's markup is core's, and a theme changes only CSS.
- The flows the journeys drive: a form whose failed submit shows the error and focuses Name, and
  whose good submit writes into a Notice mounted from the start; two radio groups whose failed
  send sets the first unanswered group's error and focuses its first radio, and whose good one
  writes into a Notice, with a third group inside `I18nProvider locale="he-IL"`; a required
  checkbox whose failed send sets its error and focuses it and whose good one writes into a
  Notice, with a described and a disabled checkbox; a load that
  fails once and is
  retried, focus moving to the region's `h3`; four dialogs, three one per contract example and one
  mounted open, the booking one submitting its body's form from the foot; Tabs left-to-right, controlled with a
  control in its panel, and right-to-left inside `I18nProvider locale="he-IL"`; a Markdown plan
  at `headingLevel={3}` under its section's `h2`, with a link, a task list, a wide table, a code block and a
  footnote.
- The loader fails its first attempt and succeeds after, each settling on the next microtask, so
  no test waits on a timer.

## Checks

`./run check` runs, in order: Prettier, `tsc`, `oxlint --deny-warnings`, the build, Vitest, then
the browser suite.

**Vitest** (`vitest.config.ts`) has two projects: `unit` (`tests/unit/`, Node) and `integration`
(`tests/integration/`, jsdom, Testing Library, cleaned up after each test by `setup.ts`).

| File                     | What it proves                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `unit/class.test.ts`     | `buttonClass` for every variant, and the class merge                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `contract.test.tsx`      | Every example in core's contract, as above                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `button.test.tsx`        | `type` defaults to `button`; busy keeps focus and neither calls the handler nor submits; `ref`                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `strings.test.tsx`       | Defaults, provider, nested providers and the own prop, for each string                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `field.test.tsx`         | Label, hint, error and validity wiring; each control in and out of a field; own attributes win                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `status.test.tsx`        | Loading's and Retry's text fall back as the strings do; Retry only with `onRetry`                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `dialog.test.tsx`        | The close button's name falls back as the strings do, and it calls `onClose`                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `tabs.test.tsx`          | The tab selected at first; uncontrolled and controlled selection                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `radio.test.tsx`         | The radio checked at first; choosing, controlled and not; names, descriptions and validity; `disabled`; `ref` and own attributes on the input; a radio outside a group throws                                                                                                                                                                                                                                                                                                                                                     |
| `checkbox.test.tsx`      | The checkbox ticked at first; toggling, controlled and not; `disabled`; descriptions and validity in order; `ref` and own attributes on the input                                                                                                                                                                                                                                                                                                                                                                                 |
| `markdown.test.tsx`      | A dataset of source, `headingLevel` and expected markup: heading shifts and the clamp, wrappers, raw HTML, links by scheme, strikethrough and its nesting, bare URLs and addresses, footnotes as rendered (numbering, repeats, back links, the hidden heading's level, a reference in a link) and task lists as rendered (tight, loose, ordered, nested, inline content, raw HTML in a step, the label's one space) and the markers left as text, two instances' ids, the raw ids, images, entities; no image request; root props |
| `markdown-memo.test.tsx` | Re-renders with unchanged `source` and `headingLevel` do not parse again (new `div` props, a re-rendering parent); a change to either parses again; a provider string change still renames the scroll wrappers and the footnotes; the footnote ids survive an unrelated re-render                                                                                                                                                                                                                                                 |
| `package.test.ts`        | `npm pack` ships `dist/` alone; every module has declarations; the entry exports what `src/` does                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `line-endings.test.ts`   | Every tracked path has the `eol=lf` attribute and is in the index without CRLF or mixed ends                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `release.test.ts`        | `charter.json`'s `release.files` is not empty; each listed file exists and holds `package.json`'s version; the first line here that begins `Version ` begins `Version <version> holds`                                                                                                                                                                                                                                                                                                                                            |

`package.test.ts` reads the `dist/` the build step made and fails if there is none.

`.gitattributes` checks text files out with LF on every platform, whatever `core.autocrlf` says,
because Prettier's check refuses CRLF.

**The browser suite** runs as core's does. `./run test` (arguments go on to `playwright test`)
starts `mcr.microsoft.com/playwright:v<version>-noble` running `playwright run-server`, with the
version read from the installed `@playwright/test`, which is pinned exactly. The runner and Vite
stay on the host and connect with `connectOptions: { wsEndpoint, exposeNetwork: '<loopback>' }`.
`ZELLIGE_BROWSER_PORT` moves the port from 3556, one above core's.

Two projects, `chromium` (`devices['Desktop Chrome']`) and `webkit` (`devices['Desktop Safari']`),
both over `tests/ui/`, run every test; both `./run test` and `./run check` run both. WebKit runs
at `deviceScaleFactor` 2, Chromium at 1. Tab reaches links in both, so the Tab journeys cover
the links in both. No test is marked as failing in WebKit.

The suite always starts its own Vite in the tree under test, on a free loopback port picked for
each run, or on `ZELLIGE_PLAYGROUND_PORT` when that is set, with `--strictPort`. It never reuses
a running server, so a playground left open in another checkout does not interfere.

| Spec               | What it proves                                                                                                                                                                                                                                                                          |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page.spec.ts`     | One `h1`, one `main`, no skipped heading level, no repeated `id`; the Scheme select by keyboard                                                                                                                                                                                         |
| `scan.spec.ts`     | axe under `WCAG_TAGS` in both schemes, over every state the flows reach, each dialog open                                                                                                                                                                                               |
| `field.spec.ts`    | By keyboard: a failed submit focuses Name and describes the error; a good one clears it and writes into the Notice                                                                                                                                                                      |
| `status.spec.ts`   | By keyboard: the failed load is an alert, Retry moves focus to the region heading, the result arrives                                                                                                                                                                                   |
| `dialog.spec.ts`   | Escape; a browser's own `close()`; backdrop presses; the opening tap; a dialog mounted open under `StrictMode`; focus order and return, per dialog; the frame taking focus even when the engine's `showModal()` focuses another element; the foot submitting the body's form            |
| `tabs.spec.ts`     | A dataset of key, start and end tab in both directions; the single tab stop; a keyboard journey into each kind of panel                                                                                                                                                                 |
| `radio.spec.ts`    | A dataset of key, start and end radio in both directions; by keyboard, one stop per group, a failed send focusing the unanswered group, a good one announced                                                                                                                            |
| `checkbox.spec.ts` | By keyboard: Space ticks and unticks, a failed send focuses the checkbox and describes the error, a good one is announced, the disabled one is skipped                                                                                                                                  |
| `markdown.spec.ts` | By keyboard: the link, the bare URL, the Table group, then the Code block group, and from the Code block group to the Footnote 1 link, whose Enter moves the hash to the note and the back link's to the reference; at 320 px, Arrow Right scrolls the table's wrapper and not the page |
| `server.spec.ts`   | Every response from the playground's origin carries `x-zellige-root` naming this tree's `playground/`                                                                                                                                                                                   |

Elements are found by role and accessible name. The dialog specs read focus on the frame with
`document.activeElement`, the frame having no role.

## Releasing

Version 0.x, with its own `chore: release X.Y.Z` commit and `vX.Y.Z` tag, until the applications
that already have their own components have migrated onto the kit. A core release that changes
the contract is followed by a binding release that raises the `@zellige/core` peer range and dev
dependency in the same commit as the component changes; the contract test proves the pair. When one
core release changes the contract for several features, the binding raises core in the commit that
adds the contract rows; the behaviour those rows need may land earlier, held by the binding's own
dataset rows.

`charter.json`'s `release.files` lists every file that holds the version in full, and
`charter release` replaces every occurrence of the current version in each. `release.test.ts`
fails when a listed file does not hold `package.json`'s version. Core's pin is in two of those
files, the README's install lines and the dependency table here. When it equals the binding's
current version, the replacement changes it too: check both in the release commit's diff and
restore the pin by hand. After a minor cut, the report lists each file that still holds the old
major.minor on its own. In this repository such a line is a mention of core's version that
happens to equal the binding's old one, not a copy of the binding's version: read each, and
change none that names core.

## What is not built yet

- Safari on iOS is not tried: the WebKit is Playwright's Linux build in the image, run as
  `Desktop Safari`, and no iPhone viewport is tried. Touch input is tried only by the one dialog
  tap test ([#28](https://github.com/AlexeyVanyukevich/zellige-react/issues/28)).
- Nothing is published to a registry; installs are over git at a tag. No application has yet
  installed the binding over git, so the `prepare` build on install is untried.
- No screen reader or 200% zoom has been tried. A 320 px viewport has been tried only for
  Markdown's table wrapper scrolling.
