/**
 * `ResultStatus` on the backend. `ResultSupport.statusFor` derives it from the
 * mark and the maximum mark (50 % or more is `PASS`), so it is never sent in a
 * payload. Both result resources share the enum — coursework and annual exam
 * results store the same two values — which is why it lives here instead of in
 * one of their api modules.
 */
export const RESULT_STATUSES = ['PASS', 'FAIL'] as const
export type ResultStatus = (typeof RESULT_STATUSES)[number]
