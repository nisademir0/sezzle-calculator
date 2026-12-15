import type { ErrorCode } from './types'

const SOMETHING_WENT_WRONG = 'Something went wrong'

/** User-facing message for every error code. */
const ERROR_MESSAGES: Record<ErrorCode, string> = {
  DIVISION_BY_ZERO: "Can't divide by zero",
  NEGATIVE_SQUARE_ROOT: "Can't take the square root of a negative number",
  UNDEFINED_RESULT: 'Result is undefined',
  RESULT_OUT_OF_RANGE: 'Result is too large or too small',
  OPERAND_TOO_LARGE: 'Number is too large',
  NETWORK_ERROR: "Can't reach the calculator service",
  INVALID_JSON: SOMETHING_WENT_WRONG,
  INVALID_OPERAND: SOMETHING_WENT_WRONG,
  INVALID_OPERAND_COUNT: SOMETHING_WENT_WRONG,
  PAYLOAD_TOO_LARGE: SOMETHING_WENT_WRONG,
  UNSUPPORTED_MEDIA_TYPE: SOMETHING_WENT_WRONG,
  UNKNOWN_OPERATION: SOMETHING_WENT_WRONG,
  INTERNAL_ERROR: SOMETHING_WENT_WRONG,
  UNEXPECTED_RESPONSE: SOMETHING_WENT_WRONG,
}

export function errorMessage(code: ErrorCode): string {
  return ERROR_MESSAGES[code]
}
