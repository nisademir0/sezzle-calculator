import {
  appendStep,
  finalResult,
  lastStepText,
  startReceipt,
  type HistoryEntry,
} from './history'
import { binaryExpression, pendingExpression, sqrtExpression } from './symbols'
import type {
  BinaryOperation,
  Calculation,
  CalculatorAction,
  CalculatorState,
  Input,
} from './types'

/** Maximum length of a typed number, including `-` and `.`. */
export const MAX_INPUT_LENGTH = 50

export const initialState: CalculatorState = {
  current: '0',
  previous: null,
  pendingOp: null,
  awaitingOperand: false,
  isFresh: true,
  expression: '',
  error: null,
  inFlight: null,
  history: [],
  isChainOpen: false,
  isHistorySheetOpen: false,
}

export function isLoading(state: CalculatorState): boolean {
  return state.inFlight !== null
}

/**
 * Pure state machine of an immediate-execution calculator. It never calls the
 * API: when a calculation is needed it sets `inFlight`, and the caller sends
 * that request and reports back with `calculationSucceeded` or
 * `calculationFailed`. Every completed calculation is recorded in the
 * receipt history.
 */
export function calculatorReducer(
  state: CalculatorState,
  action: CalculatorAction,
): CalculatorState {
  if (action.type === 'calculationSucceeded') {
    return state.inFlight
      ? applyResult(state, state.inFlight, action.result)
      : state
  }
  if (action.type === 'calculationFailed') {
    return state.inFlight
      ? applyError(state, state.inFlight, action.message)
      : state
  }
  switch (action.type) {
    case 'clearHistory':
      return { ...state, history: [], isChainOpen: false }
    case 'openHistorySheet':
      return { ...state, isHistorySheetOpen: true }
    case 'closeHistorySheet':
      return { ...state, isHistorySheetOpen: false }
  }
  if (state.inFlight) {
    return state // one request at a time: input is ignored while loading
  }
  if (action.type === 'pickReceipt') {
    return pickReceipt(state, action.id)
  }
  return applyInput(state, action)
}

/** Back to the initial state, keeping the history and the sheet. */
function reset(state: CalculatorState): CalculatorState {
  return {
    ...initialState,
    history: state.history,
    isHistorySheetOpen: state.isHistorySheetOpen,
  }
}

/** Reuses a receipt's final result as a fresh value; the chain closes. */
function pickReceipt(state: CalculatorState, id: number): CalculatorState {
  const receipt = state.history.find((r) => r.id === id)
  if (receipt === undefined) {
    return state
  }
  return {
    ...reset(state),
    current: finalResult(receipt),
    expression: lastStepText(receipt),
    isHistorySheetOpen: false,
  }
}

function applyInput(state: CalculatorState, input: Input): CalculatorState {
  switch (input.type) {
    case 'digit':
      return inputDigit(state, input.digit)
    case 'decimal':
      return inputDecimal(state)
    case 'operator':
      return inputOperator(state, input.operation)
    case 'equals':
      return inputEquals(state)
    case 'sqrt':
      return inputSqrt(state)
    case 'toggleSign':
      return toggleSign(state)
    case 'backspace':
      return backspace(state)
    case 'clear':
      return reset(state)
  }
}

/** Removes a trailing decimal point: `5.` → `5`. */
export function normalize(value: string): string {
  return value.endsWith('.') ? value.slice(0, -1) : value
}

/**
 * Starts a new typed number when the current value is a result, a picked
 * value or an error. Returns null when the input should extend `current`.
 */
function startNumber(
  state: CalculatorState,
  text: string,
): CalculatorState | null {
  if (state.error !== null || (state.isFresh && state.pendingOp === null)) {
    // A new number also starts a new receipt at the next calculation.
    return {
      ...state,
      current: text,
      isFresh: false,
      expression: '',
      error: null,
      isChainOpen: false,
    }
  }
  if (state.isFresh) {
    // A binary operation is pending: this starts its right operand.
    return { ...state, current: text, isFresh: false, awaitingOperand: false }
  }
  return null
}

function inputDigit(state: CalculatorState, digit: string): CalculatorState {
  const started = startNumber(state, digit)
  if (started) {
    return started
  }
  const { current } = state
  if (current === '0') {
    return { ...state, current: digit }
  }
  if (current === '-0') {
    return { ...state, current: `-${digit}` }
  }
  if (current.length >= MAX_INPUT_LENGTH) {
    return state
  }
  return { ...state, current: current + digit }
}

function inputDecimal(state: CalculatorState): CalculatorState {
  const started = startNumber(state, '0.')
  if (started) {
    return started
  }
  if (state.current.includes('.') || state.current.length >= MAX_INPUT_LENGTH) {
    return state
  }
  return { ...state, current: `${state.current}.` }
}

function inputOperator(
  state: CalculatorState,
  operation: BinaryOperation,
): CalculatorState {
  if (state.error !== null) {
    return state
  }
  if (state.pendingOp !== null && state.previous !== null) {
    if (state.awaitingOperand) {
      // Another operator before the right operand: replace the pending one.
      return {
        ...state,
        pendingOp: operation,
        expression: pendingExpression(state.previous, operation),
      }
    }
    return {
      ...state,
      inFlight: {
        kind: 'chain',
        operation: state.pendingOp,
        operands: [state.previous, normalize(state.current)],
        next: operation,
      },
    }
  }
  const left = normalize(state.current)
  return {
    ...state,
    current: left,
    previous: left,
    pendingOp: operation,
    awaitingOperand: true,
    isFresh: true,
    expression: pendingExpression(left, operation),
  }
}

function inputEquals(state: CalculatorState): CalculatorState {
  if (
    state.error !== null ||
    state.pendingOp === null ||
    state.previous === null ||
    state.awaitingOperand
  ) {
    return state
  }
  return {
    ...state,
    inFlight: {
      kind: 'equals',
      operation: state.pendingOp,
      operands: [state.previous, normalize(state.current)],
    },
  }
}

function inputSqrt(state: CalculatorState): CalculatorState {
  if (state.error !== null) {
    return state
  }
  const operand = normalize(state.current)
  if (state.pendingOp !== null && state.previous !== null) {
    // √ applies to the right operand; when none has been typed yet, to the
    // displayed value (`5 +` √ → `5 + √5`).
    return {
      ...state,
      inFlight: {
        kind: 'sqrtOperand',
        operation: 'sqrt',
        operands: [operand],
        left: state.previous,
        pendingOp: state.pendingOp,
      },
    }
  }
  return {
    ...state,
    inFlight: { kind: 'sqrt', operation: 'sqrt', operands: [operand] },
  }
}

function toggleSign(state: CalculatorState): CalculatorState {
  if (state.error !== null) {
    return state
  }
  if (state.awaitingOperand) {
    // Start the right operand as -0, so the next digit gives e.g. -5.
    return { ...state, current: '-0', isFresh: false, awaitingOperand: false }
  }
  const { current } = state
  if (!current.startsWith('-') && current.length >= MAX_INPUT_LENGTH) {
    return state
  }
  const toggled = current.startsWith('-') ? current.slice(1) : `-${current}`
  const isResult = state.isFresh && state.pendingOp === null
  // A zero becomes something to type into (-0 → -5); a non-zero result stays
  // fresh. Changing a result closes the chain.
  return {
    ...state,
    current: toggled,
    isFresh: state.isFresh && Number(toggled) !== 0,
    isChainOpen: state.isChainOpen && !isResult,
  }
}

function backspace(state: CalculatorState): CalculatorState {
  if (state.error !== null) {
    return reset(state)
  }
  if (state.isFresh) {
    return state
  }
  const shortened = state.current.slice(0, -1)
  return {
    ...state,
    current: shortened === '' || shortened === '-' ? '0' : shortened,
  }
}

function applyResult(
  state: CalculatorState,
  calculation: Calculation,
  result: string,
): CalculatorState {
  const done = { ...state, inFlight: null, error: null, isFresh: true }
  switch (calculation.kind) {
    case 'equals': {
      const [left, right] = calculation.operands
      return {
        ...done,
        ...recorded(state, calculation, result),
        current: result,
        previous: null,
        pendingOp: null,
        awaitingOperand: false,
        expression: `${binaryExpression(left, calculation.operation, right)} =`,
      }
    }
    case 'chain':
      return {
        ...done,
        ...recorded(state, calculation, result),
        current: result,
        previous: result,
        pendingOp: calculation.next,
        awaitingOperand: true,
        expression: pendingExpression(result, calculation.next),
      }
    case 'sqrt':
      return {
        ...done,
        ...recorded(state, calculation, result),
        current: result,
        previous: null,
        pendingOp: null,
        awaitingOperand: false,
        expression: `${sqrtExpression(calculation.operands[0])} =`,
      }
    case 'sqrtOperand':
      // Only the right operand changes; nothing is recorded yet.
      return {
        ...done,
        current: result,
        awaitingOperand: false,
        expression: attemptedExpression(calculation),
      }
  }
}

/**
 * Records a completed calculation: as a step of the open chain, or as a new
 * receipt. The chain is open afterwards.
 */
function recorded(
  state: CalculatorState,
  entry: HistoryEntry,
  result: string,
): Pick<CalculatorState, 'history' | 'isChainOpen'> {
  const record = state.isChainOpen ? appendStep : startReceipt
  return { history: record(state.history, entry, result), isChainOpen: true }
}

/** Shows the error; the operation is dropped and the chain closes. */
function applyError(
  state: CalculatorState,
  calculation: Calculation,
  message: string,
): CalculatorState {
  return {
    ...reset(state),
    error: message,
    expression: attemptedExpression(calculation),
  }
}

/** The calculation as text, e.g. `5 ÷ 0`, `√-4` or `5 + √9`. */
function attemptedExpression(calculation: Calculation): string {
  switch (calculation.kind) {
    case 'equals':
    case 'chain': {
      const [left, right] = calculation.operands
      return binaryExpression(left, calculation.operation, right)
    }
    case 'sqrt':
      return sqrtExpression(calculation.operands[0])
    case 'sqrtOperand':
      return binaryExpression(
        calculation.left,
        calculation.pendingOp,
        sqrtExpression(calculation.operands[0]),
      )
  }
}
