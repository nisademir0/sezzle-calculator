import type { CSSProperties } from 'react'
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

export function Display({ expression, value, error, isLoading }: DisplayProps) {
  const main = error === null ? value : 'Error'
  // The main line's font size is fitted to the screen width in CSS from its length.
  const fit = { '--length': main.length } as CSSProperties

  return (
    <div
      className={styles.display}
      role="status"
      aria-live="polite"
      aria-busy={isLoading}
    >
      <p className={styles.expression}>{expression}</p>
      {error !== null && <p className={styles.error}>{error}</p>}
      <p className={styles.value} style={fit} data-error={error !== null}>
        {main}
      </p>
    </div>
  )
}
