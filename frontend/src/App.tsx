import styles from './App.module.css'
import { AdvancedRow } from './components/AdvancedRow/AdvancedRow'
import { Display } from './components/Display/Display'
import { Keypad } from './components/Keypad/Keypad'
import { useCalculator } from './hooks/useCalculator'
import { useKeyboard } from './hooks/useKeyboard'

function App() {
  const { state, isLoading, press } = useCalculator()
  useKeyboard(press)

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Calculator</h1>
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
    </main>
  )
}

export default App
