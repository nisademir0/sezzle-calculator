import { useId } from 'react'
import type { Receipt as ReceiptModel } from '../../state/history'
import { Receipt } from '../Receipt/Receipt'
import styles from './HistoryPanel.module.css'

export interface HistoryPanelProps {
  receipts: ReceiptModel[]
  onPick: (id: number) => void
  onClear: () => void
  /** Shows a Close button (used by the mobile sheet). */
  onClose?: () => void
  className?: string
}

/** The receipt list with its header; newest receipt first. */
export function HistoryPanel({
  receipts,
  onPick,
  onClear,
  onClose,
  className,
}: HistoryPanelProps) {
  const headingId = useId()

  return (
    <section
      className={className ? `${styles.panel} ${className}` : styles.panel}
      aria-labelledby={headingId}
    >
      <div className={styles.header}>
        <h2 id={headingId} className={styles.title}>
          History
        </h2>
        <div className={styles.actions}>
          <button type="button" className={styles.pill} onClick={onClear}>
            Clear
          </button>
          {onClose && (
            <button type="button" className={styles.pill} onClick={onClose}>
              Close
            </button>
          )}
        </div>
      </div>
      {receipts.length === 0 ? (
        <p className={styles.empty}>No calculations yet</p>
      ) : (
        <ul className={styles.list}>
          {receipts.map((receipt) => (
            <li key={receipt.id}>
              <Receipt receipt={receipt} onPick={onPick} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
