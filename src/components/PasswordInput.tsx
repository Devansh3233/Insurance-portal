import { useState } from 'react'
import type { InputHTMLAttributes } from 'react'
import { EyeIcon, EyeOffIcon } from './marketing/Icons'
import './PasswordInput.css'

// Everything a normal <input> takes (id, value, onChange, autoComplete...),
// except "type", which this component controls.
type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>

// A password box with an eye button that shows or hides what was typed.
// Used on Log in, Sign up and "Set a new password".
function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="password-input">
      <input {...props} type={visible ? 'text' : 'password'} />
      <button
        type="button"
        className="password-toggle"
        // The label says what clicking will do; aria-pressed says the
        // current state, so screen readers announce both clearly.
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        aria-controls={props.id}
        onClick={() => setVisible(!visible)}
      >
        {visible ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
      </button>
    </div>
  )
}

export default PasswordInput
