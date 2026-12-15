import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { calculate } from '../api/client'
import type { CalculateResult } from '../api/types'
import { SAMPLE_HISTORY } from '../state/sampleHistory'
import { useCalculator } from './useCalculator'

vi.mock('../api/client', () => ({ calculate: vi.fn<typeof calculate>() }))

const calculateMock = vi.mocked(calculate)

beforeEach(() => {
  calculateMock.mockReset()
})

/** Renders the hook with an empty history. */
function setup() {
  const { result } = renderHook(() => useCalculator([]))
  const press = (...inputs: Parameters<typeof result.current.press>[0][]) => {
    for (const input of inputs) {
      act(() => result.current.press(input))
    }
  }
  return { result, press }
}

describe('useCalculator', () => {
  it('starts with the example receipts, or with the history it is given', () => {
    expect(renderHook(() => useCalculator()).result.current.state.history).toBe(
      SAMPLE_HISTORY,
    )
    expect(
      renderHook(() => useCalculator([])).result.current.state.history,
    ).toEqual([])
  })

  it('sends the calculation and shows the result', async () => {
    calculateMock.mockResolvedValue({ ok: true, result: '18' })
    const { result, press } = setup()

    press(
      { type: 'digit', digit: '1' },
      { type: 'digit', digit: '3' },
      { type: 'operator', operation: 'add' },
      { type: 'digit', digit: '5' },
      { type: 'equals' },
    )

    expect(calculateMock).toHaveBeenCalledExactlyOnceWith('add', ['13', '5'])
    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.state.current).toBe('18'))
    expect(result.current.isLoading).toBe(false)
    expect(result.current.state.expression).toBe('13 + 5 =')
  })

  it('shows the error message when the calculation fails', async () => {
    calculateMock.mockResolvedValue({
      ok: false,
      code: 'DIVISION_BY_ZERO',
      message: "Can't divide by zero",
    })
    const { result, press } = setup()

    press(
      { type: 'digit', digit: '5' },
      { type: 'operator', operation: 'divide' },
      { type: 'digit', digit: '0' },
      { type: 'equals' },
    )

    await waitFor(() =>
      expect(result.current.state.error).toBe("Can't divide by zero"),
    )
    expect(result.current.isLoading).toBe(false)
  })

  it('sends one request at a time and ignores input while loading', async () => {
    let resolve: (value: CalculateResult) => void = () => {}
    calculateMock.mockReturnValue(new Promise((r) => (resolve = r)))
    const { result, press } = setup()

    press({ type: 'digit', digit: '9' }, { type: 'sqrt' })
    press({ type: 'sqrt' }, { type: 'digit', digit: '4' })

    expect(calculateMock).toHaveBeenCalledOnce()
    expect(result.current.state.current).toBe('9')

    await act(async () => resolve({ ok: true, result: '3' }))
    expect(result.current.state.current).toBe('3')
  })

  it('ignores a response after unmounting', async () => {
    let resolve: (value: CalculateResult) => void = () => {}
    calculateMock.mockReturnValue(new Promise((r) => (resolve = r)))
    const { result, unmount } = renderHook(() => useCalculator())

    act(() => result.current.press({ type: 'sqrt' }))
    unmount()
    await act(async () => resolve({ ok: true, result: '0' }))

    expect(calculateMock).toHaveBeenCalledOnce()
  })

  it('records history, reuses a receipt and clears the history', async () => {
    calculateMock.mockResolvedValue({ ok: true, result: '3' })
    const { result, press } = setup()

    press({ type: 'digit', digit: '9' }, { type: 'sqrt' })
    await waitFor(() => expect(result.current.state.history).toHaveLength(1))

    press({ type: 'digit', digit: '4' })
    act(() => result.current.pickReceipt(1))
    expect(result.current.state).toMatchObject({
      current: '3',
      expression: '√9 =',
    })

    act(() => result.current.clearHistory())
    expect(result.current.state.history).toEqual([])
  })

  it('opens and closes the history sheet', () => {
    const { result } = setup()

    act(() => result.current.openHistorySheet())
    expect(result.current.state.isHistorySheetOpen).toBe(true)

    act(() => result.current.closeHistorySheet())
    expect(result.current.state.isHistorySheetOpen).toBe(false)
  })
})
