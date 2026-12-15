import type { Operation } from '../api/types'
import type { Receipt } from './history'

/** Operations that take a left and a right operand (all but sqrt). */
export type BinaryOperation = Exclude<Operation, 'sqrt'>

/** A key press, from the on-screen keys or the keyboard. */
export type Input =
  | { type: 'digit'; digit: string }
  | { type: 'decimal' }
  | { type: 'operator'; operation: BinaryOperation }
  | { type: 'equals' }
  | { type: 'sqrt' }
  | { type: 'toggleSign' }
  | { type: 'backspace' }
  | { type: 'clear' }

/**
 * A request the reducer has decided to send. `kind` says how the result is
 * used when it arrives:
 * - `equals`: `a op b =` is complete;
 * - `chain`: an operator was pressed after `a op b`, so the result becomes the
 *   left operand of `next`;
 * - `sqrt`: √ of the current value, as a complete calculation;
 * - `sqrtOperand`: √ of the right operand while a binary operation is pending.
 */
export type Calculation =
  | { kind: 'equals'; operation: BinaryOperation; operands: [string, string] }
  | {
      kind: 'chain'
      operation: BinaryOperation
      operands: [string, string]
      next: BinaryOperation
    }
  | { kind: 'sqrt'; operation: 'sqrt'; operands: [string] }
  | {
      kind: 'sqrtOperand'
      operation: 'sqrt'
      operands: [string]
      left: string
      pendingOp: BinaryOperation
    }

export type CalculatorAction =
  | Input
  | { type: 'calculationSucceeded'; result: string }
  | { type: 'calculationFailed'; message: string }
  | { type: 'pickReceipt'; id: number }
  | { type: 'clearHistory' }
  | { type: 'openHistorySheet' }
  | { type: 'closeHistorySheet' }

export interface CalculatorState {
  /** The number being typed, or the last result. */
  current: string
  /** The left operand while a binary operation is pending. */
  previous: string | null
  pendingOp: BinaryOperation | null
  /** True right after an operator: no right operand has been entered yet. */
  awaitingOperand: boolean
  /** True when the next digit replaces `current` instead of appending to it. */
  isFresh: boolean
  /** The top display line, e.g. `13 +` or `13 + 5 =`. */
  expression: string
  /** User-facing error message, or null. */
  error: string | null
  /** The request being sent; while set, all input is ignored (loading). */
  inFlight: Calculation | null
  /** Receipts, newest first. */
  history: Receipt[]
  /** Whether the next calculation continues the newest receipt. */
  isChainOpen: boolean
  /** Whether the history sheet is open (phone layout). */
  isHistorySheetOpen: boolean
}
