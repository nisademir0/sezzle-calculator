import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Receipt } from './Receipt'

const receipt = { id: 7, lines: ['13 + 5', '18', '× 2', '36'] }

describe('Receipt', () => {
  it('renders expressions, results with "=" and a larger final result', () => {
    render(<Receipt receipt={receipt} onPick={vi.fn<(id: number) => void>()} />)

    expect(screen.getByText('13 + 5')).toHaveAttribute(
      'data-kind',
      'expression',
    )
    expect(screen.getByText('= 18')).toHaveAttribute('data-kind', 'result')
    expect(screen.getByText('× 2')).toHaveAttribute('data-kind', 'expression')
    expect(screen.getByText('= 36')).toHaveAttribute('data-kind', 'final')
  })

  it('is a button named after its final result that picks the receipt', async () => {
    const onPick = vi.fn<(id: number) => void>()
    render(<Receipt receipt={receipt} onPick={onPick} />)

    await userEvent.click(
      screen.getByRole('button', { name: 'Reuse result 36' }),
    )

    expect(onPick).toHaveBeenCalledExactlyOnceWith(7)
  })
})
