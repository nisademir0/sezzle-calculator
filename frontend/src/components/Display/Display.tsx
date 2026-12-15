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

type Size = 'xl' | 'lg' | 'md' | 'sm'

/** Advance widths of the Outfit 600 glyphs, in em, measured in Chrome. */
const GLYPH_WIDTH: Record<string, number> = {
  '0': 0.66,
  '1': 0.37,
  '2': 0.55,
  '3': 0.55,
  '4': 0.6,
  '5': 0.55,
  '6': 0.57,
  '7': 0.53,
  '8': 0.56,
  '9': 0.57,
  '.': 0.3,
  '-': 0.46,
  '+': 0.56,
  E: 0.6,
}
const WIDEST_GLYPH = 0.66

/*
 * The widest text, in em, each size fits on one line. The text is 232px wide
 * on a 360px screen (sizes 56/42/32px) and 192px on a 320px screen (46/36/28px);
 * each limit is the smaller of the two quotients. Every 8-digit result fits
 * `sm` from 360px up.
 */
const MAX_WIDTH: [Size, number][] = [
  ['xl', 4.1],
  ['lg', 5.3],
  ['md', 6.8],
]

function sizeFor(text: string): Size {
  let width = 0
  for (const char of text) width += GLYPH_WIDTH[char] ?? WIDEST_GLYPH
  return MAX_WIDTH.find(([, max]) => width <= max)?.[0] ?? 'sm'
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
