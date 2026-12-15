import { finalResult, type Receipt as ReceiptModel } from '../../state/history'
import styles from './Receipt.module.css'

export interface ReceiptProps {
  receipt: ReceiptModel
  onPick: (id: number) => void
}

/** One chain of calculations on a paper card; clicking it reuses the final result. */
export function Receipt({ receipt, onPick }: ReceiptProps) {
  const { lines } = receipt
  const last = lines.length - 1

  return (
    <button
      type="button"
      className={styles.receipt}
      aria-label={`Reuse result ${finalResult(receipt)}`}
      onClick={() => onPick(receipt.id)}
    >
      {lines.map((line, index) => {
        const isResult = index % 2 === 1
        const kind =
          index === last ? 'final' : isResult ? 'result' : 'expression'
        return (
          // Lines are only ever appended, so the index is a stable key.
          <span key={index} className={styles.line} data-kind={kind}>
            {isResult ? `= ${line}` : line}
          </span>
        )
      })}
    </button>
  )
}
