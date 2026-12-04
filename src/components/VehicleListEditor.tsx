import type { Vehicle } from '../types'
import { createBlankVehicle } from '../types'
import { inputClassName } from './policyFormValidation'
import './ListEditor.css'

// The editable text fields of a vehicle (everything except id).
type VehicleField = 'year' | 'make' | 'model' | 'vin'

// One optional error message per field of a single vehicle.
export type VehicleErrors = {
  year?: string
  make?: string
  model?: string
  vin?: string
}

type VehicleListEditorProps = {
  vehicles: Vehicle[]
  // Errors for each vehicle, looked up by the vehicle's id.
  errors: Record<number, VehicleErrors>
  // Error about the list as a whole, e.g. "Add at least one vehicle."
  listError?: string
  // Ids of the inputs filled in from a dec page (shown highlighted).
  autoFilled: ReadonlySet<string>
  // This component has no state of its own. It hands every change back to
  // the form, which keeps the draft policy.
  onChange: (vehicles: Vehicle[]) => void
}

// Listing the fields once lets us build the four inputs with a loop.
const VEHICLE_FIELDS: { key: VehicleField; label: string }[] = [
  { key: 'year', label: 'Year' },
  { key: 'make', label: 'Make' },
  { key: 'model', label: 'Model' },
  { key: 'vin', label: 'VIN' },
]

function VehicleListEditor({
  vehicles,
  errors,
  listError,
  autoFilled,
  onChange,
}: VehicleListEditorProps) {
  // Each function below builds a NEW list and never changes the old one.
  // That keeps the original policy untouched, so the form's Cancel works.

  function handleFieldChange(vehicleId: number, field: VehicleField, value: string) {
    const updated = vehicles.map((vehicle) => {
      if (vehicle.id !== vehicleId) return vehicle
      // [field] uses the variable's value as the property name,
      // e.g. field = 'make' updates vehicle.make.
      return { ...vehicle, [field]: value }
    })
    onChange(updated)
  }

  function handleAdd() {
    onChange([...vehicles, createBlankVehicle(vehicles)])
  }

  function handleRemove(vehicleId: number) {
    onChange(vehicles.filter((vehicle) => vehicle.id !== vehicleId))
  }

  return (
    <div className="list-editor">
      {vehicles.map((vehicle, index) => {
        const vehicleErrors = errors[vehicle.id] ?? {}
        const titleId = `vehicle-${vehicle.id}-title`

        return (
          // key={vehicle.id} (not the index) so React keeps the right inputs
          // with the right vehicle when one in the middle is removed.
          <div key={vehicle.id} className="list-editor-item" role="group" aria-labelledby={titleId}>
            <div className="list-editor-item-header">
              <h3 id={titleId} className="list-editor-item-title">
                Vehicle {index + 1}
              </h3>
              <button
                type="button"
                className="list-editor-remove-button"
                onClick={() => handleRemove(vehicle.id)}
                aria-label={`Remove vehicle ${index + 1}`}
              >
                Remove
              </button>
            </div>

            <div className="edit-grid">
              {VEHICLE_FIELDS.map((field) => {
                const inputId = `vehicle-${vehicle.id}-${field.key}`
                const error = vehicleErrors[field.key]

                return (
                  <div key={field.key} className="edit-field">
                    <label htmlFor={inputId}>{field.label}</label>
                    <input
                      id={inputId}
                      type="text"
                      className={inputClassName(error, autoFilled.has(inputId))}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? inputId + '-error' : undefined}
                      value={vehicle[field.key]}
                      onChange={(event) =>
                        handleFieldChange(vehicle.id, field.key, event.target.value)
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
        + Add Vehicle
      </button>
    </div>
  )
}

export default VehicleListEditor
