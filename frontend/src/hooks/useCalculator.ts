import { useEffect, useReducer } from 'react'
import { calculate } from '../api/client'
import {
  calculatorReducer,
  initialState,
  isLoading,
} from '../state/calculatorReducer'
import type { CalculatorState, Input } from '../state/types'

export interface UseCalculator {
  state: CalculatorState
  isLoading: boolean
  /** Sends a key press; ignored while a request is in flight. */
  press: (input: Input) => void
}

/**
 * Connects the pure calculator reducer to the API: whenever the reducer
 * decides a calculation is needed (`inFlight`), the request is sent and its
 * outcome is dispatched back.
 */
export function useCalculator(): UseCalculator {
  const [state, dispatch] = useReducer(calculatorReducer, initialState)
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

  return { state, isLoading: isLoading(state), press: dispatch }
}
