/** All user-facing dates are UK local time, as the brief asks. */
export const UK_TZ = 'Europe/London';

const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: UK_TZ, year: 'numeric', month: '2-digit', day: '2-digit' });

/** YYYY-MM-DD of an instant in UK time. */
export function ukDate(d: Date | string | number = new Date()): string {
  return ymd.format(typeof d === 'object' ? d : new Date(d));
}

/** Add whole days to a YYYY-MM-DD calendar date. */
export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export const isIsoDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
