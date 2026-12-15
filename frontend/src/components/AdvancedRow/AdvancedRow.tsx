import type { BinaryOperation, Input } from '../../state/types'
import styles from './AdvancedRow.module.css'

interface AdvancedKey {
  label: string
  input: Input
  ariaLabel: string
  title?: string
}

const KEYS: AdvancedKey[] = [
  {
    label: '√',
    input: { type: 'sqrt' },
    ariaLabel: 'Square root',
    title: 'Square root (S)',
  },
  {
    label: 'xʸ',
    input: { type: 'operator', operation: 'power' },
    ariaLabel: 'Power',
  },
  {
    label: '%',
    input: { type: 'operator', operation: 'percentage' },
    ariaLabel: 'Percent of',
  },
]

export interface AdvancedRowProps {
  onInput: (input: Input) => void
  pendingOp: BinaryOperation | null
  isLoading: boolean
}

/** √, xʸ and %. A pending xʸ or % is highlighted. */
export function AdvancedRow({
  onInput,
  pendingOp,
  isLoading,
}: AdvancedRowProps) {
  return (
    <div className={styles.row}>
      {KEYS.map((key) => {
        const { input } = key
        const isPending =
          input.type === 'operator' ? input.operation === pendingOp : undefined
        return (
          <button
            key={key.ariaLabel}
            type="button"
            className={styles.key}
            aria-label={key.ariaLabel}
            aria-pressed={isPending}
            aria-disabled={isLoading}
            title={key.title}
            onClick={() => {
              if (!isLoading) onInput(input)
            }}
          >
            {key.label}
          </button>
        )
      })}
    </div>
  )
}
