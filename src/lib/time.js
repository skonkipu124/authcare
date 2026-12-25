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

export const addDays = (day, n) => isoDay(Date.parse(`${day}T00:00:00Z`) + n * DAY);

export const ageOn = (dob, now) => {
  const today = isoDay(now);
  return Number(today.slice(0, 4)) - Number(dob.slice(0, 4)) - (today.slice(5) < dob.slice(5) ? 1 : 0);
};

/* Dates people read. Stored and exchanged values stay ISO. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const niceDay = (day) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  return m ? `${MONTHS[m[2] - 1]} ${Number(m[3])}, ${m[1]}` : day;
};
export const clockTime = (ms) => {
  const [h, m] = hhmm(ms).split(":");
  return `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
};
/* Time for today, month and day for anything older. */
export const niceWhen = (ms, now) => (isoDay(ms) === isoDay(now) ? clockTime(ms) : niceDay(isoDay(ms)).split(",")[0]);
export const monthOf = (day) => `${MONTHS[day.slice(5, 7) - 1]} ${day.slice(0, 4)}`;
