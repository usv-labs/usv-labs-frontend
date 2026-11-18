// Shapes returned by usv-labs-backend (app/api/v1/*/schemas.py).

export type UserRole = "STUDENT" | "PROFESSOR" | "ADMIN";

export type User = {
  id: string;
  username: string;
  email: string;
  display_name: string | null;
  role: UserRole;
  created_at: string;
};

export type TokenResponse = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
};

export type AccessTokenResponse = {
  access_token: string;
  token_type: string;
};

export type Laboratory = {
  id: string;
  code: string;
  name: string;
  building: string;
  room: string;
  capacity: number;
  description: string | null;
  /** "HH:MM:SS" */
  open_time: string;
  /** "HH:MM:SS" */
  close_time: string;
  is_active: boolean;
  created_at: string;
};

/** app/utils/pagination.py → Page[T] */
export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
};
