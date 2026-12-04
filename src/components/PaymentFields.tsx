import type { PaymentFrequency, PaymentMethodType } from '../types'
import { PAYMENT_FREQUENCIES, PAYMENT_METHOD_TYPES } from '../types'
import type { EditErrors, PaymentText } from './policyFormValidation'
import { inputClassName } from './policyFormValidation'
import FormTextField from './FormTextField'

type PaymentFieldsProps = {
  paymentText: PaymentText
  errors: EditErrors
  // Ids of the inputs filled in from a dec page (shown highlighted).
  autoFilled: ReadonlySet<string>
  // No state here: every change goes back to the form.
  onChange: (updated: PaymentText) => void
}

// The "Premium & Payment" section of the policy form.
// This only records how the customer pays. It does NOT take payments.
function PaymentFields({ paymentText, errors, autoFilled, onChange }: PaymentFieldsProps) {
  return (
    <section className="edit-section">
      <h2 className="edit-section-title">Premium &amp; Payment</h2>
      <div className="edit-grid">
        <FormTextField
          id="edit-premium"
          highlighted={autoFilled.has('edit-premium')}
          label="Premium (total for the policy term)"
          inputMode="decimal"
          placeholder="e.g. 1248.00"
          value={paymentText.premium}
          onChange={(value) => onChange({ ...paymentText, premium: value })}
          error={errors.paymentPremium}
        />

        <div className="edit-field">
          <label htmlFor="edit-frequency">Payment frequency</label>
          <select
            id="edit-frequency"
            className={inputClassName(undefined, autoFilled.has('edit-frequency'))}
            value={paymentText.frequency}
            onChange={(event) =>
              onChange({ ...paymentText, frequency: event.target.value as PaymentFrequency })
            }
          >
            {PAYMENT_FREQUENCIES.map((frequency) => (
              <option key={frequency} value={frequency}>
                {frequency}
              </option>
            ))}
          </select>
        </div>

        <FormTextField
          id="edit-payment-amount"
          highlighted={autoFilled.has('edit-payment-amount')}
          label="Payment amount (each payment)"
          inputMode="decimal"
          placeholder="e.g. 104.00"
          value={paymentText.paymentAmount}
          onChange={(value) => onChange({ ...paymentText, paymentAmount: value })}
          error={errors.paymentAmount}
        />

        <div className="edit-field">
          <label htmlFor="edit-method">Payment method</label>
          <select
            id="edit-method"
            className={inputClassName(undefined, autoFilled.has('edit-method'))}
            value={paymentText.methodType}
            onChange={(event) =>
              onChange({ ...paymentText, methodType: event.target.value as PaymentMethodType })
            }
          >
            {PAYMENT_METHOD_TYPES.map((method) => (
              <option key={method} value={method}>
                {method}
              </option>
            ))}
          </select>
        </div>

        {/* Cards and bank accounts: only the last 4 digits, never the full number. */}
        {paymentText.methodType !== 'Other' && (
          <FormTextField
            id="edit-last4"
            highlighted={autoFilled.has('edit-last4')}
            label="Last 4 digits"
            inputMode="numeric"
            placeholder="e.g. 4821"
            maxLength={4}
            // Stops the browser offering to fill in saved card numbers here.
            autoComplete="off"
            value={paymentText.methodLast4}
            onChange={(value) => onChange({ ...paymentText, methodLast4: value })}
            error={errors.paymentLast4}
          />
        )}

        {/* A policy that's paid in full has no next payment. */}
        {paymentText.frequency !== 'Paid in full' && (
          <FormTextField
            id="edit-next-payment"
            highlighted={autoFilled.has('edit-next-payment')}
            label="Next payment date"
            type="date"
            value={paymentText.nextPaymentDate}
            onChange={(value) => onChange({ ...paymentText, nextPaymentDate: value })}
            error={errors.paymentNextDate}
          />
        )}
      </div>
    </section>
  )
}

export default PaymentFields
