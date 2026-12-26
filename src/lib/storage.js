import { BASE } from "./time.js";

/* Keeps the demo's changes in this browser, so a reload carries on. Nothing is sent anywhere. */
const KEY = "authcare-demo";
const VERSION = 6;
/* An hour after the last change the demo starts over, so a returning visitor finds every scenario open again. */
const KEEP_MS = 3600 * 1000;
const read = () => JSON.parse(localStorage.getItem(KEY));
/* Demos saved before the time was recorded count as old. */
const isOld = (saved) => !(Date.now() - saved.changedAt < KEEP_MS);

export function loadDemo() {
  try {
    const saved = read();
    if (!saved || saved.version !== VERSION || isOld(saved)) return null;
    /* A fax or a submission cut off by the reload has arrived by now. */
    const queue = saved.state.queue.map((q) => (q.disposition === "QUEUED" || q.disposition === "SENDING" ? { ...q, disposition: "DELIVERED" } : q));
    const cases = Object.fromEntries(Object.entries(saved.state.cases).map(([id, c]) => [id, c.fsm === "SUBMITTED" ? { ...c, fsm: "PENDING_PAYER", history: [...c.history, ["PENDING_PAYER", saved.clock]] } : c]));
    return { state: { ...saved.state, queue, cases }, elapsed: saved.clock - BASE, changedAt: saved.changedAt };
  } catch {
    return null;
  }
}
export function saveDemo(state, clock, changedAt = Date.now()) {
  try { localStorage.setItem(KEY, JSON.stringify({ version: VERSION, changedAt, state, clock })); } catch { /* Storage can be off in an embed. The demo still works until it is closed. */ }
}
export function isDemoOld() {
  try { const saved = read(); return Boolean(saved) && isOld(saved); } catch { return false; }
}
export function clearDemo() {
  try { localStorage.removeItem(KEY); } catch { /* Nothing was stored. */ }
}

/* The demo sign-in lasts as long as the browser tab, so a reload does not ask again. */
const SESSION = "authcare-signed-in";
export function isSignedIn() {
  try { return sessionStorage.getItem(SESSION) === "yes"; } catch { return false; }
}
export function setSignedIn(on) {
  try { if (on) sessionStorage.setItem(SESSION, "yes"); else sessionStorage.removeItem(SESSION); } catch { /* It lasts until the page closes. */ }
}
