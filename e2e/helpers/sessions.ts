/**
 * Saved login sessions, written by `e2e/auth.setup.ts`. A test file starts
 * logged in with `test.use({ storageState: STORAGE_STATE.professor })`.
 */
export const STORAGE_STATE = {
  professor: "playwright/.auth/professor.json",
  student: "playwright/.auth/student.json",
} as const;
