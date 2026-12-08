import type { AxeMatchers } from 'vitest-axe'

// vitest-axe's own type hook targets an older Vitest; this teaches Vitest 5 about `toHaveNoViolations`.
declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-empty-object-type
  interface Assertion<T = any> extends AxeMatchers {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface AsymmetricMatchersContaining extends AxeMatchers {}
}
