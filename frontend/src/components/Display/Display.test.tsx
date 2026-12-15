import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Display } from './Display'

const defaults = { expression: '', value: '0', error: null, isLoading: false }

describe('Display', () => {
  it('shows the expression and the value in a live region', () => {
    render(<Display {...defaults} expression="13 + 5 =" value="18" />)

    const display = screen.getByRole('status')
    expect(display).toHaveAttribute('aria-live', 'polite')
    expect(display).toHaveTextContent('13 + 5 =')
    expect(display).toHaveTextContent('18')
  })

  it('shows Error and the message on an error', () => {
    render(<Display {...defaults} value="0" error="Can't divide by zero" />)

    expect(screen.getByText('Error')).toHaveAttribute('data-error', 'true')
    expect(screen.getByText("Can't divide by zero")).toBeInTheDocument()
    expect(screen.queryByText('0')).not.toBeInTheDocument()
  })

  it('marks the loading state', () => {
    render(<Display {...defaults} isLoading />)
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true')
  })

  it.each([
    ['7', '1'],
    ['0.3333333333333333', '18'],
    ['-1.234567890123456E-1000', '24'],
  ])('passes the length of %s to the CSS font fit', (value, length) => {
    render(<Display {...defaults} value={value} />)
    expect(screen.getByText(value).style.getPropertyValue('--length')).toBe(
      length,
    )
  })

  it('fits the font to Error, not to the hidden value', () => {
    render(
      <Display {...defaults} value="12345678" error="Result is undefined" />,
    )
    expect(screen.getByText('Error').style.getPropertyValue('--length')).toBe(
      '5',
    )
  })
})
