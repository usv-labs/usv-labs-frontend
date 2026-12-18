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

/** One kind of equipment in a laboratory (informative, not bookable). */
/** GET /equipment item: one kind of equipment from the catalog. */
export type Equipment = {
  id: string;
  name: string;
  description: string | null;
};

export type LaboratoryEquipment = {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
};

/** GET /laboratories/{id}: the laboratory plus its equipment. */
export type LaboratoryDetail = Laboratory & {
  equipment: LaboratoryEquipment[];
};

/** State of one 30-minute slot (app/core/enums.py → SlotState). */
export type SlotState = "FREE" | "OCCUPIED" | "PENDING";

/** GET /laboratories/{id}/availability item. */
export type TimeSlot = {
  /** ISO date-time with offset, e.g. "2026-11-19T14:00:00+02:00" */
  start_at: string;
  end_at: string;
  state: SlotState;
  /** The approved reservation holding an OCCUPIED slot. */
  reservation_id: string | null;
};

export type ReservationStatus =
  "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" | "EXPIRED" | "COMPLETED";

/** app/api/v1/reservations/schemas.py → ReservationResponse */
export type Reservation = {
  id: string;
  laboratory_id: string;
  user_id: string;
  series_id: string | null;
  start_at: string;
  end_at: string;
  participants: number;
  purpose: string | null;
  status: ReservationStatus;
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
