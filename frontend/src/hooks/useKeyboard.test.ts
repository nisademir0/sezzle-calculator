import { fireEvent, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Input } from '../state/types'
import { useKeyboard } from './useKeyboard'

function setup() {
  const onInput = vi.fn<(input: Input) => void>()
  const hook = renderHook(() => useKeyboard(onInput))
  return { onInput, ...hook }
}

/** Dispatches a keydown on window; returns false if the default was prevented. */
function press(
  key: string,
  init: KeyboardEventInit = {},
  target: Window | Element = window,
) {
  return fireEvent.keyDown(target, { key, ...init })
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('useKeyboard', () => {
  it.each<[string, Input]>([
    ['0', { type: 'digit', digit: '0' }],
    ['7', { type: 'digit', digit: '7' }],
    ['.', { type: 'decimal' }],
    [',', { type: 'decimal' }],
    ['+', { type: 'operator', operation: 'add' }],
    ['-', { type: 'operator', operation: 'subtract' }],
    ['*', { type: 'operator', operation: 'multiply' }],
    ['/', { type: 'operator', operation: 'divide' }],
    ['^', { type: 'operator', operation: 'power' }],
    ['%', { type: 'operator', operation: 'percentage' }],
    ['s', { type: 'sqrt' }],
    ['S', { type: 'sqrt' }],
    ['n', { type: 'toggleSign' }],
    ['Enter', { type: 'equals' }],
    ['=', { type: 'equals' }],
    ['Backspace', { type: 'backspace' }],
    ['Escape', { type: 'clear' }],
  ])('maps %s and prevents its default action', (key, input) => {
    const { onInput } = setup()

    const notPrevented = press(key)

    expect(onInput).toHaveBeenCalledExactlyOnceWith(input)
    expect(notPrevented).toBe(false)
  })

  it.each(['a', 'Tab', 'ArrowUp', 'F5', ' ', 'toString'])(
    'ignores %j',
    (key) => {
      const { onInput } = setup()

      const notPrevented = press(key)

      expect(onInput).not.toHaveBeenCalled()
      expect(notPrevented).toBe(true)
    },
  )

  it.each(['ctrlKey', 'metaKey', 'altKey'])(
    'ignores keys with %s',
    (modifier) => {
      const { onInput } = setup()

      const notPrevented = press('1', { [modifier]: true })

      expect(onInput).not.toHaveBeenCalled()
      expect(notPrevented).toBe(true)
    },
  )

  it('ignores keys typed into a text field', () => {
    const { onInput } = setup()
    const field = document.createElement('input')
    document.body.append(field)

    press('1', {}, field)

    expect(onInput).not.toHaveBeenCalled()
  })

  it('uses the latest callback without re-attaching the listener', () => {
    const addListener = vi.spyOn(window, 'addEventListener')
    const first = vi.fn<(input: Input) => void>()
    const second = vi.fn<(input: Input) => void>()
    const { rerender } = renderHook(({ onInput }) => useKeyboard(onInput), {
      initialProps: { onInput: first },
    })

    rerender({ onInput: second })
    press('5')

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
    expect(
      addListener.mock.calls.filter(([type]) => type === 'keydown'),
    ).toHaveLength(1)
    addListener.mockRestore()
  })

  it('removes the listener on unmount', () => {
    const { onInput, unmount } = setup()

    unmount()
    press('5')

    expect(onInput).not.toHaveBeenCalled()
  })
})
