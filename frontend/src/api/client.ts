import { errorMessage } from './errorMessages'
import {
  BACKEND_ERROR_CODES,
  type BackendErrorCode,
  type CalculateRequest,
  type CalculateResult,
  type CalculateSuccessResponse,
  type ErrorCode,
  type ErrorResponse,
  type Operation,
} from './types'

const CALCULATE_URL = '/api/v1/calculate'

/**
 * Asks the backend to calculate. This is the only place in the app that
 * calls fetch. It never throws: every failure becomes `{ ok: false }`.
 */
export async function calculate(
  operation: Operation,
  operands: string[],
): Promise<CalculateResult> {
  const request: CalculateRequest = { operation, operands }

  let response: Response
  try {
    response = await fetch(CALCULATE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
  } catch {
    return failure('NETWORK_ERROR')
  }

  let body: unknown
  try {
    body = await response.json()
  } catch {
    return failure('UNEXPECTED_RESPONSE')
  }

  if (response.ok && isSuccessResponse(body)) {
    return { ok: true, result: body.result }
  }
  if (!response.ok && isErrorResponse(body)) {
    return failure(body.error.code)
  }
  return failure('UNEXPECTED_RESPONSE')
}

function failure(code: ErrorCode): CalculateResult {
  return { ok: false, code, message: errorMessage(code) }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isSuccessResponse(body: unknown): body is CalculateSuccessResponse {
  return isObject(body) && typeof body.result === 'string'
}

const backendErrorCodes: ReadonlySet<string> = new Set(BACKEND_ERROR_CODES)

function isBackendErrorCode(code: unknown): code is BackendErrorCode {
  return typeof code === 'string' && backendErrorCodes.has(code)
}

function isErrorResponse(body: unknown): body is ErrorResponse {
  return (
    isObject(body) &&
    isObject(body.error) &&
    isBackendErrorCode(body.error.code)
  )
}
