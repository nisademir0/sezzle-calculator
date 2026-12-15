import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { calculate } from './client'
import { BACKEND_ERROR_CODES } from './types'

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
})

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function errorResponse(status: number, code: string): Response {
  return jsonResponse(status, { error: { code, message: 'developer message' } })
}

describe('calculate', () => {
  it('posts the operation and operands as JSON', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { result: '3' }))

    await calculate('divide', ['12', '4'])

    expect(fetchMock).toHaveBeenCalledOnce()
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/calculate')
    expect(init?.method).toBe('POST')
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(JSON.parse(String(init?.body))).toEqual({
      operation: 'divide',
      operands: ['12', '4'],
    })
  })

  it('returns the result on success', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(200, { result: '1.414213562373095' }),
    )

    await expect(calculate('sqrt', ['2'])).resolves.toEqual({
      ok: true,
      result: '1.414213562373095',
    })
  })

  it.each([
    ['DIVISION_BY_ZERO', "Can't divide by zero"],
    ['NEGATIVE_SQUARE_ROOT', "Can't take the square root of a negative number"],
    ['UNDEFINED_RESULT', 'Result is undefined'],
    ['RESULT_OUT_OF_RANGE', 'Result is too large or too small'],
    ['OPERAND_TOO_LARGE', 'Number is too large'],
    ['INTERNAL_ERROR', 'Something went wrong'],
    ['INVALID_OPERAND', 'Something went wrong'],
  ])('maps %s to a user-facing message', async (code, message) => {
    fetchMock.mockResolvedValue(errorResponse(422, code))

    await expect(calculate('divide', ['1', '0'])).resolves.toEqual({
      ok: false,
      code,
      message,
    })
  })

  it.each(BACKEND_ERROR_CODES)(
    'recognises the backend code %s',
    async (code) => {
      fetchMock.mockResolvedValue(errorResponse(400, code))

      await expect(calculate('add', ['1', '2'])).resolves.toEqual({
        ok: false,
        code,
        message: expect.any(String),
      })
    },
  )

  it('reports a network error when fetch fails', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(calculate('add', ['1', '2'])).resolves.toEqual({
      ok: false,
      code: 'NETWORK_ERROR',
      message: "Can't reach the calculator service",
    })
  })

  it('reports an unexpected response for a non-JSON body', async () => {
    fetchMock.mockResolvedValue(
      new Response('404 page not found', { status: 404 }),
    )

    await expect(calculate('add', ['1', '2'])).resolves.toEqual({
      ok: false,
      code: 'UNEXPECTED_RESPONSE',
      message: 'Something went wrong',
    })
  })

  it.each([
    ['success status without a result', jsonResponse(200, { value: '3' })],
    [
      'success status with an error body',
      errorResponse(200, 'DIVISION_BY_ZERO'),
    ],
    ['error status with an unknown code', errorResponse(422, 'SOMETHING_NEW')],
    [
      'error status without an error object',
      jsonResponse(500, { message: 'oops' }),
    ],
    ['JSON null', jsonResponse(200, null)],
  ])('reports an unexpected response for %s', async (_, response) => {
    fetchMock.mockResolvedValue(response)

    await expect(calculate('add', ['1', '2'])).resolves.toMatchObject({
      ok: false,
      code: 'UNEXPECTED_RESPONSE',
    })
  })
})
