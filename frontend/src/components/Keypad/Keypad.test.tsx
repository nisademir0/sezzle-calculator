import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Input } from '../../state/types'
import { Keypad } from './Keypad'

function renderKeypad(props: Partial<Parameters<typeof Keypad>[0]> = {}) {
  const onInput = vi.fn<(input: Input) => void>()
  render(
    <Keypad onInput={onInput} pendingOp={null} isLoading={false} {...props} />,
  )
  return onInput
}

describe('Keypad', () => {
  it('renders 19 keys', () => {
    renderKeypad()
    expect(screen.getAllByRole('button')).toHaveLength(19)
  })

  it.each<[string, Input]>([
    ['7', { type: 'digit', digit: '7' }],
    ['0', { type: 'digit', digit: '0' }],
    ['Decimal point', { type: 'decimal' }],
    ['Add', { type: 'operator', operation: 'add' }],
    ['Subtract', { type: 'operator', operation: 'subtract' }],
    ['Multiply', { type: 'operator', operation: 'multiply' }],
    ['Divide', { type: 'operator', operation: 'divide' }],
    ['Equals', { type: 'equals' }],
    ['All clear', { type: 'clear' }],
    ['Delete last digit', { type: 'backspace' }],
    ['Toggle sign', { type: 'toggleSign' }],
  ])('sends the input of the %s key', async (name, input) => {
    const onInput = renderKeypad()

    await userEvent.click(screen.getByRole('button', { name }))

    expect(onInput).toHaveBeenCalledExactlyOnceWith(input)
  })

  it('shows the operator symbols', () => {
    renderKeypad()
    expect(screen.getByRole('button', { name: 'Subtract' })).toHaveTextContent(
      '−',
    )
    expect(screen.getByRole('button', { name: 'Divide' })).toHaveTextContent(
      '÷',
    )
  })

  it('marks only the pending operator as pressed', () => {
    renderKeypad({ pendingOp: 'multiply' })

    expect(screen.getByRole('button', { name: 'Multiply' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Add' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(screen.getByRole('button', { name: '7' })).not.toHaveAttribute(
      'aria-pressed',
    )
  })

  it('names the toggle sign shortcut', () => {
    renderKeypad()
    expect(screen.getByRole('button', { name: 'Toggle sign' })).toHaveAttribute(
      'title',
      'Toggle sign (N)',
    )
  })

  it('ignores clicks while loading', async () => {
    const onInput = renderKeypad({ isLoading: true })

    const seven = screen.getByRole('button', { name: '7' })
    expect(seven).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(seven)

    expect(onInput).not.toHaveBeenCalled()
  })
})
