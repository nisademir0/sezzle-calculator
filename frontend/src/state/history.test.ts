import { describe, expect, it } from 'vitest'
import {
  MAX_RECEIPTS,
  appendStep,
  finalResult,
  lastStepText,
  startReceipt,
  type Receipt,
} from './history'

describe('startReceipt', () => {
  it('creates a receipt with the full expression and the result', () => {
    const history = startReceipt(
      [],
      { operation: 'add', operands: ['13', '5'] },
      '18',
    )
    expect(history).toEqual([{ id: 1, lines: ['13 + 5', '18'] }])
  })

  it('adds the newest receipt first with a new id', () => {
    const first = startReceipt(
      [],
      { operation: 'add', operands: ['1', '1'] },
      '2',
    )
    const second = startReceipt(
      first,
      { operation: 'divide', operands: ['9', '3'] },
      '3',
    )
    expect(second.map((r) => r.id)).toEqual([2, 1])
    expect(second[0].lines).toEqual(['9 ÷ 3', '3'])
  })

  it('writes percentage as a × b% and square root as √a', () => {
    expect(
      startReceipt(
        [],
        { operation: 'percentage', operands: ['200', '15'] },
        '30',
      )[0].lines,
    ).toEqual(['200 × 15%', '30'])
    expect(
      startReceipt(
        [],
        { operation: 'sqrt', operands: ['2'] },
        '1.414213562373095',
      )[0].lines,
    ).toEqual(['√2', '1.414213562373095'])
  })

  it(`keeps at most ${MAX_RECEIPTS} receipts, dropping the oldest`, () => {
    let history: Receipt[] = []
    for (let i = 1; i <= MAX_RECEIPTS + 3; i++) {
      history = startReceipt(
        history,
        { operation: 'add', operands: [String(i), '0'] },
        String(i),
      )
    }
    expect(history).toHaveLength(MAX_RECEIPTS)
    expect(finalResult(history[0])).toBe(String(MAX_RECEIPTS + 3))
    expect(finalResult(history[MAX_RECEIPTS - 1])).toBe('4')
  })
})

describe('appendStep', () => {
  const first = startReceipt(
    [],
    { operation: 'add', operands: ['13', '5'] },
    '18',
  )

  it('continues the newest receipt from its result', () => {
    const history = appendStep(
      first,
      { operation: 'multiply', operands: ['18', '2'] },
      '36',
    )
    expect(history).toEqual([{ id: 1, lines: ['13 + 5', '18', '× 2', '36'] }])
  })

  it('leaves older receipts alone', () => {
    const two = startReceipt(
      first,
      { operation: 'subtract', operands: ['9', '4'] },
      '5',
    )
    const history = appendStep(
      two,
      { operation: 'power', operands: ['5', '2'] },
      '25',
    )
    expect(history[0].lines).toEqual(['9 − 4', '5', '^ 2', '25'])
    expect(history[1]).toBe(two[1])
  })

  it('writes √ and percentage steps', () => {
    const rooted = appendStep(
      first,
      { operation: 'sqrt', operands: ['18'] },
      '4.242640687119285',
    )
    expect(rooted[0].lines.slice(2)).toEqual(['√', '4.242640687119285'])

    const percent = appendStep(
      first,
      { operation: 'percentage', operands: ['18', '15'] },
      '2.7',
    )
    expect(percent[0].lines.slice(2)).toEqual(['× 15%', '2.7'])
  })

  it('starts a receipt when the history is empty', () => {
    const history = appendStep(
      [],
      { operation: 'add', operands: ['1', '2'] },
      '3',
    )
    expect(history).toEqual([{ id: 1, lines: ['1 + 2', '3'] }])
  })
})

describe('lastStepText', () => {
  it.each<[string[], string]>([
    [['13 + 5', '18'], '13 + 5 ='],
    [['13 + 5', '18', '× 2', '36'], '18 × 2 ='],
    [['13 + 5', '18', '√', '4.242640687119285'], '√18 ='],
    [['13 + 5', '18', '× 15%', '2.7'], '18 × 15% ='],
    [['√2', '1.414213562373095'], '√2 ='],
  ])('describes %j as %s', (lines, text) => {
    expect(lastStepText({ id: 1, lines })).toBe(text)
  })
})
