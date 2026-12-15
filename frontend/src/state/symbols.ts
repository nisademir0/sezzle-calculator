import type { Operation } from '../api/types'
import type { BinaryOperation } from './types'

/** Display symbol for every operation. */
export const OPERATION_SYMBOLS: Record<Operation, string> = {
  add: '+',
  subtract: '−',
  multiply: '×',
  divide: '÷',
  power: '^',
  sqrt: '√',
  percentage: '%',
}

/** `a op b`; percentage reads as `a × b%`. */
export function binaryExpression(
  left: string,
  operation: BinaryOperation,
  right: string,
): string {
  if (operation === 'percentage') {
    return `${left} × ${right}%`
  }
  return `${left} ${OPERATION_SYMBOLS[operation]} ${right}`
}

/** `a op` while the right operand is still missing; percentage reads as `a × %`. */
export function pendingExpression(
  left: string,
  operation: BinaryOperation,
): string {
  if (operation === 'percentage') {
    return `${left} × %`
  }
  return `${left} ${OPERATION_SYMBOLS[operation]}`
}

/** `√a` */
export function sqrtExpression(operand: string): string {
  return `${OPERATION_SYMBOLS.sqrt}${operand}`
}
