import { BASE } from "./time.js";

/* Keeps the demo's changes in this browser, so a reload carries on. Nothing is sent anywhere. */
const KEY = "authcare-demo";
const VERSION = 5;

export function loadDemo() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!saved || saved.version !== VERSION) return null;
    /* A fax or a submission cut off by the reload has arrived by now. */
    const queue = saved.state.queue.map((q) => (q.disposition === "QUEUED" || q.disposition === "SENDING" ? { ...q, disposition: "DELIVERED" } : q));
    const cases = Object.fromEntries(Object.entries(saved.state.cases).map(([id, c]) => [id, c.fsm === "SUBMITTED" ? { ...c, fsm: "PENDING_PAYER", history: [...c.history, ["PENDING_PAYER", saved.clock]] } : c]));
    return { state: { ...saved.state, queue, cases }, elapsed: saved.clock - BASE };
  } catch {
    return null;
  }
}
export function saveDemo(state, clock) {
  try { localStorage.setItem(KEY, JSON.stringify({ version: VERSION, state, clock })); } catch { /* Storage can be off in an embed. The demo still works until it is closed. */ }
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
