export const queryKeys = {
  /** The session probe (`GET /api/auth/me`); `null` data means "anonymous". */
  currentUser: ['auth', 'me'] as const,
  dashboard: (resource: string, filters?: unknown) =>
    ['dashboard', resource, filters ?? {}] as const,
  students: (params?: unknown) => ['students', params] as const,
  student: (id: number) => ['students', id] as const,
  studentOptions: ['students', 'options'] as const,
  schools: (params?: unknown) => ['schools', params] as const,
  schoolOptions: ['schools', 'options'] as const,
  /**
   * Zonal offices (D12). Under the `zoneOptions` key as well: the schools form's zone `Select`
   * reads the options, so a zone write refreshes every list that names one.
   */
  zones: (params?: unknown) => ['zones', params] as const,
  zone: (id: number) => ['zones', id] as const,
  /**
   * Under the `zones` prefix: the schools form's zone `Select` reads it, so a zone
   * write refreshes every option list that names one.
   */
  zoneOptions: ['zones', 'options'] as const,
  userOptions: ['users', 'options'] as const,
  users: (params?: unknown) => ['users', params] as const,
  user: (id: number) => ['users', id] as const,
  roles: (params?: unknown) => ['roles', params] as const,
  role: (id: number) => ['roles', id] as const,
  /**
   * Under the `roles` prefix on purpose: a role write renames the label every
   * user row shows, so invalidating `['roles']` has to refresh this list too.
   */
  roleOptions: ['roles', 'options'] as const,
  programmes: (params?: unknown) => ['programmes', params] as const,
  programmeOptions: ['programmes', 'options'] as const,
  courses: (params?: unknown) => ['courses', params] as const,
  academicYears: (params?: unknown) => ['academic-years', params] as const,
  academicYearOptions: ['academic-years', 'options'] as const,
  terms: (params?: unknown) => ['terms', params] as const,
  schoolClasses: (params?: unknown) => ['school-classes', params] as const,
  schoolClassOptions: ['school-classes', 'options'] as const,
  classAcademicYears: (params?: unknown) =>
    ['class-academic-years', params] as const,
  staff: (params?: unknown) => ['staff', params] as const,
  staffOptions: ['staff', 'options'] as const,
  courseOptions: ['courses', 'options'] as const,
  classYearOptions: ['class-academic-years', 'options'] as const,
  classCourses: (params?: unknown) => ['class-courses', params] as const,
  classCourse: (id: number) => ['class-courses', id] as const,
  classCourseOptions: ['class-courses', 'options'] as const,
  studentEnrollments: (params?: unknown) =>
    ['student-enrollments', params] as const,
  termOptions: ['terms', 'options'] as const,
  attendanceSessions: (params?: unknown) =>
    ['attendance-sessions', params] as const,
  attendanceSessionOptions: ['attendance-sessions', 'options'] as const,
  attendanceRecords: (params?: unknown) =>
    ['attendance-records', params] as const,
  courseworkResults: (params?: unknown) =>
    ['coursework-results', params] as const,
  annualExamResults: (params?: unknown) =>
    ['annual-exam-results', params] as const,
  feeTypes: (params?: unknown) => ['fee-types', params] as const,
  feeTypeOptions: ['fee-types', 'options'] as const,
  feeStructures: (params?: unknown) => ['fee-structures', params] as const,
  invoices: (params?: unknown) => ['invoices', params] as const,
  /**
   * Under the `invoices` prefix on purpose: a payment write rewrites the parent
   * invoice, so invalidating `['invoices']` has to refresh this list too.
   */
  invoiceOptions: ['invoices', 'options'] as const,
  payments: (params?: unknown) => ['payments', params] as const,
  /**
   * The import catalog: which resources accept a file and which columns they take.
   * Static, so it is a constant key.
   */
  importCatalog: ['imports', 'catalog'] as const,
}
