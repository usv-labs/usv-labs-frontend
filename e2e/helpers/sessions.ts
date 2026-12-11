/**
 * Saved login sessions, written by `e2e/auth.setup.ts`. A test file starts
 * logged in with `test.use({ storageState: STORAGE_STATE.professor })`.
 */
export const STORAGE_STATE = {
  professor: "playwright/.auth/professor.json",
  student: "playwright/.auth/student.json",
  admin: "playwright/.auth/admin.json",
  /** ioana.lungu: has an active penalty in the seed */
  penalizedStudent: "playwright/.auth/penalized-student.json",
} as const;

export type SavedSession = keyof typeof STORAGE_STATE;
