# Calculator API v1

The default base URL is `http://localhost:8080`. API responses use `application/json` and `Cache-Control: no-store`. Paths, field names and operation identifiers are case-sensitive. The API is stateless and requires no credentials. The browser uses same-origin requests through Vite in development or Go in production.

Both POST endpoints accept one UTF-8 JSON object with unique keys. Send `Content-Type: application/json` with an optional `charset=utf-8` parameter. The body limit is 4,096 bytes including whitespace. Unknown keys and trailing JSON values are rejected. The [curl examples](../README.md#api-examples) exercise every operation and a failure response.

## POST /api/v1/evaluate

The keypad sends an `expression` string as the only field. The limit is 512 Unicode code points after JSON decoding, including whitespace.

```json
{"expression":"(48 + 12) × 3 − √(81)"}
```

Successful response (200 OK)

```json
{"result":171}
```

Go evaluates the following forms in descending precedence.

| Form | Rule |
| --- | --- |
| Numbers, groups and roots | Use decimals or scientific notation such as `.5` or `2e-3`. Parentheses can nest. Use `sqrt(9)`, `√9` or `√(4+5)`. |
| Postfix percentage | `25%` means 0.25. For example, `125 × (1 + 20%)` returns 150. |
| Power | `^` groups right to left. `2^3^2` returns 512. Signed exponents such as `2^-3` are valid. |
| Prefix signs | `-2^2` returns −4. `(-2)^2` returns 4. |
| Multiplication and division | `*` or `×` and `/` or `÷` evaluate left to right. A following group or root implies multiplication at the same precedence, as in `2(3+4)` or `3√9`. |
| Addition and subtraction | `+`, `-` and `−` evaluate left to right. |

Use explicit multiplication between numeric literals. Spaces, tabs and line breaks may separate tokens. A decimal point needs at least one digit after it. For example, `.5` is valid and `5.` is incomplete. The lowercase function `sqrt` requires parentheses. Each intermediate result follows the same finite binary64 and domain rules as the guided endpoint. The parser accepts no variable names or arbitrary code.

## POST /api/v1/calculate

Guided mode sends exactly two fields, an `operation` string and an ordered `operands` array. Use JSON numbers here. For example, spell one half as `0.5` because JSON requires a digit before the decimal point.

Example request

```json
{"operation":"add","operands":[12,8]}
```

Successful response (200 OK)

```json
{"operation":"add","result":20}
```

The response echoes the operation and returns a finite JSON number. The ordered array contains exactly the indicated number of JSON numbers. Never coerce strings, booleans, missing values or nulls to numbers.

| Operation | Operands | Meaning | Example operands | Result |
| --- | --- | --- | --- | --- |
| `add` | a, b | a + b | `[12,8]` | 20 |
| `subtract` | a, b | a − b | `[10,4]` | 6 |
| `multiply` | a, b | a × b | `[6,7]` | 42 |
| `divide` | a, b | a ÷ b | `[20,4]` | 5 |
| `power` | a, b | a raised to b | `[2,8]` | 256 |
| `sqrt` | a | Principal real square root | `[144]` | 12 |
| `percentage` | a | a ÷ 100, independent of context | `[25]` | 0.25 |

### Numeric policy

Use IEEE 754 binary64 for real values, including zero, negatives, decimals and scientific notation. Decimal inputs round to the nearest representable value, ties to even. Magnitudes above the finite range (about 1.798 × 10³⁰⁸) can overflow. Tiny magnitudes may round to zero. Apply domain checks to the converted values. Use the safe integer range ±(2⁵³ − 1) when adjacent integers must remain distinguishable.

Do not round to a fixed number of decimal places. For example, adding 0.1 and 0.2 can return 0.30000000000000004. Preserve the round-trippable value and display signed zero as 0. Compare inexact results with appropriate tolerances.

## GET /healthz

Return 200 OK when the server can respond. No request body is needed.

```json
{"status":"ok"}
```

## Errors

Handled errors use this envelope. Clients branch on the stable code. The human-readable message must be safe to display.

```json
{"error":{"code":"DIVISION_BY_ZERO","message":"Cannot divide by zero."}}
```

| HTTP | Code | Condition |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | Empty or malformed JSON, invalid UTF-8, non-object body, duplicate or unknown key, trailing content, missing or non-string expression or operation, or empty operation |
| 400 | `INVALID_EXPRESSION` | Empty, malformed or oversized expression, unsupported syntax, or numeric literal outside the finite range |
| 400 | `INVALID_OPERATION` | Unrecognized nonempty operation string |
| 400 | `INVALID_OPERANDS` | Missing or non-array operands, wrong count, null or non-numeric element, or number outside finite range such as `1e400` |
| 404 | `NOT_FOUND` | Unknown API path, including a trailing slash on the calculation route |
| 405 | `METHOD_NOT_ALLOWED` | Wrong method on a known path. Include `Allow: POST` for either arithmetic route or `Allow: GET` for health |
| 413 | `REQUEST_TOO_LARGE` | Body exceeds 4,096 bytes |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Missing, malformed or unsupported calculation content type or charset |
| 422 | `DIVISION_BY_ZERO` | Divisor is positive or negative zero |
| 422 | `DOMAIN_ERROR` | Square root of a negative number, `0^0`, zero raised to a negative power, a negative base raised to a non-integer power, or another undefined real result |
| 422 | `NUMERIC_OVERFLOW` | Valid finite inputs yield an infinite result |
| 500 | `INTERNAL_ERROR` | Unexpected server failure. Omit internal details |

The server checks the route, method, media type, size and JSON structure first. Bare `NaN` and `Infinity` are malformed JSON. The guided route then checks the operation, operands and mathematical domain in order. Expression syntax errors take priority over mathematical errors. For example, `1/0)` returns 400 and `1/0` returns 422. Unknown API routes never serve the UI. HTTP HEAD responses omit the body.
