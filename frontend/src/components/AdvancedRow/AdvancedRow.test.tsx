import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Input } from '../../state/types'
import { AdvancedRow } from './AdvancedRow'

function renderRow(props: Partial<Parameters<typeof AdvancedRow>[0]> = {}) {
  const onInput = vi.fn<(input: Input) => void>()
  render(
    <AdvancedRow
      onInput={onInput}
      pendingOp={null}
      isLoading={false}
      {...props}
    />,
  )
  return onInput
}

describe('AdvancedRow', () => {
  it.each<[string, string, Input]>([
    ['Square root', '√', { type: 'sqrt' }],
    ['Power', 'xʸ', { type: 'operator', operation: 'power' }],
    ['Percent of', '%', { type: 'operator', operation: 'percentage' }],
  ])('sends the input of the %s key', async (name, label, input) => {
    const onInput = renderRow()

    const key = screen.getByRole('button', { name })
    expect(key).toHaveTextContent(label)
    await userEvent.click(key)

    expect(onInput).toHaveBeenCalledExactlyOnceWith(input)
  })

  it('names the square root shortcut', () => {
    renderRow()
    expect(screen.getByRole('button', { name: 'Square root' })).toHaveAttribute(
      'title',
      'Square root (S)',
    )
  })

  it('highlights a pending power or percentage', () => {
    renderRow({ pendingOp: 'percentage' })

    expect(screen.getByRole('button', { name: 'Percent of' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Power' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    expect(
      screen.getByRole('button', { name: 'Square root' }),
    ).not.toHaveAttribute('aria-pressed')
  })

  it('ignores clicks while loading', async () => {
    const onInput = renderRow({ isLoading: true })

    const key = screen.getByRole('button', { name: 'Power' })
    expect(key).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(key)

    expect(onInput).not.toHaveBeenCalled()
  })
})
