import { describe, expect, it } from 'vitest'
import {
  MAX_INPUT_LENGTH,
  calculatorReducer,
  initialState,
  isLoading,
  normalize,
} from './calculatorReducer'
import type {
  BinaryOperation,
  CalculatorAction,
  CalculatorState,
} from './types'

const digit = (d: string): CalculatorAction => ({ type: 'digit', digit: d })
const decimal: CalculatorAction = { type: 'decimal' }
const op = (operation: BinaryOperation): CalculatorAction => ({
  type: 'operator',
  operation,
})
const equals: CalculatorAction = { type: 'equals' }
const sqrt: CalculatorAction = { type: 'sqrt' }
const toggleSign: CalculatorAction = { type: 'toggleSign' }
const backspace: CalculatorAction = { type: 'backspace' }
const clear: CalculatorAction = { type: 'clear' }
const succeed = (result: string): CalculatorAction => ({
  type: 'calculationSucceeded',
  result,
})
const fail = (message: string): CalculatorAction => ({
  type: 'calculationFailed',
  message,
})
const pick = (id: number): CalculatorAction => ({ type: 'pickReceipt', id })

/** Typing a number: `typed('12.5')` → digit and decimal actions. */
function typed(text: string): CalculatorAction[] {
  return [...text].map((ch) => (ch === '.' ? decimal : digit(ch)))
}

function run(
  ...actions: (CalculatorAction | CalculatorAction[])[]
): CalculatorState {
  return actions.flat().reduce(calculatorReducer, initialState)
}

function runFrom(
  state: CalculatorState,
  ...actions: CalculatorAction[]
): CalculatorState {
  return actions.reduce(calculatorReducer, state)
}

describe('calculatorReducer', () => {
  it('starts at a fresh 0', () => {
    expect(initialState).toMatchObject({
      current: '0',
      isFresh: true,
      expression: '',
    })
    expect(isLoading(initialState)).toBe(false)
  })

  describe('rule 1: digits', () => {
    it('replaces the initial 0 and then appends', () => {
      expect(run(typed('123')).current).toBe('123')
    })

    it('starts a new number after a result and clears the expression', () => {
      const result = run(
        typed('13'),
        op('add'),
        typed('5'),
        equals,
        succeed('18'),
      )
      expect(result.expression).toBe('13 + 5 =')

      const next = runFrom(result, digit('7'))
      expect(next).toMatchObject({
        current: '7',
        isFresh: false,
        expression: '',
      })
    })

    it('starts the right operand after an operator', () => {
      const state = run(typed('13'), op('add'), digit('5'))
      expect(state).toMatchObject({
        current: '5',
        previous: '13',
        pendingOp: 'add',
        awaitingOperand: false,
        expression: '13 +',
      })
    })

    it('starts a new number after an error', () => {
      const state = run(
        typed('5'),
        op('divide'),
        digit('0'),
        equals,
        fail("Can't divide by zero"),
      )
      const next = runFrom(state, digit('4'))
      expect(next).toMatchObject({ current: '4', error: null, expression: '' })
    })
  })

  describe('rule 2: decimal point', () => {
    it('appends a decimal point once', () => {
      expect(run(typed('1.2.3')).current).toBe('1.23')
    })

    it('gives 0. on a fresh input', () => {
      expect(run(decimal, digit('5')).current).toBe('0.5')
    })

    it('gives 0. for a new right operand', () => {
      expect(run(digit('2'), op('multiply'), decimal).current).toBe('0.')
    })

    it('gives 0. after a result', () => {
      const result = run(
        typed('1'),
        op('add'),
        typed('1'),
        equals,
        succeed('2'),
      )
      expect(runFrom(result, decimal).current).toBe('0.')
    })
  })

  describe('rule 3: leading zeros', () => {
    it('replaces a lone zero', () => {
      expect(run(typed('007')).current).toBe('7')
    })

    it('replaces -0 with the negative digit', () => {
      expect(run(toggleSign, digit('5')).current).toBe('-5')
    })

    it('keeps zeros after a decimal point', () => {
      expect(run(typed('0.007')).current).toBe('0.007')
    })
  })

  describe('rule 4: length limit', () => {
    it(`ignores digits beyond ${MAX_INPUT_LENGTH} characters`, () => {
      const state = run(typed('1'.repeat(MAX_INPUT_LENGTH + 5)))
      expect(state.current).toBe('1'.repeat(MAX_INPUT_LENGTH))
    })

    it('ignores a decimal point at the limit', () => {
      const state = run(typed('1'.repeat(MAX_INPUT_LENGTH)), decimal)
      expect(state.current).toHaveLength(MAX_INPUT_LENGTH)
    })

    it('counts the minus sign', () => {
      const state = run(typed('1'.repeat(MAX_INPUT_LENGTH)), toggleSign)
      expect(state.current).toBe('1'.repeat(MAX_INPUT_LENGTH))
    })
  })

  describe('rule 5: binary operators', () => {
    it('stores the left operand and shows it in the expression', () => {
      const state = run(typed('13'), op('add'))
      expect(state).toMatchObject({
        current: '13',
        previous: '13',
        pendingOp: 'add',
        awaitingOperand: true,
        isFresh: true,
        expression: '13 +',
      })
    })

    it('replaces the operator when pressed again before a right operand', () => {
      const state = run(typed('13'), op('add'), op('multiply'))
      expect(state).toMatchObject({ pendingOp: 'multiply', expression: '13 ×' })
    })

    it('uses typographic symbols and the percentage form', () => {
      expect(run(digit('9'), op('subtract')).expression).toBe('9 −')
      expect(run(digit('9'), op('divide')).expression).toBe('9 ÷')
      expect(run(digit('9'), op('power')).expression).toBe('9 ^')
      expect(run(typed('200'), op('percentage')).expression).toBe('200 × %')
    })

    it('calculates first when a right operand is typed (chain)', () => {
      const state = run(typed('13'), op('add'), typed('5'), op('multiply'))
      expect(state.inFlight).toEqual({
        kind: 'chain',
        operation: 'add',
        operands: ['13', '5'],
        next: 'multiply',
      })

      const chained = runFrom(state, succeed('18'))
      expect(chained).toMatchObject({
        current: '18',
        previous: '18',
        pendingOp: 'multiply',
        awaitingOperand: true,
        isFresh: true,
        expression: '18 ×',
        inFlight: null,
      })
    })

    it('continues from a result', () => {
      const result = run(
        typed('13'),
        op('add'),
        typed('5'),
        equals,
        succeed('18'),
      )
      expect(runFrom(result, op('multiply'))).toMatchObject({
        previous: '18',
        pendingOp: 'multiply',
        expression: '18 ×',
      })
    })
  })

  describe('rule 6: equals', () => {
    it('requests the pending calculation', () => {
      const state = run(typed('12'), op('divide'), typed('4'), equals)
      expect(state.inFlight).toEqual({
        kind: 'equals',
        operation: 'divide',
        operands: ['12', '4'],
      })
    })

    it('shows the result and the full expression', () => {
      const state = run(
        typed('12'),
        op('divide'),
        typed('4'),
        equals,
        succeed('3'),
      )
      expect(state).toMatchObject({
        current: '3',
        previous: null,
        pendingOp: null,
        isFresh: true,
        expression: '12 ÷ 4 =',
        inFlight: null,
      })
    })

    it('renders percentage as a × b%', () => {
      const state = run(
        typed('200'),
        op('percentage'),
        typed('15'),
        equals,
        succeed('30'),
      )
      expect(state.expression).toBe('200 × 15% =')
    })

    it('does nothing without a pending operation', () => {
      const state = run(typed('5'))
      expect(runFrom(state, equals)).toBe(state)
    })

    it('does nothing before the right operand is typed', () => {
      const state = run(typed('5'), op('add'))
      expect(runFrom(state, equals)).toBe(state)
    })

    it('does nothing when pressed again', () => {
      const state = run(typed('1'), op('add'), typed('2'), equals, succeed('3'))
      expect(runFrom(state, equals)).toBe(state)
    })
  })

  describe('rule 7: square root', () => {
    it('requests √ of the current value', () => {
      const state = run(typed('9'), sqrt)
      expect(state.inFlight).toEqual({
        kind: 'sqrt',
        operation: 'sqrt',
        operands: ['9'],
      })

      expect(runFrom(state, succeed('3'))).toMatchObject({
        current: '3',
        isFresh: true,
        expression: '√9 =',
        inFlight: null,
      })
    })

    it('applies √ to the typed right operand only', () => {
      const state = run(typed('5'), op('add'), typed('9'), sqrt)
      expect(state.inFlight).toMatchObject({
        kind: 'sqrtOperand',
        operands: ['9'],
      })

      const rooted = runFrom(state, succeed('3'))
      expect(rooted).toMatchObject({
        current: '3',
        previous: '5',
        pendingOp: 'add',
        awaitingOperand: false,
        isFresh: true,
        expression: '5 + √9',
      })

      const total = runFrom(rooted, equals)
      expect(total.inFlight).toMatchObject({
        kind: 'equals',
        operands: ['5', '3'],
      })
    })

    it('applies √ to the displayed value when no right operand is typed', () => {
      const state = run(typed('5'), op('add'), sqrt)
      expect(state.inFlight).toMatchObject({
        kind: 'sqrtOperand',
        operands: ['5'],
      })
      expect(runFrom(state, succeed('2.23606797749979')).expression).toBe(
        '5 + √5',
      )
    })

    it('shows the percentage form for a rooted right operand', () => {
      const state = run(
        typed('200'),
        op('percentage'),
        typed('225'),
        sqrt,
        succeed('15'),
      )
      expect(state.expression).toBe('200 × √225%')
    })

    it('starts a new right operand when a digit follows a rooted one', () => {
      const state = run(
        typed('5'),
        op('add'),
        typed('9'),
        sqrt,
        succeed('3'),
        digit('4'),
      )
      expect(state).toMatchObject({
        current: '4',
        previous: '5',
        pendingOp: 'add',
      })
    })
  })

  describe('rule 8: toggle sign', () => {
    it('toggles a typed number', () => {
      expect(run(typed('12'), toggleSign).current).toBe('-12')
      expect(run(typed('12'), toggleSign, toggleSign).current).toBe('12')
    })

    it('toggles a result and keeps it fresh', () => {
      const state = run(typed('9'), sqrt, succeed('3'), toggleSign)
      expect(state).toMatchObject({ current: '-3', isFresh: true })
    })

    it('starts the right operand as -0 after an operator', () => {
      const state = run(typed('5'), op('multiply'), toggleSign, digit('2'))
      expect(state).toMatchObject({
        current: '-2',
        previous: '5',
        awaitingOperand: false,
      })
    })

    it('is ignored on an error', () => {
      const state = run(digit('1'), op('divide'), digit('0'), equals, fail('x'))
      expect(runFrom(state, toggleSign)).toBe(state)
    })
  })

  describe('rule 9: backspace', () => {
    it('removes the last character', () => {
      expect(run(typed('123'), backspace).current).toBe('12')
      expect(run(typed('1.5'), backspace).current).toBe('1.')
    })

    it('leaves 0 when the number is gone', () => {
      expect(run(digit('7'), backspace).current).toBe('0')
      expect(run(digit('7'), toggleSign, backspace).current).toBe('0')
    })

    it('does nothing on a fresh result', () => {
      const state = run(typed('9'), sqrt, succeed('3'))
      expect(runFrom(state, backspace)).toBe(state)
    })

    it('acts like AC on an error', () => {
      const state = run(digit('1'), op('divide'), digit('0'), equals, fail('x'))
      expect(runFrom(state, backspace)).toEqual(initialState)
    })
  })

  describe('rule 10: all clear', () => {
    it('resets everything', () => {
      const state = run(typed('13'), op('add'), typed('5'))
      expect(runFrom(state, clear)).toEqual(initialState)
    })
  })

  describe('rule 11: trailing decimal point', () => {
    it('is removed before sending', () => {
      const state = run(typed('5.'), op('add'), typed('2.'), equals)
      expect(state.inFlight).toMatchObject({ operands: ['5', '2'] })
    })

    it('is removed from the left operand and expression', () => {
      expect(run(typed('5.'), op('add'))).toMatchObject({
        previous: '5',
        expression: '5 +',
      })
    })

    it('is removed before √', () => {
      expect(run(typed('4.'), sqrt).inFlight).toMatchObject({ operands: ['4'] })
    })

    it('normalize leaves other values alone', () => {
      expect(normalize('5.')).toBe('5')
      expect(normalize('5.5')).toBe('5.5')
      expect(normalize('1E+20')).toBe('1E+20')
    })
  })

  describe('rule 12: while a request is in flight', () => {
    const loading = run(typed('12'), op('divide'), typed('4'), equals)

    it('is loading', () => {
      expect(isLoading(loading)).toBe(true)
    })

    it.each<[string, CalculatorAction]>([
      ['digit', digit('1')],
      ['decimal', decimal],
      ['operator', op('add')],
      ['equals', equals],
      ['sqrt', sqrt],
      ['toggle sign', toggleSign],
      ['backspace', backspace],
      ['clear', clear],
    ])('ignores %s', (_, action) => {
      expect(calculatorReducer(loading, action)).toBe(loading)
    })

    it('ignores results when nothing is in flight', () => {
      const state = run(typed('5'))
      expect(runFrom(state, succeed('1'))).toBe(state)
      expect(runFrom(state, fail('x'))).toBe(state)
    })
  })

  describe('rule 13: errors', () => {
    const failed = run(
      typed('5'),
      op('divide'),
      typed('0'),
      equals,
      fail("Can't divide by zero"),
    )

    it('shows the message and the attempted expression, and clears the operation', () => {
      expect(failed).toMatchObject({
        error: "Can't divide by zero",
        expression: '5 ÷ 0',
        previous: null,
        pendingOp: null,
        inFlight: null,
      })
    })

    it('describes failed chains and square roots', () => {
      expect(
        run(typed('5'), op('divide'), typed('0'), op('add'), fail('x'))
          .expression,
      ).toBe('5 ÷ 0')
      expect(run(digit('4'), toggleSign, sqrt, fail('x')).expression).toBe(
        '√-4',
      )
      expect(
        run(digit('5'), op('add'), digit('4'), toggleSign, sqrt, fail('x'))
          .expression,
      ).toBe('5 + √-4')
    })

    it('ignores operators, equals and √ until recovery', () => {
      expect(runFrom(failed, op('add'))).toBe(failed)
      expect(runFrom(failed, equals)).toBe(failed)
      expect(runFrom(failed, sqrt)).toBe(failed)
    })

    it('recovers with AC', () => {
      expect(runFrom(failed, clear)).toEqual(initialState)
    })

    it('recovers with a decimal point', () => {
      expect(runFrom(failed, decimal)).toMatchObject({
        current: '0.',
        error: null,
      })
    })
  })

  describe('history', () => {
    const add13and5: CalculatorAction[] = [
      ...typed('13'),
      op('add'),
      ...typed('5'),
      equals,
      succeed('18'),
    ]

    it('records a calculation as a new receipt and opens the chain', () => {
      const state = run(add13and5)
      expect(state.history).toEqual([{ id: 1, lines: ['13 + 5', '18'] }])
      expect(state.isChainOpen).toBe(true)
    })

    it('continues the same receipt after a result', () => {
      const state = run(
        add13and5,
        op('multiply'),
        digit('2'),
        equals,
        succeed('36'),
      )
      expect(state.history).toEqual([
        { id: 1, lines: ['13 + 5', '18', '× 2', '36'] },
      ])
    })

    it('records chained operators as steps', () => {
      const state = run(
        typed('13'),
        op('add'),
        typed('5'),
        op('multiply'),
        succeed('18'),
        digit('2'),
        equals,
        succeed('36'),
      )
      expect(state.history).toEqual([
        { id: 1, lines: ['13 + 5', '18', '× 2', '36'] },
      ])
    })

    it('appends √ to the open chain', () => {
      const state = run(add13and5, sqrt, succeed('4.242640687119285'))
      expect(state.history[0].lines).toEqual([
        '13 + 5',
        '18',
        '√',
        '4.242640687119285',
      ])
      expect(state.expression).toBe('√18 =')
    })

    it('records √ of a typed number as a new receipt', () => {
      const state = run(digit('9'), sqrt, succeed('3'))
      expect(state.history).toEqual([{ id: 1, lines: ['√9', '3'] }])
    })

    it('does not record √ of a right operand', () => {
      const state = run(typed('5'), op('add'), typed('9'), sqrt, succeed('3'))
      expect(state.history).toEqual([])
    })

    it('starts a new receipt after a new number is typed', () => {
      const state = run(
        add13and5,
        typed('7'),
        op('add'),
        digit('1'),
        equals,
        succeed('8'),
      )
      expect(state.history.map((r) => r.lines)).toEqual([
        ['7 + 1', '8'],
        ['13 + 5', '18'],
      ])
    })

    it.each<[string, CalculatorAction[]]>([
      ['AC', [clear]],
      ['±', [toggleSign]],
      ['an error', [op('divide'), digit('0'), equals, fail('x')]],
    ])('closes the chain after %s and keeps the history', (_, actions) => {
      const state = run(add13and5, ...actions)
      expect(state.isChainOpen).toBe(false)
      expect(state.history).toHaveLength(1)
    })

    it('keeps the chain open when ± changes a right operand', () => {
      const state = run(add13and5, op('add'), digit('2'), toggleSign)
      expect(state.isChainOpen).toBe(true)
    })

    it('picks a receipt: its result becomes a fresh value and the chain closes', () => {
      const history = run(
        add13and5,
        op('multiply'),
        digit('2'),
        equals,
        succeed('36'),
        typed('4'),
      )
      const picked = runFrom(history, op('add'), pick(1))
      expect(picked).toMatchObject({
        current: '36',
        expression: '18 × 2 =',
        isFresh: true,
        previous: null,
        pendingOp: null,
        isChainOpen: false,
      })

      const next = runFrom(picked, op('add'), digit('1'), equals, succeed('37'))
      expect(next.history.map((r) => r.lines)).toEqual([
        ['36 + 1', '37'],
        ['13 + 5', '18', '× 2', '36'],
      ])
    })

    it('ignores an unknown receipt', () => {
      const state = run(add13and5)
      expect(runFrom(state, pick(99))).toBe(state)
    })

    it('clears the history', () => {
      const state = runFrom(run(add13and5), { type: 'clearHistory' })
      expect(state.history).toEqual([])
      expect(state.isChainOpen).toBe(false)
    })

    it('opens and closes the history sheet, and closes it on pick', () => {
      const open = runFrom(run(add13and5), { type: 'openHistorySheet' })
      expect(open.isHistorySheetOpen).toBe(true)
      expect(runFrom(open, clear).isHistorySheetOpen).toBe(true)
      expect(
        runFrom(open, { type: 'closeHistorySheet' }).isHistorySheetOpen,
      ).toBe(false)
      expect(runFrom(open, pick(1)).isHistorySheetOpen).toBe(false)
    })

    it('ignores a pick while loading but still opens the sheet', () => {
      const loading = run(add13and5, op('add'), digit('1'), equals)
      expect(runFrom(loading, pick(1))).toBe(loading)
      expect(
        runFrom(loading, { type: 'openHistorySheet' }).isHistorySheetOpen,
      ).toBe(true)
    })
  })
})
