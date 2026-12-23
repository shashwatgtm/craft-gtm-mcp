const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
export function monthIndex(name: string): number {
  const key = name.toLowerCase();
  return monthNames.findIndex(month => month === key || month.slice(0, 3) === key || (month === 'september' && key === 'sept'));
}

/** Undefined means unrecognised syntax. Null means an impossible calendar day. */
export function exactCalendarDate(text: string): Date | null | undefined {
  const dayFirst = text.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  const monthFirst = text.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  const named = dayFirst || monthFirst;
  let iso = text;
  if (named) {
    const monthNumber = monthIndex(named[dayFirst ? 2 : 1]) + 1;
    const day = named[dayFirst ? 1 : 2];
    iso = `${named[3]}-${String(monthNumber).padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  // Round trip in UTC because Date rolls some impossible days into the next month.
  const date = new Date(iso + 'T00:00:00Z');
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === iso ? date : null;
}

/** Distinguish an omitted assessment date from a date that needs correction. */
export function readAssessmentDate(text: string): { date: Date | null; correction?: string } {
  const lines = text.split(/[;\n]/).map(x => x.trim()).filter(x => /^Assessment date:/i.test(x));
  if (!lines.length) return { date: null };
  const dates = lines.map(line => /^Assessment date:\s*(\d{4}-\d{2}-\d{2})\s*$/i.exec(line)?.[1]);
  const date = dates[0] && new Set(dates).size === 1 ? exactCalendarDate(dates[0]) : null;
  return date ? { date } : {
    date: null,
    correction: 'Assessment date not confirmed. Please give one real calendar date in YYYY-MM-DD format.',
  };
}

export function suppliedAssessmentDate(text: string): Date | null {
  return readAssessmentDate(text).date;
}
