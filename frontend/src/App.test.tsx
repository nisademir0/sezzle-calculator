import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App, { type AppProps } from './App'
import { calculate } from './api/client'
import type { CalculateResult, Operation } from './api/types'

vi.mock('./api/client', () => ({ calculate: vi.fn<typeof calculate>() }))

/** A stand-in backend for small numbers. */
async function fakeCalculate(
  operation: Operation,
  operands: string[],
): Promise<CalculateResult> {
  const [a, b] = operands.map(Number)
  if (operation === 'divide' && b === 0) {
    return {
      ok: false,
      code: 'DIVISION_BY_ZERO',
      message: "Can't divide by zero",
    }
  }
  const results: Record<Operation, number> = {
    add: a + b,
    subtract: a - b,
    multiply: a * b,
    divide: a / b,
    power: a ** b,
    sqrt: Math.sqrt(a),
    percentage: (a * b) / 100,
  }
  return { ok: true, result: String(results[operation]) }
}

beforeEach(() => {
  vi.mocked(calculate).mockReset().mockImplementation(fakeCalculate)
})

/** Renders the app with an empty history unless `props` say otherwise. */
function setup(props: AppProps = { initialHistory: [] }) {
  const user = userEvent.setup()
  render(<App {...props} />)
  const press = async (...names: string[]) => {
    for (const name of names) {
      await user.click(screen.getByRole('button', { name }))
    }
  }
  return { user, press }
}

const display = () => screen.getByRole('status')
const desktopHistory = () =>
  screen.getAllByRole('region', { name: 'History' })[0]

describe('App', () => {
  it('renders the title, the calculator and an empty history', () => {
    setup()

    expect(
      screen.getByRole('heading', { name: 'Calculator' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: 'Calculator' }),
    ).toBeInTheDocument()
    expect(
      within(desktopHistory()).getByText('No calculations yet'),
    ).toBeInTheDocument()
  })

  it('opens with the example receipts, which can be reused and cleared', async () => {
    const { press } = setup({})

    const receipts = () =>
      within(desktopHistory()).queryAllByRole('button', {
        name: /^Reuse result/,
      })
    expect(receipts().map((receipt) => receipt.textContent)).toEqual([
      '1 ÷ 3= 0.33333333',
      '200 × 15%= 30',
      '2 ^ 0.5= 1.4142136',
      '13 + 5= 18× 2= 36',
    ])

    await press('Reuse result 1.4142136')
    expect(within(display()).getByText('1.4142136')).toBeInTheDocument()
    expect(display()).toHaveTextContent('2 ^ 0.5 =')

    await press('Clear')
    expect(receipts()).toHaveLength(0)
  })

  it('calculates 13 + 5 = 18, then × 2 = 36 as one receipt with four lines', async () => {
    const { press } = setup()

    await press('1', '3', 'Add', '5', 'Equals')
    expect(await within(display()).findByText('18')).toBeInTheDocument()
    expect(display()).toHaveTextContent('13 + 5 =')

    await press('Multiply', '2', 'Equals')
    expect(await within(display()).findByText('36')).toBeInTheDocument()
    expect(display()).toHaveTextContent('18 × 2 =')

    const receipts = within(desktopHistory()).getAllByRole('button', {
      name: /^Reuse result/,
    })
    expect(receipts).toHaveLength(1)
    const lines = within(receipts[0])
      .getAllByText(/./)
      .map((line) => line.textContent)
    expect(lines).toEqual(['13 + 5', '= 18', '× 2', '= 36'])
  })

  it('sends every calculation to the backend', async () => {
    const { press } = setup()

    await press('9', 'Square root')
    await within(display()).findByText('3')
    await press('Percent of', '5', '0', 'Equals')
    await within(display()).findByText('1.5')

    expect(vi.mocked(calculate).mock.calls).toEqual([
      ['sqrt', ['9']],
      ['percentage', ['3', '50']],
    ])
  })

  it('shows a friendly message for division by zero and recovers with a digit', async () => {
    const { user, press } = setup()

    await user.keyboard('5/0{Enter}')

    expect(
      await within(display()).findByText("Can't divide by zero"),
    ).toBeInTheDocument()
    expect(within(display()).getByText('Error')).toBeInTheDocument()

    await press('7')
    expect(display()).not.toHaveTextContent('Error')
    expect(display()).toHaveTextContent('7')
  })

  it('picking a receipt restores its result and expression', async () => {
    const { press } = setup()
    await press('1', '3', 'Add', '5', 'Equals')
    await within(display()).findByText('18')
    await press('Multiply', '2', 'Equals')
    await within(display()).findByText('36')
    await press('4', '2')

    await press('Reuse result 36')

    expect(within(display()).getByText('36')).toBeInTheDocument()
    expect(display()).toHaveTextContent('18 × 2 =')
  })

  it('clears the history', async () => {
    const { press } = setup()
    await press('2', 'Add', '2', 'Equals')
    await within(display()).findByText('4')

    await press('Clear')

    expect(
      within(desktopHistory()).getByText('No calculations yet'),
    ).toBeInTheDocument()
  })

  it('Escape is AC when the history sheet is closed', async () => {
    const { user } = setup()

    await user.keyboard('12+')
    await user.keyboard('{Escape}')

    expect(display()).toHaveTextContent(/^0$/)
  })

  describe('mobile history sheet', () => {
    it('opens from the History button and moves focus into it', async () => {
      const { press } = setup()
      const historyButton = screen.getByRole('button', { name: 'History' })
      expect(historyButton).toHaveAttribute('aria-expanded', 'false')

      await press('History')

      const sheet = screen.getByRole('dialog', { name: 'History' })
      expect(sheet).toHaveFocus()
      expect(historyButton).toHaveAttribute('aria-expanded', 'true')
    })

    it('closes with Escape and returns focus to the History button', async () => {
      const { user, press } = setup()
      await user.keyboard('12')
      await press('History')

      await user.keyboard('{Escape}')

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'History' })).toHaveFocus()
      expect(display()).toHaveTextContent('12') // Escape did not clear the input
    })

    it('closes with the backdrop and the Close button', async () => {
      const { press } = setup()

      await press('History', 'Close history')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

      await press('History', 'Close')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    it('closes when a receipt is picked', async () => {
      const { press } = setup()
      await press('2', 'Add', '3', 'Equals')
      await within(display()).findByText('5')
      await press('8', 'History')

      // The desktop panel is in the DOM too (hidden by CSS), so pick inside the sheet.
      const sheet = screen.getByRole('dialog', { name: 'History' })
      await userEvent.click(
        within(sheet).getByRole('button', { name: 'Reuse result 5' }),
      )

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(display()).toHaveTextContent('2 + 3 =')
    })
  })
})
