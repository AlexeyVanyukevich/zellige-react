import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Button, Checkbox, Notice } from '../../src'
import { Section } from '../section'

// What an application does with an unticked required choice on a failed send: show the
// checkbox's error, then focus it through a ref. The binding owns neither step.
export function Checkboxes() {
  const terms = useRef<HTMLInputElement>(null)
  const [accepted, setAccepted] = useState(false)
  const [missing, setMissing] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // The error is on the page before focus arrives, so it is read with the checkbox.
    flushSync(() => setMissing(!accepted))
    if (!accepted) terms.current?.focus()
    else setSent(true)
  }

  return (
    <Section id="checkbox" title="Checkbox">
      <form className="playground__form" noValidate onSubmit={submit}>
        <Checkbox
          ref={terms}
          checked={accepted}
          error={missing ? 'Agree to the house rules to continue' : undefined}
          onChange={(checked) => {
            setAccepted(checked)
            setMissing(false)
          }}
        >
          I agree to the house rules
        </Checkbox>
        <div className="playground__row">
          <Button type="submit" variant="primary">
            Send the agreement
          </Button>
        </div>
      </form>
      {/* Mounted from the start and written into, so the outcome is announced. */}
      <Notice title={sent ? 'Agreement sent' : 'No agreement sent yet'} />
      <Checkbox description="Once a week, on Monday">Send me the digest</Checkbox>
      <Checkbox disabled>Archive on close</Checkbox>
    </Section>
  )
}
