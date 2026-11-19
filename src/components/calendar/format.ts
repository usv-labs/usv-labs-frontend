import type { Selection } from "@/lib/availability";

// Romanian formats for the calendar
const timeFormat = new Intl.DateTimeFormat("ro-RO", {
  hour: "2-digit",
  minute: "2-digit",
});
const weekdayLong = new Intl.DateTimeFormat("ro-RO", { weekday: "long" });
const weekdayShort = new Intl.DateTimeFormat("ro-RO", { weekday: "short" });
const dayMonth = new Intl.DateTimeFormat("ro-RO", {
  day: "numeric",
  month: "short",
});
const dayMonthLong = new Intl.DateTimeFormat("ro-RO", {
  day: "numeric",
  month: "long",
});
const rangeFormat = new Intl.DateTimeFormat("ro-RO", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** "10:00" */
export const formatTime = (date: Date) => timeFormat.format(date);

/** "10:00 – 11:30" */
export const formatTimeRange = (start: Date, end: Date) =>
  `${formatTime(start)} – ${formatTime(end)}`;

/** "Luni" */
export const formatWeekday = (date: Date) =>
  capitalize(weekdayLong.format(date));

/** "LU" (day picker) */
export const formatWeekdayShort = (date: Date) =>
  weekdayShort.format(date).replace(".", "").slice(0, 3).toUpperCase();

/** "16 nov." */
export const formatDayMonth = (date: Date) => dayMonth.format(date);

/** "Joi, 19 noiembrie" */
export const formatLongDay = (date: Date) =>
  `${formatWeekday(date)}, ${dayMonthLong.format(date)}`;

/** "16 – 22 noiembrie 2026" */
export const formatWeek = (start: Date, end: Date) =>
  rangeFormat.formatRange(start, end);

/** Number of 30-minute slots in a selection. */
export const slotCount = ({ start, end }: Selection) =>
  Math.round((end.getTime() - start.getTime()) / (30 * 60_000));

/** "30 min", "1 h", "1 h 30 min" */
export function formatDuration(selection: Selection) {
  const minutes = slotCount(selection) * 30;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

/** "08:00:00" → "08:00" */
export const hhmm = (time: string) => time.slice(0, 5);
