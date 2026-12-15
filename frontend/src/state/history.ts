import { OPERATION_SYMBOLS, binaryExpression, sqrtExpression } from './symbols'
import type { BinaryOperation } from './types'

/** Maximum number of receipts kept; the oldest is dropped first. */
export const MAX_RECEIPTS = 20

/**
 * One chain of calculations. `lines` alternates expressions and results:
 * `[firstExpression, result1, step2, result2, …]`, e.g.
 * `['13 + 5', '18', '× 2', '36']`.
 */
export interface Receipt {
  id: number
  lines: string[]
}

/** A completed calculation that goes into the history. */
export type HistoryEntry =
  | { operation: BinaryOperation; operands: [string, string] }
  | { operation: 'sqrt'; operands: [string] }

/** First line of a receipt: `13 + 5`, `200 × 15%`, `√2`. */
function firstLine(entry: HistoryEntry): string {
  if (entry.operation === 'sqrt') {
    return sqrtExpression(entry.operands[0])
  }
  const [left, right] = entry.operands
  return binaryExpression(left, entry.operation, right)
}

/** A step continuing from the previous result: `× 2`, `× 15%`, `√`. */
function stepLine(entry: HistoryEntry): string {
  if (entry.operation === 'sqrt') {
    return OPERATION_SYMBOLS.sqrt
  }
  const right = entry.operands[1]
  if (entry.operation === 'percentage') {
    return `${OPERATION_SYMBOLS.multiply} ${right}%`
  }
  return `${OPERATION_SYMBOLS[entry.operation]} ${right}`
}

/** Adds a new receipt for `entry` at the top (newest first). */
export function startReceipt(
  history: Receipt[],
  entry: HistoryEntry,
  result: string,
): Receipt[] {
  const id = (history[0]?.id ?? 0) + 1
  return [{ id, lines: [firstLine(entry), result] }, ...history].slice(
    0,
    MAX_RECEIPTS,
  )
}

/** Appends `entry` as a step to the newest receipt. */
export function appendStep(
  history: Receipt[],
  entry: HistoryEntry,
  result: string,
): Receipt[] {
  const [newest, ...older] = history
  if (newest === undefined) {
    return startReceipt(history, entry, result)
  }
  return [
    { ...newest, lines: [...newest.lines, stepLine(entry), result] },
    ...older,
  ]
}

export function finalResult(receipt: Receipt): string {
  return receipt.lines[receipt.lines.length - 1]
}

/** The receipt's last calculation as display text: `13 + 5 =`, `18 × 2 =`, `√18 =`. */
export function lastStepText(receipt: Receipt): string {
  const { lines } = receipt
  if (lines.length === 2) {
    return `${lines[0]} =`
  }
  const previousResult = lines[lines.length - 3]
  const step = lines[lines.length - 2]
  if (step === OPERATION_SYMBOLS.sqrt) {
    return `${sqrtExpression(previousResult)} =`
  }
  return `${previousResult} ${step} =`
}
