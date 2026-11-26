// Romanian formats for the request list. Lab hours are local to the
// university, so dates are shown in Bucharest time whatever the browser says.
const TIME_ZONE = "Europe/Bucharest";

const dayParts = new Intl.DateTimeFormat("ro-RO", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("ro-RO", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});
const relative = new Intl.RelativeTimeFormat("ro", {
  numeric: "auto",
  style: "short",
});

/** "Jo 23 oct 2026", or "Jo 23 oct" without the year. */
export function formatRequestDay(iso: string, withYear = true) {
  const parts = Object.fromEntries(
    dayParts
      .formatToParts(new Date(iso))
      .map((part) => [part.type, part.value.replace(".", "")]),
  );
  const weekday =
    parts.weekday.charAt(0).toUpperCase() + parts.weekday.charAt(1);
  const date = `${weekday} ${parts.day} ${parts.month}`;
  return withYear ? `${date} ${parts.year}` : date;
}

/** "16:00 – 18:00" */
export const formatRequestTime = (startIso: string, endIso: string) =>
  `${timeFormat.format(new Date(startIso))} – ${timeFormat.format(new Date(endIso))}`;

/** "acum 2 h", "ieri", "acum 3 zile" */
export function formatSentAgo(iso: string, now = Date.now()) {
  const minutes = Math.round((new Date(iso).getTime() - now) / 60_000);
  if (minutes > -1) return "acum";
  if (minutes > -60) return relative.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours > -24) return relative.format(hours, "hour");
  return relative.format(Math.round(hours / 24), "day");
}

/** "C203 · Vi 27 nov · 10:00 – 11:00" (toasts after approve / reject) */
export const requestSummary = (request: {
  laboratory: { code: string };
  start_at: string;
  end_at: string;
}) =>
  `${request.laboratory.code} · ${formatRequestDay(request.start_at, false)} · ${formatRequestTime(request.start_at, request.end_at)}`;

/** The student's purpose, or a note that it was left empty (it is optional). */
export const purposeText = (purpose: string | null) =>
  purpose?.trim() || "Fără scop precizat";

/** Name to show for the student; falls back to the e-mail. */
export const requesterName = (user: {
  display_name: string | null;
  email: string;
}) => user.display_name ?? user.email;

/** "MP" for "Maria Popa" */
export function requesterInitials(user: {
  display_name: string | null;
  email: string;
}) {
  return requesterName(user)
    .split(/[\s.@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
