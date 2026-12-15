import { describe, expect, it } from 'vitest'
import { SAMPLE_HISTORY } from './sampleHistory'

describe('SAMPLE_HISTORY', () => {
  it('lists the example receipts newest first', () => {
    expect(SAMPLE_HISTORY).toEqual([
      { id: 4, lines: ['1 ÷ 3', '0.33333333'] },
      { id: 3, lines: ['200 × 15%', '30'] },
      { id: 2, lines: ['2 ^ 0.5', '1.4142136'] },
      { id: 1, lines: ['13 + 5', '18', '× 2', '36'] },
    ])
  })
})
