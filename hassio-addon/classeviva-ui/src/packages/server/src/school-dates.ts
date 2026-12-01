const romeDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome", dateStyle: "short" });

export function schoolToday(now = new Date()): string {
  return romeDate.format(now);
}

export function shiftDay(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function schoolDays(inizio: string, fine: string): string[] {
  if (!isSchoolDate(inizio) || !isSchoolDate(fine) || inizio > fine) {
    throw new RangeError("Intervallo di date non valido.");
  }
  const days: string[] = [];
  for (let day = inizio; ; day = shiftDay(day, 1)) {
    days.push(day);
    if (day === fine) break;
  }
  return days;
}

export function isSchoolDate(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}
