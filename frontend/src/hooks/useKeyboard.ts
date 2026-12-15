import { useEffect, useRef } from 'react'
import type { Input } from '../state/types'

const KEY_INPUTS: Readonly<Record<string, Input>> = {
  '.': { type: 'decimal' },
  ',': { type: 'decimal' },
  '+': { type: 'operator', operation: 'add' },
  '-': { type: 'operator', operation: 'subtract' },
  '*': { type: 'operator', operation: 'multiply' },
  '/': { type: 'operator', operation: 'divide' },
  '^': { type: 'operator', operation: 'power' },
  '%': { type: 'operator', operation: 'percentage' },
  s: { type: 'sqrt' },
  n: { type: 'toggleSign' },
  Enter: { type: 'equals' },
  '=': { type: 'equals' },
  Backspace: { type: 'backspace' },
  Escape: { type: 'clear' },
}

/** The calculator input for a KeyboardEvent.key, or null if the key is not a shortcut. */
function keyToInput(key: string): Input | null {
  if (key.length === 1 && key >= '0' && key <= '9') {
    return { type: 'digit', digit: key }
  }
  // Letters work with Caps Lock or Shift as well.
  const normalized = key.length === 1 ? key.toLowerCase() : key
  return Object.hasOwn(KEY_INPUTS, normalized) ? KEY_INPUTS[normalized] : null
}

function isTextField(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

/**
 * Calls `onInput` for calculator keyboard shortcuts. The listener is attached
 * to `window` once and removed on unmount. Keys with Ctrl, Meta or Alt (browser
 * shortcuts) and keys typed into a text field are left alone, and only handled
 * keys have their default action prevented.
 */
export function useKeyboard(onInput: (input: Input) => void): void {
  const onInputRef = useRef(onInput)

  useEffect(() => {
    onInputRef.current = onInput
  }, [onInput])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isTextField(event.target)
      ) {
        return
      }
      const input = keyToInput(event.key)
      if (input === null) {
        return
      }
      event.preventDefault()
      onInputRef.current(input)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])
}
