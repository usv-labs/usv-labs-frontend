/**
 * Seeded test accounts (backend `scripts/seed.py`). All share one dev-only
 * password; set E2E_PASSWORD if your local seed uses a different one.
 */
export const PASSWORD = process.env.E2E_PASSWORD ?? "parola-dev-123";

export const ACCOUNTS = {
  student: "mihai.rusu",
  /** has an active penalty in the seed: cannot send requests */
  penalizedStudent: "ioana.lungu",
  professor: "andrei.ionescu",
  otherProfessor: "elena.munteanu",
  admin: "admin.laboratoare",
} as const;

export type Account = keyof typeof ACCOUNTS;
