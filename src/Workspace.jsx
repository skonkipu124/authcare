import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { Activity, ClipboardCheck, Inbox } from "lucide-react";
import { THEMES, EASE, CSS } from "./theme.js";
import { Ctx } from "./context.js";
import { BASE } from "./lib/time.js";
import { CORR_MAYA, CASES } from "./data/fixtures.js";
import { initialState, isDone, bindBlocker, reducer } from "./state/reducer.js";
import IntakePanel from "./components/IntakePanel.jsx";
import PaPanel from "./components/PaPanel.jsx";
import HostCanvas from "./components/HostCanvas.jsx";
import PrescriberModal from "./components/PrescriberModal.jsx";
import AuditDrawer from "./components/AuditDrawer.jsx";
import Sidecar, { RAIL, FOLD_PCT, clampPct, Ring } from "./components/Sidecar.jsx";
import Sidebar, { MenuDrawer, NAV_OPEN, NAV_RAIL } from "./components/Sidebar.jsx";
import MobileBar from "./components/MobileBar.jsx";
import GuideBar from "./components/GuideBar.jsx";

/* Workspace: orchestration */
const NARROW = 960;

export default function Workspace({ isDark, setDark, onReset, wasReset }) {
  const t = isDark ? THEMES.dark : THEMES.light;
  const [s, dispatch] = useReducer(reducer, undefined, initialState);
  const [caseId, setCaseId] = useState("case-glp1");
  const [mode, setMode] = useState("p1");
  const [side, setSide] = useState({ left: { open: false, pct: 34 }, right: { open: true, pct: 34 } });
  const [dragging, setDragging] = useState(false);
  const [view, setView] = useState("pa");
  const [hostTab, setHostTab] = useState("orders");
  const [bench, setBench] = useState(null);
  const [thread, setThread] = useState(null);
  const [ai, setAi] = useState(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState({ key: null, n: 0 });
  const [toasts, setToasts] = useState([]);
  const [modal, setModal] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [guide, setGuide] = useState(true);
  const [chip, setChip] = useState(null);
  const [menu, setMenu] = useState(false);
  const [width, setWidth] = useState(1200);

  const root = useRef(null);
  const queueRef = useRef(null);
  const paRef = useRef(null);
  const hostRef = useRef(null);
  const started = useRef(Date.now());
  const timers = useRef([]);
  const toastId = useRef(0);
  const lock = useRef(false);
  const sideNow = useRef(side);
  sideNow.current = side;

  const now = useCallback(() => BASE + (Date.now() - started.current), []);
  const later = useCallback((fn, ms) => { timers.current.push(setTimeout(fn, ms)); }, []);
  const toast = useCallback((text) => {
    const id = ++toastId.current;
    setToasts((l) => [...l.slice(-1), { id, text }]);
    later(() => setToasts((l) => l.filter((x) => x.id !== id)), 2600);
  }, [later]);

  useEffect(() => () => { timers.current.forEach(clearTimeout); timers.current = []; }, []);
  useEffect(() => { if (wasReset) toast("Demo reset to its starting state"); }, [wasReset, toast]);
  useEffect(() => {
    const node = root.current;
    const w0 = node.clientWidth;
    setWidth(w0);
    /* Mid-size windows give the open panel a larger share. */
    if (w0 >= NARROW && w0 < 1168) setSide({ left: { open: false, pct: 38 }, right: { open: true, pct: 38 } });
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  const narrow = width < NARROW;
  const navOpen = width >= 1360;
  const shellW = width - (navOpen ? NAV_OPEN : NAV_RAIL);
  const pc = CASES[caseId];
  const cs = s.cases[caseId];
  const send = (a) => dispatch({ ...a, at: now() });

  /* Panel budget: past 35% there is only room for one expanded sidecar. */
  const applySide = (which, patch) => {
    const cur = sideNow.current;
    const other = which === "left" ? "right" : "left";
    const mine = { ...cur[which], ...patch };
    const fold = cur[other].open && mine.open && (mine.pct > FOLD_PCT || cur[other].pct > FOLD_PCT);
    const next = { ...cur, [which]: mine, [other]: fold ? { open: false, pct: Math.min(cur[other].pct, 34) } : cur[other] };
    sideNow.current = next;
    setSide(next);
    if (fold) toast("Opposite panel folded to preserve host workspace.");
  };
  const resizeSide = (which, pct) => applySide(which, { pct: clampPct(pct), open: true });
  const expand = (which) => applySide(which, { open: true });
  /* Closing intake returns to the prior authorization panel. */
  const fold = (which) => (which === "left" ? reveal("pa", true) : applySide(which, { open: false }));
  /* Moving to a panel folds the other one, so the visitor sees one task at a time.
     Expanding a folded rail by hand still opens both side by side. */
  const reveal = (v, force) => {
    if (narrow) { setView(v); return; }
    if (v === "host") return;
    const [mine, other] = v === "queue" ? ["left", "right"] : ["right", "left"];
    const cur = sideNow.current;
    if (cur[mine].open && !force) return;
    const next = { ...cur, [mine]: { ...cur[mine], open: true }, [other]: { ...cur[other], open: false } };
    sideNow.current = next;
    setSide(next);
  };

  /* Pulse an element and scroll only its own panel, never the embedding page. */
  const pulse = (key, wait = 60) => later(() => {
    setFlash((f) => ({ key, n: f.n + 1 }));
    const el = root.current && root.current.querySelector(`[data-flash="${key}"]`);
    const box = { q: queueRef, c: paRef, h: hostRef }[key[0]].current;
    if (el && box && box.contains(el)) {
      const a = el.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      if (a.top < b.top + 8 || a.bottom > b.bottom - 8) box.scrollTo({ top: box.scrollTop + a.top - b.top - 16, behavior: "smooth" });
    }
    later(() => setFlash((f) => (f.key === key ? { ...f, key: null } : f)), 1800);
  }, wait);
  const flashCls = (key) => (flash.key === key ? `ac-glow${flash.n % 2}` : "");

  const runAi = (where, labels, ms, done) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    labels.slice(0, -1).forEach((label, i, all) => later(() => setAi({ where, label }), (ms / all.length) * i));
    later(() => {
      lock.current = false;
      setBusy(false);
      setAi({ where, label: labels[labels.length - 1], done: true });
      done();
      later(() => setAi((a) => (a && a.done ? null : a)), 2400);
    }, ms);
  };

  const openDoc = (id, page) => {
    if (!s.queue.some((q) => q.id === id)) return;
    reveal("queue");
    setBench({ id, page });
  };
  const closeDoc = () => { const id = bench.id; setBench(null); pulse(`q:${id}`); };
  const switchCase = (id) => {
    setCaseId(id);
    setHostTab("orders");
    [paRef, hostRef].forEach((r) => { if (r.current) r.current.scrollTo({ top: 0 }); });
  };
  const followEvidence = (e) => {
    if (e.type === "doc") { openDoc(e.id, e.page); return; }
    setHostTab(e.tab);
    if (narrow) setView("host");
    pulse(`h:${e.card}`, 120);
  };
  /* The mode banner can be scrolled out of view, so bring it back and pulse it. */
  const changeMode = (m) => { setMode(m); reveal("pa"); pulse("c:mode", 380); };
  const pickFilter = (k) => { setChip(k); setBench(null); reveal("queue"); };
  const goCriterion = (id) => { setModal(false); reveal("pa"); pulse(`c:${id}`, 380); };

  const sendToPa = (id) => {
    const item = s.queue.find((q) => q.id === id);
    const block = bindBlocker(s, item, now());
    if (block) { toast(block); return; }
    if (caseId !== "case-glp1") switchCase("case-glp1");
    reveal("pa");
    if (paRef.current) paRef.current.scrollTo({ top: 0 });
    const n = item.binds.length;
    runAi("pa", ["Running OCR/IDP extraction...", "Matching formulary rules...", `Updated ${n} ${n === 1 ? "criterion" : "criteria"}`], 1300, () => {
      send({ type: "BIND", id });
      pulse(`c:${item.binds[0].crit}`, 350);
    });
  };
  const requestLab = () => runAi("pa", ["Preparing targeted fax request...", "Request queued for the clinic"], 900, () => {
    send({ type: "REQUEST_LAB" });
    pulse("q:OUT-201");
    later(() => send({ type: "DISPOSITION", id: "OUT-201", to: "SENDING" }), 600);
    later(() => { send({ type: "DISPOSITION", id: "OUT-201", to: "DELIVERED" }); toast("Fax delivered to (555) 014-2280 (simulated)"); }, 1500);
  });
  const simulateReply = () => runAi("queue", ["Receiving inbound fax...", "Running OCR/IDP extraction...", `Reply matched to ${CORR_MAYA}`], 1100, () => {
    send({ type: "REPLY", id: "OUT-201" });
    setThread(CORR_MAYA);
    pulse("q:FAX-202");
    toast("Clinic reply received: HbA1c 8.1%");
  });
  const submitPa = () => {
    const id = caseId;
    runAi("pa", [mode === "p1" ? "Dispatching through clearinghouse..." : "Posting Claim/$submit bundle...", "Submission accepted"], 1200, () => {
      send({ type: "MOVE", caseId: id, to: "SUBMITTED", role: "Tech", action: mode === "p1" ? "PA submitted by access key" : "PA submitted by Claim/$submit" });
      later(() => send({ type: "MOVE", caseId: id, to: "PENDING_PAYER", role: "FHIR Adapter", action: "Payer acknowledged" }), 1300);
    });
  };
  const act = {
    send,
    split: (id) => { send({ type: "SPLIT", id }); setBench(null); pulse(`q:${id}-A`); },
    verify: (id) => { send({ type: "VERIFY", id }); },
    resolve: (id) => { send({ type: "RESOLVE", id }); },
    attest: (id, rationale, note) => { send({ type: "ATTEST", caseId: id, rationale, note }); setModal(false); reveal("pa"); pulse("c:c4", 200); toast("Attestation signed (synthetic). Submit PA is unlocked."); },
  };

  const open = cs.criteria.filter((c) => !isDone(c)).length;
  const fresh = s.queue.filter((q) => q.status === "NEW").length;
  const w = (k) => (side[k].open ? `${side[k].pct}%` : k === "left" ? "0px" : `${RAIL}px`);
  const value = {
    t, s, now, caseId, pc, cs, mode, setMode: changeMode, side, dragging, setDragging, resizeSide: narrow ? null : resizeSide, expand, fold,
    hostTab, setHostTab, bench, thread, setThread, ai, busy, toast, flashCls, openDoc, closeDoc, switchCase, followEvidence, goCriterion,
    sendToPa, requestLab, simulateReply, submitPa, act, setModal, setAuditOpen, guide, setGuide, navOpen: navOpen || narrow, chip, setChip, pickFilter, menu, setMenu, view, reveal, narrow, isDark, setDark, onReset, queueRef, paRef, hostRef,
  };
  const vars = { "--ac-accent": t.accent, "--ac-hover": t.accentHover, "--ac-ink": t.accentInk, "--ac-sub": t.sub, "--ac-strong": t.strong, "--ac-muted": t.muted };

  return (
    <Ctx.Provider value={value}>
      <div ref={root} className="ac-root relative flex flex-col w-full overflow-hidden" style={{ ...vars, height: "100dvh", minHeight: narrow ? 0 : 560, backgroundColor: t.canvas, color: t.text, colorScheme: isDark ? "dark" : "light", transition: "background-color 300ms", userSelect: dragging ? "none" : "auto" }}>
        <style>{CSS}</style>
        {narrow && <MobileBar />}
        {narrow && guide && <GuideBar width={width} narrow />}
        {narrow ? <>
          <div className="relative flex-1 min-h-0 overflow-hidden">
            {view === "host" && <div className="ac-fade h-full"><HostCanvas /></div>}
            {view === "queue" && <div className="ac-fade h-full"><IntakePanel width={width} narrow /></div>}
            {view === "pa" && <div className="ac-fade h-full"><PaPanel width={width} narrow /></div>}
          </div>
          <nav aria-label="Workspace views" className="grid grid-cols-3 shrink-0" style={{ backgroundColor: t.panel, borderTop: `1px solid ${t.border}` }}>
            {[["host", "Host Canvas", Activity, 0], ["queue", "Intake Queue", Inbox, fresh], ["pa", "PA Workspace", ClipboardCheck, open]].map(([k, l, Icon, n]) => (
              <button type="button" key={k} aria-current={view === k ? "page" : undefined} onClick={() => setView(k)} className="flex flex-col items-center font-semibold" style={{ padding: "8px 4px", fontSize: 12, gap: 3, color: view === k ? t.accent : t.text2, borderTop: `2px solid ${view === k ? t.accent : "transparent"}`, outlineOffset: -3 }}>
                <Icon size={17} /><span>{l}{n ? ` (${n})` : ""}</span>
              </button>
            ))}
          </nav>
        </> : (
          <div className="flex flex-1 min-h-0">
            <Sidebar />
            <div className="flex-1 min-w-0 flex flex-col">
              <GuideBar width={shellW} />
              <div className="relative flex-1 min-h-0 overflow-hidden">
                <div className="absolute inset-0" style={{ paddingLeft: w("left"), paddingRight: w("right"), transition: dragging ? "none" : `padding 300ms ${EASE}` }}><HostCanvas /></div>
                <div data-shell className="absolute inset-0 pointer-events-none flex justify-between">
                  <Sidecar which="left" shellW={shellW} railLabel="Intake Triage">{(inner) => <IntakePanel width={inner} />}</Sidecar>
                  <Sidecar which="right" shellW={shellW} railLabel="Prior Auth Workspace" rail={<Ring done={4 - open} total={4} />}>{(inner) => <PaPanel width={inner} />}</Sidecar>
                </div>
              </div>
            </div>
          </div>
        )}
        <div aria-live="polite" className="absolute left-0 right-0 flex flex-col items-center gap-2 pointer-events-none" style={{ bottom: narrow ? 74 : 20, zIndex: 60, padding: "0 16px" }}>
          {toasts.map((x) => <div key={x.id} className="ac-rise rounded-md font-medium" style={{ padding: "9px 16px", fontSize: 13, lineHeight: "20px", backgroundColor: t.text, color: t.panel, boxShadow: t.shadow }}>{x.text}</div>)}
        </div>
        {narrow && menu && <MenuDrawer />}
        {modal && <PrescriberModal />}
        {auditOpen && <AuditDrawer />}
      </div>
    </Ctx.Provider>
  );
}
