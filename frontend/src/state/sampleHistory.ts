import { appendStep, startReceipt, type Receipt } from './history'

/**
 * Example receipts shown when the app opens, so the history panel shows what
 * it does before the first calculation. The results are what the API returns.
 * Clear removes them like any other receipt.
 */
export const SAMPLE_HISTORY: Receipt[] = [
  (h: Receipt[]) =>
    appendStep(
      startReceipt(h, { operation: 'add', operands: ['13', '5'] }, '18'),
      { operation: 'multiply', operands: ['18', '2'] },
      '36',
    ),
  (h: Receipt[]) =>
    startReceipt(
      h,
      { operation: 'power', operands: ['2', '0.5'] },
      '1.4142136',
    ),
  (h: Receipt[]) =>
    startReceipt(h, { operation: 'percentage', operands: ['200', '15'] }, '30'),
  (h: Receipt[]) =>
    startReceipt(
      h,
      { operation: 'divide', operands: ['1', '3'] },
      '0.33333333',
    ),
].reduce<Receipt[]>((history, add) => add(history), [])
