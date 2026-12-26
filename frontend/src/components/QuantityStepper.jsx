import { useState } from 'react'
import styles from './QuantityStepper.module.css'

export default function QuantityStepper({ value, onChange, max, disabled = false, label, size = 'small' }) {
  const [draft, setDraft] = useState(null)
  const capped = max !== undefined && max > 0

  function commit(next) {
    const whole = Math.max(1, Math.trunc(next))
    const quantity = capped ? Math.min(whole, max) : whole
    if (quantity !== value) onChange(quantity)
  }

  function commitDraft() {
    if (draft === null) return
    setDraft(null)
    const typed = Number(draft)
    if (draft.trim() === '' || !Number.isFinite(typed)) return
    commit(typed)
  }

  return (
    <div className={`${styles.stepper} ${size === 'large' ? styles.large : ''}`}>
      <button
        type="button"
        className={styles.button}
        aria-label={`Decrease ${label}`}
        disabled={disabled || value <= 1}
        onClick={() => commit(value - 1)}
      >
        -
      </button>
      <input
        type="number"
        min="1"
        max={capped ? max : undefined}
        inputMode="numeric"
        className={styles.input}
        aria-label={label}
        value={draft ?? value}
        disabled={disabled}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commitDraft}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            event.currentTarget.blur()
          }
          if (event.key === 'Escape') {
            setDraft(null)
            event.currentTarget.blur()
          }
        }}
      />
      <button
        type="button"
        className={styles.button}
        aria-label={`Increase ${label}`}
        disabled={disabled || (max !== undefined && value >= max)}
        onClick={() => commit(value + 1)}
      >
        +
      </button>
    </div>
  )
}
