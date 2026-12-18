/**
 * Seeded test accounts (backend `scripts/seed.py`). All share one dev-only
 * password; set E2E_PASSWORD if your local seed uses a different one.
 */
export const PASSWORD = process.env.E2E_PASSWORD ?? "Test123!";

export const ACCOUNTS = {
  student: "mihai.rusu",
  /** has an active penalty in the seed: cannot send requests */
  penalizedStudent: "ioana.lungu",
  professor: "andrei.ionescu",
  otherProfessor: "elena.munteanu",
  admin: "admin.laboratoare",
  /** only the profile test changes it: other files read the shared names */
  profileStudent: "paul.grigore",
} as const;

export type Account = keyof typeof ACCOUNTS;
