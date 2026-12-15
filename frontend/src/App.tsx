import { useCallback, useRef } from 'react'
import styles from './App.module.css'
import { AdvancedRow } from './components/AdvancedRow/AdvancedRow'
import { Display } from './components/Display/Display'
import { HistoryPanel } from './components/HistoryPanel/HistoryPanel'
import { HistorySheet } from './components/HistorySheet/HistorySheet'
import { Keypad } from './components/Keypad/Keypad'
import { useCalculator } from './hooks/useCalculator'
import { useKeyboard } from './hooks/useKeyboard'
import type { Receipt } from './state/history'
import type { Input } from './state/types'

export interface AppProps {
  /** Receipts the history starts with; the example receipts by default. */
  initialHistory?: Receipt[]
}

/**
 * The page. On wide screens the history panel sits left of the calculator; on
 * phones (< 768px, switched in CSS) it opens as a bottom sheet from the
 * History button.
 */
function App({ initialHistory }: AppProps) {
  const {
    state,
    isLoading,
    press,
    pickReceipt,
    clearHistory,
    openHistorySheet,
    closeHistorySheet,
  } = useCalculator(initialHistory)
  const historyButtonRef = useRef<HTMLButtonElement>(null)
  const { isHistorySheetOpen } = state

  // Escape (mapped to AC) closes the open history sheet instead.
  const handleKey = useCallback(
    (input: Input) => {
      if (input.type === 'clear' && isHistorySheetOpen) {
        closeHistorySheet()
      } else {
        press(input)
      }
    },
    [isHistorySheetOpen, closeHistorySheet, press],
  )
  useKeyboard(handleKey)

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Calculator</h1>
        <button
          ref={historyButtonRef}
          type="button"
          className={styles.historyButton}
          aria-expanded={isHistorySheetOpen}
          onClick={openHistorySheet}
        >
          History
        </button>
      </header>
      <div className={styles.layout}>
        <HistoryPanel
          className={styles.historyPanel}
          receipts={state.history}
          onPick={pickReceipt}
          onClear={clearHistory}
        />
        <section className={styles.calculator} aria-label="Calculator">
          <Display
            expression={state.expression}
            value={state.current}
            error={state.error}
            isLoading={isLoading}
          />
          <AdvancedRow
            onInput={press}
            pendingOp={state.pendingOp}
            isLoading={isLoading}
          />
          <Keypad
            onInput={press}
            pendingOp={state.pendingOp}
            isLoading={isLoading}
          />
        </section>
      </div>
      {isHistorySheetOpen && (
        <HistorySheet
          receipts={state.history}
          onPick={pickReceipt}
          onClear={clearHistory}
          onClose={closeHistorySheet}
          returnFocusRef={historyButtonRef}
        />
      )}
    </main>
  )
}

export default App
