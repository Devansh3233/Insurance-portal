import type { Driver } from '../types'
import { createBlankDriver } from '../types'
import { inputClassName } from './policyFormValidation'
import './ListEditor.css'

// The editable fields of a driver (everything except id).
type DriverField = 'name' | 'dateOfBirth' | 'licenseNumber'

// One optional error message per field of a single driver.
export type DriverErrors = {
  name?: string
  dateOfBirth?: string
  licenseNumber?: string
}

type DriverListEditorProps = {
  drivers: Driver[]
  // Errors for each driver, looked up by the driver's id.
  errors: Record<number, DriverErrors>
  // Error about the list as a whole, e.g. "Add at least one driver."
  listError?: string
  // Ids of the inputs filled in from a dec page (shown highlighted).
  autoFilled: ReadonlySet<string>
  // No state here: every change goes back to the form's draft policy.
  onChange: (drivers: Driver[]) => void
}

// inputType lets the date of birth use the browser's date picker.
const DRIVER_FIELDS: { key: DriverField; label: string; inputType: string }[] = [
  { key: 'name', label: 'Name', inputType: 'text' },
  { key: 'dateOfBirth', label: 'Date of birth', inputType: 'date' },
  { key: 'licenseNumber', label: 'License number', inputType: 'text' },
]

// Works the same way as VehicleListEditor: each change builds a NEW list,
// so the original policy is never changed and Cancel keeps working.
function DriverListEditor({
  drivers,
  errors,
  listError,
  autoFilled,
  onChange,
}: DriverListEditorProps) {
  function handleFieldChange(driverId: number, field: DriverField, value: string) {
    const updated = drivers.map((driver) => {
      if (driver.id !== driverId) return driver
      return { ...driver, [field]: value }
    })
    onChange(updated)
  }

  function handleAdd() {
    onChange([...drivers, createBlankDriver(drivers)])
  }

  function handleRemove(driverId: number) {
    onChange(drivers.filter((driver) => driver.id !== driverId))
  }

  return (
    <div className="list-editor">
      {drivers.map((driver, index) => {
        const driverErrors = errors[driver.id] ?? {}
        const titleId = `driver-${driver.id}-title`

        return (
          <div key={driver.id} className="list-editor-item" role="group" aria-labelledby={titleId}>
            <div className="list-editor-item-header">
              <h3 id={titleId} className="list-editor-item-title">
                Driver {index + 1}
              </h3>
              <button
                type="button"
                className="list-editor-remove-button"
                onClick={() => handleRemove(driver.id)}
                aria-label={`Remove driver ${index + 1}`}
              >
                Remove
              </button>
            </div>

            <div className="edit-grid">
              {DRIVER_FIELDS.map((field) => {
                const inputId = `driver-${driver.id}-${field.key}`
                const error = driverErrors[field.key]

                return (
                  <div key={field.key} className="edit-field">
                    <label htmlFor={inputId}>{field.label}</label>
                    <input
                      id={inputId}
                      type={field.inputType}
                      // Stops the browser offering to autofill someone's saved details.
                      autoComplete="off"
                      className={inputClassName(error, autoFilled.has(inputId))}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? inputId + '-error' : undefined}
                      value={driver[field.key]}
                      onChange={(event) =>
                        handleFieldChange(driver.id, field.key, event.target.value)
                      }
                    />
                    {error && (
                      <p id={inputId + '-error'} className="edit-error">
                        {error}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      {listError && <p className="edit-error">{listError}</p>}

      <button type="button" className="list-editor-add-button" onClick={handleAdd}>
        + Add Driver
      </button>
    </div>
  )
}

export default DriverListEditor
