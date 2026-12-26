import styles from '../pages/Login.module.css'

export default function AuthField({ id, label, error, hint, ...inputProps }) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>{label}</label>
      <input
        className={`${styles.input} ${error ? styles.inputError : ''}`}
        id={id}
        name={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}Error` : undefined}
        {...inputProps}
      />
      {error
        ? <small className={styles.errorText} id={`${id}Error`}>{error}</small>
        : hint && <small className={styles.hint}>{hint}</small>}
    </div>
  )
}
