export const fiveMinutesAgo = () => new Date(Date.now() - 5 * 60 * 1000);

export const fifteenMinutesFromNow = () =>
  new Date(Date.now() + 15 * 60 * 1000);

export const oneHourFromNow = () => new Date(Date.now() + 60 * 60 * 1000);

export const oneYearFromNow = () =>
  new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

export const thirtyDaysFromNow = () =>
  new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

export const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const toISODate = (dateStr?: string): string => {
  if (!dateStr) return new Date().toISOString().split("T")[0];

  // Already ISO format
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;

  // MM/DD/YYYY
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dateStr)) {
    const [month, day, year] = dateStr.split("/");
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }

  // Any other JS-recognized date string
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) throw new Error(`Invalid date format: ${dateStr}`);

  return d.toISOString().split("T")[0];
};

export const addWeekdaysISO = (startISO: string, days: number): string => {
  const date = new Date(`${startISO}T00:00:00`);
  let added = 0;

  while (added < days) {
    date.setDate(date.getDate() + 1);
    const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      added++;
    }
  }

  return date.toISOString().split("T")[0]; // YYYY-MM-DD
};

export const computeEndDateISO = (
  startDateStr: string,
  days: number
): string => {
  const startISO = toISODate(startDateStr);
  return addWeekdaysISO(startISO, days > 0 ? days - 1 : 0); // inclusive of start day
};

export const addDaysISO = (dateISO: string, days: number) => {
  const d = new Date(dateISO);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
