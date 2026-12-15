import styles from './Display.module.css'

export interface DisplayProps {
  /** Top line, e.g. `13 + 5 =`. */
  expression: string
  /** Main line: the number being typed or the last result. */
  value: string
  /** User-facing error message; the main line then shows `Error`. */
  error: string | null
  isLoading: boolean
}

/** Font size step for the main line, by its length. */
function sizeFor(text: string): 'xl' | 'lg' | 'md' | 'sm' {
  if (text.length <= 9) return 'xl'
  if (text.length <= 13) return 'lg'
  if (text.length <= 18) return 'md'
  return 'sm'
}

export function Display({ expression, value, error, isLoading }: DisplayProps) {
  const main = error === null ? value : 'Error'

  return (
    <div
      className={styles.display}
      role="status"
      aria-live="polite"
      aria-busy={isLoading}
    >
      <p className={styles.expression}>{expression}</p>
      {error !== null && <p className={styles.error}>{error}</p>}
      <p
        className={styles.value}
        data-size={sizeFor(main)}
        data-error={error !== null}
      >
        {main}
      </p>
    </div>
  )
}
