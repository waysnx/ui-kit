# Phase 7 performance and Step 2 reconciliation

This record tracks the approved 23 priorities and 17 DynamicForm findings. The two sets overlap. Phase 7 closes the approved plan after verification. The remaining WP1–WP16 audit scope and release approval are tracked separately in the master roadmap.

## Performance checks

Build the workspace, then run `node scripts/verify-performance.js` from the repository root. The script compares named and full imports with identical esbuild settings, measures initial JavaScript and gzip, and excludes CSS and external dependencies. Dynamic chunks are excluded from initial size. It also checks that the Button initial bundle excludes editor and mask code. These figures do not represent total application download size.

The editor loads on demand in ESM builds. Its loading state, error message and retry are covered by `HtmlEditor.lazy.test.tsx`. CommonJS output retains the editor in the package bundle and defers initialization. The phone mask loads on demand. Visualization components index parent IDs once per node update.

## Approved priorities

| Priority | Phase | Evidence or remaining check |
| --- | --- | --- |
| #1 Authentication and MFA | 1 | Provider-only behavior; verify real server integrations separately |
| #2 Authorization | 1 | Fail-closed checks; server enforcement remains the application's responsibility |
| #3 Current form state | 3 | Form state and validation regression tests |
| #4 Consistent validation | 3 | Inline errors and submit validation tests |
| #5 Edit and reset | 3 | Record update and reset tests |
| #6 Submitted types | 3 | Serialization and date/time tests |
| #7 HTML sanitization | 1 | Shared sanitizer tests, including no-DOM behavior |
| #8 Distance and barcode results | 1 | Provider and barcode tests; real integrations remain separate |
| #9 Schema-only rendering | 3 | Schema-only form tests |
| #10 Dependent dropdowns | 4 | Dependent option refresh and stale response tests |
| #11 Invalid JSON | 3 | Safe configuration parsing tests |
| #12 Layout loading | 3 | Application loader tests |
| #13 Server sorting and filtering | 5 | `grid-remediation.spec.ts` and Grid unit coverage |
| #14 Selected records | 5 | Stable row ID and selection regression coverage |
| #15 Repeating rows | 4 | FormArray row stability and validation tests |
| #16 Custom actions | 4 | Custom button action tests |
| #17 Shared translation context | 2 | Workspace resolution and packed-consumer checks |
| #18 Keyboard and screen-reader access | 4, 6 | Label, keyboard, focus and theme tests; real screen-reader review remains a release check |
| #19 Dark mode and contrast | 6 | `ThemeContrast.test.ts`, `ThemeHook.test.tsx`, theme browser review |
| #20 Responsive layouts | 4 | `dynamicform-responsive.spec.ts` |
| #21 Installation and versions | 2 | Package metadata, workspace resolution and packed-consumer checks |
| #22 Node and SSR compatibility | 2 | Node imports, SSR, strict types, Vite and Next consumer checks |
| #23 Initial bundle size | 7 | `verify-performance.js`, `HtmlEditor.lazy.test.tsx`, `PerformanceRegression.test.tsx` |

## DynamicForm findings

| Finding | Phase | Verification focus |
| --- | --- | --- |
| FB-01 | 3 | Current `getData()` and validation |
| FB-02 | 3 | Schema-only rendering |
| FB-03 | 3 | Application layout loader |
| FB-04 | 3 | Record updates and reset |
| FB-05 | 3 | Inline and submit errors |
| FB-06 | 4, 6 | Labels, descriptions and error links |
| FB-07 | 3 | Typed payloads and date serialization |
| FB-08 | 4 | Nested values and paths |
| FB-09 | 4 | Scoped conditional visibility |
| FB-10 | 4 | Dependent options and child reset |
| FB-11 | 4 | Custom actions |
| FB-12 | 3 | Malformed configuration |
| FB-13 | 4 | Stable repeating rows and validation |
| FB-14 | 4 | Read-only values |
| FB-15 | 4 | Responsive layouts |
| FB-16 | 3 | Single field callback under StrictMode |
| FB-17 | 4 | Typed and untyped consumer contracts |

## Reproduction cases

| Case | Finding | Verification focus |
| --- | --- | --- |
| R1 | FB-02 | Schema without layout |
| R2 | FB-01 | Current form data |
| R3 | FB-06 | Accessible field names |
| R4 | FB-06 | Label and description association |
| R5 | FB-07 | Numeric payloads |
| R6 | FB-08 | Nested values |
| R7 | FB-04 | Updated records |
| R8 | FB-11 | Custom actions |
| R9 | FB-06 | Error navigation |
| R10 | FB-03 | Layout loading |
| R11 | FB-12 | Invalid JSON |
| R12 | FB-05 | Visible validation errors |
| R13 | FB-07 | Date/time and array values |
| R14 | FB-04 | Reset state |

These mappings identify the verification areas. They do not certify that the original external reproduction harness was rerun. Record full browser matrices, clean-consumer results, screen-reader review and any unavailable checks before closing the milestone. Phase 18 includes release-wide validation and separate publication approval.
