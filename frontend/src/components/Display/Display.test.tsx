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
    ['7', 'xl'],
    ['-12345.6', 'xl'],
    ['1.4142136', 'lg'],
    ['11111111111111', 'lg'],
    ['0.33333333', 'md'],
    ['-12345678', 'lg'],
    ['-0.0000012345678', 'sm'],
    ['-1.2345678E-1000', 'sm'],
  ])('sizes %s as %s from its glyph widths', (value, size) => {
    render(<Display {...defaults} value={value} />)
    expect(screen.getByText(value)).toHaveAttribute('data-size', size)
  })

  it('sizes Error, not the hidden value', () => {
    render(<Display {...defaults} value="-0.0000012345678" error="Undefined" />)
    expect(screen.getByText('Error')).toHaveAttribute('data-size', 'xl')
  })
})
