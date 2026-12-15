/** Operations supported by POST /api/v1/calculate. */
export type Operation =
  'add' | 'subtract' | 'multiply' | 'divide' | 'power' | 'sqrt' | 'percentage'

/** Every error code the backend can return. */
export const BACKEND_ERROR_CODES = [
  'INVALID_JSON',
  'INVALID_OPERAND',
  'INVALID_OPERAND_COUNT',
  'PAYLOAD_TOO_LARGE',
  'UNSUPPORTED_MEDIA_TYPE',
  'UNKNOWN_OPERATION',
  'DIVISION_BY_ZERO',
  'NEGATIVE_SQUARE_ROOT',
  'UNDEFINED_RESULT',
  'OPERAND_TOO_LARGE',
  'RESULT_OUT_OF_RANGE',
  'INTERNAL_ERROR',
] as const

export type BackendErrorCode = (typeof BACKEND_ERROR_CODES)[number]

/**
 * Backend codes plus the client's own: NETWORK_ERROR when the request fails,
 * UNEXPECTED_RESPONSE when the body is not the expected JSON (e.g. a 404/405
 * from the mux or a proxy error page).
 */
export type ErrorCode =
  BackendErrorCode | 'NETWORK_ERROR' | 'UNEXPECTED_RESPONSE'

export interface CalculateRequest {
  operation: Operation
  /** Decimal numbers as strings, so no precision is lost. */
  operands: string[]
}

export interface CalculateSuccessResponse {
  result: string
}

export interface ErrorResponse {
  error: { code: BackendErrorCode; message: string }
}

/** Outcome of calculate(); `message` is the user-facing text for `code`. */
export type CalculateResult =
  { ok: true; result: string } | { ok: false; code: ErrorCode; message: string }
