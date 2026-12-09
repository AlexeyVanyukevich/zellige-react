import type { ComponentPropsWithRef, ReactNode, Ref } from 'react'
import { mergeProps, useCheckbox, useObjectRef } from 'react-aria'
import { useToggleState } from 'react-stately'
import { cx } from './class'

/** The input's props, as `Radio`'s are: the input is what an application holds and focuses. */
export interface CheckboxProps extends Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'checked' | 'defaultChecked' | 'onChange' | 'children'
> {
  /** Given, the checkbox is controlled and shows only this. */
  checked?: boolean
  defaultChecked?: boolean
  onChange?: (checked: boolean) => void
  description?: ReactNode
  /** Makes the checkbox invalid and describes it with this text. */
  error?: ReactNode
  /** The label: the checkbox's whole accessible name. */
  children: ReactNode
}

// Behaviour is React Aria's, spread onto core's markup; this file maps the props and places the
// parts.
export function Checkbox({
  checked,
  defaultChecked,
  onChange,
  description,
  error,
  children,
  className,
  ref,
  ...props
}: CheckboxProps) {
  const input = useObjectRef(ref)
  const aria = {
    children,
    description,
    errorMessage: error,
    isInvalid: Boolean(error),
    // The browser's own validation never runs; the application decides what is an error.
    validationBehavior: 'aria' as const,
    isDisabled: props.disabled === true,
    ...(checked === undefined ? {} : { isSelected: checked }),
    ...(defaultChecked === undefined ? {} : { defaultSelected: defaultChecked }),
    ...(onChange === undefined ? {} : { onChange }),
  }
  const state = useToggleState(aria)
  const { inputProps, labelProps, descriptionProps, errorMessageProps } = useCheckbox(
    aria,
    state,
    input,
  )
  // React Aria names these in the input's `aria-describedby` only once their refs have seen them
  // rendered. The refs are typed for any element, and a `p` is one.
  const { ref: descriptionRef, ...describe } = descriptionProps
  const { ref: errorRef, ...complain } = errorMessageProps

  // The description and the error sit beside the label, not inside it: the name is the label.
  return (
    <div className="zl-checkbox">
      <label {...labelProps} className="zl-checkbox__label">
        <input
          {...mergeProps(inputProps, props)}
          ref={input}
          className={cx('zl-checkbox__input', className)}
        />
        {children}
      </label>
      {description ? (
        <p
          {...describe}
          ref={descriptionRef as Ref<HTMLParagraphElement>}
          className="zl-checkbox__description"
        >
          {description}
        </p>
      ) : null}
      {error ? (
        <p {...complain} ref={errorRef as Ref<HTMLParagraphElement>} className="zl-checkbox__error">
          {error}
        </p>
      ) : null}
    </div>
  )
}
