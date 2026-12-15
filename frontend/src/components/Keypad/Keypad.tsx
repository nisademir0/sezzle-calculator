import type { BinaryOperation, Input } from '../../state/types'
import { OPERATION_SYMBOLS } from '../../state/symbols'
import styles from './Keypad.module.css'

interface KeyDef {
  label: string
  input: Input
  variant: 'number' | 'function' | 'operator' | 'equals'
  ariaLabel?: string
  title?: string
}

const digit = (d: string): KeyDef => ({
  label: d,
  input: { type: 'digit', digit: d },
  variant: 'number',
})

const operator = (operation: BinaryOperation, ariaLabel: string): KeyDef => ({
  label: OPERATION_SYMBOLS[operation],
  input: { type: 'operator', operation },
  variant: 'operator',
  ariaLabel,
})

/** Row by row, 4 columns; `=` spans two. */
const KEYS: KeyDef[] = [
  {
    label: 'AC',
    input: { type: 'clear' },
    variant: 'function',
    ariaLabel: 'All clear',
  },
  {
    label: '⌫',
    input: { type: 'backspace' },
    variant: 'function',
    ariaLabel: 'Delete last digit',
  },
  {
    label: '±',
    input: { type: 'toggleSign' },
    variant: 'function',
    ariaLabel: 'Toggle sign',
    title: 'Toggle sign (N)',
  },
  operator('divide', 'Divide'),
  digit('7'),
  digit('8'),
  digit('9'),
  operator('multiply', 'Multiply'),
  digit('4'),
  digit('5'),
  digit('6'),
  operator('subtract', 'Subtract'),
  digit('1'),
  digit('2'),
  digit('3'),
  operator('add', 'Add'),
  digit('0'),
  {
    label: '.',
    input: { type: 'decimal' },
    variant: 'number',
    ariaLabel: 'Decimal point',
  },
  {
    label: '=',
    input: { type: 'equals' },
    variant: 'equals',
    ariaLabel: 'Equals',
  },
]

export interface KeypadProps {
  onInput: (input: Input) => void
  pendingOp: BinaryOperation | null
  isLoading: boolean
}

export function Keypad({ onInput, pendingOp, isLoading }: KeypadProps) {
  return (
    <div className={styles.keypad}>
      {KEYS.map((key) => {
        const { input } = key
        const isPending =
          input.type === 'operator' ? input.operation === pendingOp : undefined
        return (
          <button
            key={key.label}
            type="button"
            className={`${styles.key} ${styles[key.variant]}`}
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
