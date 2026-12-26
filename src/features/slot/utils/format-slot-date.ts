// The server runs in UTC: format in the studio's time zone, e.g. "Donnerstag, 5. August 2027, 10:00–11:30"
export const slotDateFormatter = (locale: string) => {
  const timeZone = process.env.EMAIL_TIME_ZONE || "Europe/Berlin"
  const dateFormat = new Intl.DateTimeFormat(locale, {
    timeZone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })
  const timeFormat = new Intl.DateTimeFormat(locale, { timeZone, hour: "2-digit", minute: "2-digit" })
  return (start: Date, end: Date) => `${dateFormat.format(start)}, ${timeFormat.format(start)}–${timeFormat.format(end)}`
}
