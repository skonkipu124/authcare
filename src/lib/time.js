/* Demo clock (fixed start, runs in real time) */
const DAY = 86400000;
export const BASE = Date.parse("2026-12-08T09:41:00Z");
export const ts = (s) => Date.parse(`${s}:00Z`);
export const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);
export const hhmm = (ms) => new Date(ms).toISOString().slice(11, 16);
export const hhmmss = (ms) => new Date(ms).toISOString().slice(11, 19);
export const daysOld = (day, now) => {
  const t = /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(`${day}T00:00:00Z`) : NaN;
  return Number.isNaN(t) ? null : Math.floor((Date.parse(`${isoDay(now)}T00:00:00Z`) - t) / DAY);
};
