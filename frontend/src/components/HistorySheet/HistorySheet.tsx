import { useEffect, useRef, type RefObject } from 'react'
import type { Receipt } from '../../state/history'
import { HistoryPanel } from '../HistoryPanel/HistoryPanel'
import styles from './HistorySheet.module.css'

export interface HistorySheetProps {
  receipts: Receipt[]
  onPick: (id: number) => void
  onClear: () => void
  onClose: () => void
  /** Gets focus back when the sheet closes (the History button). */
  returnFocusRef: RefObject<HTMLElement | null>
}

/**
 * Bottom sheet with the history on phones. Focus moves into the sheet when it
 * opens and back to `returnFocusRef` when it closes.
 */
export function HistorySheet({
  receipts,
  onPick,
  onClear,
  onClose,
  returnFocusRef,
}: HistorySheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    sheetRef.current?.focus()
    const returnTo = returnFocusRef.current
    return () => returnTo?.focus()
  }, [returnFocusRef])

  return (
    <div className={styles.root}>
      <button
        type="button"
        className={styles.backdrop}
        aria-label="Close history"
        onClick={onClose}
      />
      <div
        ref={sheetRef}
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label="History"
        tabIndex={-1}
      >
        <HistoryPanel
          className={styles.panel}
          receipts={receipts}
          onPick={onPick}
          onClear={onClear}
          onClose={onClose}
        />
      </div>
    </div>
  )
}
