import { useCallback, useEffect, useReducer } from 'react'
import { calculate } from '../api/client'
import {
  calculatorReducer,
  initialState,
  isLoading,
} from '../state/calculatorReducer'
import type { Receipt } from '../state/history'
import { SAMPLE_HISTORY } from '../state/sampleHistory'
import type { CalculatorState, Input } from '../state/types'

export interface UseCalculator {
  state: CalculatorState
  isLoading: boolean
  /** Sends a key press; ignored while a request is in flight. */
  press: (input: Input) => void
  /** Reuses a receipt's final result; ignored while a request is in flight. */
  pickReceipt: (id: number) => void
  clearHistory: () => void
  openHistorySheet: () => void
  closeHistorySheet: () => void
}

/**
 * Connects the pure calculator reducer to the API: whenever the reducer
 * decides a calculation is needed (`inFlight`), the request is sent and its
 * outcome is dispatched back. The history starts with `initialHistory`.
 */
export function useCalculator(
  initialHistory: Receipt[] = SAMPLE_HISTORY,
): UseCalculator {
  const [state, dispatch] = useReducer(
    calculatorReducer,
    initialHistory,
    (history): CalculatorState => ({ ...initialState, history }),
  )
  const { inFlight } = state

  useEffect(() => {
    if (inFlight === null) {
      return
    }
    let cancelled = false
    void calculate(inFlight.operation, inFlight.operands).then((outcome) => {
      if (cancelled) {
        return
      }
      dispatch(
        outcome.ok
          ? { type: 'calculationSucceeded', result: outcome.result }
          : { type: 'calculationFailed', message: outcome.message },
      )
    })
    return () => {
      cancelled = true
    }
  }, [inFlight])

  const pickReceipt = useCallback(
    (id: number) => dispatch({ type: 'pickReceipt', id }),
    [],
  )
  const clearHistory = useCallback(() => dispatch({ type: 'clearHistory' }), [])
  const openHistorySheet = useCallback(
    () => dispatch({ type: 'openHistorySheet' }),
    [],
  )
  const closeHistorySheet = useCallback(
    () => dispatch({ type: 'closeHistorySheet' }),
    [],
  )

  return {
    state,
    isLoading: isLoading(state),
    press: dispatch,
    pickReceipt,
    clearHistory,
    openHistorySheet,
    closeHistorySheet,
  }
}
