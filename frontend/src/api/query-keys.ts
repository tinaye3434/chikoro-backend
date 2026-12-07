export const queryKeys = {
  students: (params?: unknown) => ['students', params] as const,
  student: (id: number) => ['students', id] as const,
  schools: ['schools', 'options'] as const,
  users: ['users', 'options'] as const,
}
