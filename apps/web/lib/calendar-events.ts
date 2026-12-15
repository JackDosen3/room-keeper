/** Korea wall-clock ISO, for FullCalendar without a named-timezone plugin. */
export function koreaDateTime(value: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value)).replace(" ", "T");
}

export function calendarRange(type: string, startsAt: string, endsAt: string) {
  const start = koreaDateTime(startsAt);
  const end = koreaDateTime(endsAt);
  if (type !== "HOLIDAY") return { start, end, allDay: false };
  // The form's holiday end date is inclusive; FullCalendar's all-day end is exclusive.
  const inclusiveLastDay = end.slice(0, 10);
  const nextDay = new Date(`${inclusiveLastDay}T00:00:00Z`);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  return { start: start.slice(0, 10), end: nextDay.toISOString().slice(0, 10), allDay: true };
}
