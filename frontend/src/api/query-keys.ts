export const queryKeys = {
  students: (params?: unknown) => ['students', params] as const,
  student: (id: number) => ['students', id] as const,
  schools: (params?: unknown) => ['schools', params] as const,
  schoolOptions: ['schools', 'options'] as const,
  userOptions: ['users', 'options'] as const,
  programmes: (params?: unknown) => ['programmes', params] as const,
  courses: (params?: unknown) => ['courses', params] as const,
}
