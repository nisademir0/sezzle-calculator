import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { HistoryPanel } from './HistoryPanel'

const receipts = [
  { id: 2, lines: ['7 + 1', '8'] },
  { id: 1, lines: ['13 + 5', '18', '× 2', '36'] },
]

function renderPanel(props: Partial<Parameters<typeof HistoryPanel>[0]> = {}) {
  const handlers = {
    onPick: vi.fn<(id: number) => void>(),
    onClear: vi.fn<() => void>(),
  }
  render(<HistoryPanel receipts={receipts} {...handlers} {...props} />)
  return handlers
}

describe('HistoryPanel', () => {
  it('is a region named History', () => {
    renderPanel()
    expect(screen.getByRole('region', { name: 'History' })).toBeInTheDocument()
  })

  it('lists the receipts in the given order (newest first)', () => {
    renderPanel()

    const items = within(screen.getByRole('list')).getAllByRole('button')
    expect(items.map((item) => item.getAttribute('aria-label'))).toEqual([
      'Reuse result 8',
      'Reuse result 36',
    ])
  })

  it('shows an empty state', () => {
    renderPanel({ receipts: [] })

    expect(screen.getByText('No calculations yet')).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('picks a receipt', async () => {
    const { onPick } = renderPanel()

    await userEvent.click(
      screen.getByRole('button', { name: 'Reuse result 36' }),
    )

    expect(onPick).toHaveBeenCalledExactlyOnceWith(1)
  })

  it('clears the history', async () => {
    const { onClear } = renderPanel()

    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))

    expect(onClear).toHaveBeenCalledOnce()
  })

  it('shows Close only when it can close', async () => {
    const onClose = vi.fn<() => void>()
    const { unmount } = render(
      <HistoryPanel
        receipts={[]}
        onPick={vi.fn<(id: number) => void>()}
        onClear={vi.fn<() => void>()}
      />,
    )
    expect(
      screen.queryByRole('button', { name: 'Close' }),
    ).not.toBeInTheDocument()
    unmount()

    renderPanel({ onClose })
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('adds a class name for the layout', () => {
    renderPanel({ className: 'extra' })
    expect(screen.getByRole('region', { name: 'History' })).toHaveClass('extra')
  })
})
