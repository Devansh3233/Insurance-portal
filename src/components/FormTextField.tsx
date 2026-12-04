// One labelled text input with an optional error message, styled by the
// .edit-field classes in PolicyEditForm.css. Shared by the form's sections.
import { inputClassName } from './policyFormValidation'

type FormTextFieldProps = {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  // Shows a number/decimal keyboard on phones without changing the value type.
  inputMode?: 'text' | 'decimal' | 'numeric' | 'tel' | 'email' | 'url'
  placeholder?: string
  maxLength?: number
  autoComplete?: string
  optional?: boolean
  error?: string
  // true = this value was filled in from a dec page (shown highlighted)
  highlighted?: boolean
}

function FormTextField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  inputMode,
  placeholder,
  maxLength,
  autoComplete,
  optional,
  error,
  highlighted,
}: FormTextFieldProps) {
  return (
    <div className="edit-field">
      <label htmlFor={id}>
        {label} {optional && <span className="edit-optional">(optional)</span>}
      </label>
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete={autoComplete}
        className={inputClassName(error, highlighted)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? id + '-error' : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && (
        <p id={id + '-error'} className="edit-error">
          {error}
        </p>
      )}
    </div>
  )
}

export default FormTextField
