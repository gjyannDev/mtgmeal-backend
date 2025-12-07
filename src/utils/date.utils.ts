export const fiveMinutesAgo = () => new Date(Date.now() - 5 * 60 * 1000);

export const fifteenMinutesFromNow = () =>
  new Date(Date.now() + 15 * 60 * 1000);

export const oneHourFromNow = () => new Date(Date.now() + 60 * 60 * 1000);

export const oneYearFromNow = () =>
  new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

export const thirtyDaysFromNow = () =>
  new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

export const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const addDaysISO = (dateISO: string, days: number): string => {
  const d = new Date(`${dateISO}T00:00:00`); // prevents timezone shift
  d.setDate(d.getDate() + days);

  return d.toISOString().split("T")[0]; // still safe since we force midnight
};

export const computeEndDateISO = (startISO: string, days: number) => {
  const lastIndex = Math.max(days - 1, 0);
  return addDaysISO(startISO, lastIndex);
};

export const toISODate = (dateStr?: string) => {
  if (!dateStr) {
    return new Date().toISOString().slice(0, 10);
  }

  const parts = dateStr.split("/");
  if (parts.length !== 3) {
    throw new Error(`Invalid date format: ${dateStr}`);
  }

  const [month, day, year] = parts;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
};
