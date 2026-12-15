import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { HistorySheet } from './HistorySheet'

const receipts = [{ id: 1, lines: ['13 + 5', '18'] }]

function renderSheet() {
  const trigger = document.createElement('button')
  document.body.append(trigger)
  const returnFocusRef = createRef<HTMLElement>()
  returnFocusRef.current = trigger

  const handlers = {
    onPick: vi.fn<(id: number) => void>(),
    onClear: vi.fn<() => void>(),
    onClose: vi.fn<() => void>(),
  }
  const view = render(
    <HistorySheet
      receipts={receipts}
      returnFocusRef={returnFocusRef}
      {...handlers}
    />,
  )
  return { ...handlers, ...view, trigger }
}

describe('HistorySheet', () => {
  it('is a modal dialog named History that takes focus', () => {
    renderSheet()

    const dialog = screen.getByRole('dialog', { name: 'History' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveFocus()
  })

  it('returns focus when it closes', () => {
    const { unmount, trigger } = renderSheet()

    unmount()

    expect(trigger).toHaveFocus()
    trigger.remove()
  })

  it('closes with the Close button and the backdrop', async () => {
    const { onClose } = renderSheet()

    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    await userEvent.click(screen.getByRole('button', { name: 'Close history' }))

    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('picks a receipt and clears the history', async () => {
    const { onPick, onClear } = renderSheet()

    await userEvent.click(
      screen.getByRole('button', { name: 'Reuse result 18' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))

    expect(onPick).toHaveBeenCalledExactlyOnceWith(1)
    expect(onClear).toHaveBeenCalledOnce()
  })
})
