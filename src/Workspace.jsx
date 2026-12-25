import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { ClipboardCheck, Printer, Users } from "lucide-react";
import { THEME, EASE, CSS, cssVars } from "./theme.js";
import { Ctx } from "./context.js";
import { BASE } from "./lib/time.js";
import { PATIENTS } from "./data/patients.js";
import { MAIN, REQUESTS, relevantRequest } from "./data/requests.js";
import { initialState, isDone, bindBlocker, reducer } from "./state/reducer.js";
import FaxPanel from "./components/FaxPanel.jsx";
import PaPanel from "./components/PaPanel.jsx";
import PatientPanel from "./components/PatientPanel.jsx";
import PrescriberModal from "./components/PrescriberModal.jsx";
import AuditDrawer from "./components/AuditDrawer.jsx";
import Sidecar, { RAIL, FOLD_PCT, clampPct, Ring, RailBadge } from "./components/Sidecar.jsx";
import TopBar from "./components/TopBar.jsx";
import GuideBar from "./components/GuideBar.jsx";

/* Workspace: orchestration */
const NARROW = 960;

export default function Workspace({ onReset, wasReset }) {
  const t = THEME;
  const [s, dispatch] = useReducer(reducer, undefined, initialState);
  /* Nothing is open at the start. `requestId` always belongs to the open patient. */
  const [patientId, setPatientId] = useState(null);
  const [requestId, setRequestId] = useState(null);
  const [mode, setMode] = useState("p1");
  const [side, setSide] = useState({ left: { open: false, pct: 31 }, right: { open: false, pct: 31 } });
  const [dragging, setDragging] = useState(false);
  const [view, setView] = useState("host");
  const [hostTab, setHostTab] = useState("orders");
  const [bench, setBench] = useState(null);
  const [record, setRecord] = useState(false);
  const [term, setTerm] = useState("");
  const [ai, setAi] = useState(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState({ key: null, n: 0 });
  const [toasts, setToasts] = useState([]);
  const [modal, setModal] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [guide, setGuide] = useState(true);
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
    setWidth(node.clientWidth);
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  const narrow = width < NARROW;
  const pc = PATIENTS[patientId];
  const req = REQUESTS[requestId];
  const cs = s.cases[requestId];
  const send = (a) => dispatch({ ...a, at: now() });

  /* Panel budget: past 35% there is only room for one expanded sidecar. */
  const applySide = (which, patch) => {
    const cur = sideNow.current;
    const other = which === "left" ? "right" : "left";
    const mine = { ...cur[which], ...patch };
    const fold = cur[other].open && mine.open && (mine.pct > FOLD_PCT || cur[other].pct > FOLD_PCT);
    const next = { ...cur, [which]: mine, [other]: fold ? { open: false, pct: Math.min(cur[other].pct, 31) } : cur[other] };
    sideNow.current = next;
    setSide(next);
    if (fold) toast("The other side panel closed to leave room for the patient.");
  };
  const resizeSide = (which, pct) => applySide(which, { pct: clampPct(pct), open: true });
  const expand = (which) => applySide(which, { open: true });
  const fold = (which) => applySide(which, { open: false });
  const reveal = (v) => { if (narrow) setView(v); else if (v !== "host" && !sideNow.current[v === "queue" ? "left" : "right"].open) expand(v === "queue" ? "left" : "right"); };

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

  const runAi = (where, labels, ms, done, about = requestId) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    labels.slice(0, -1).forEach((label, i, all) => later(() => setAi({ where, label, requestId: about }), (ms / all.length) * i));
    later(() => {
      lock.current = false;
      setBusy(false);
      setAi({ where, label: labels[labels.length - 1], done: true, requestId: about });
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
  const toTop = () => [paRef, hostRef].forEach((r) => { if (r.current) r.current.scrollTo({ top: 0 }); });
  /* Opening a patient brings up their own prior authorizations, the most relevant one first. */
  const openPatient = (id, request = relevantRequest(id, s.cases)) => {
    setRecord(false);
    setTerm("");
    setPatientId(id);
    setRequestId(request);
    toTop();
    if (request && !narrow) reveal("pa");
  };
  const closePatient = () => { setPatientId(null); setRequestId(null); fold("right"); };
  const openRequest = (id) => { setRequestId(id); toTop(); reveal("pa"); };
  const openRecord = (tab) => { setTerm(""); setHostTab(tab); setRecord(true); };
  const followEvidence = (e) => {
    if (e.type === "doc") { openDoc(e.id, e.page); return; }
    openRecord(e.tab);
    if (narrow) setView("host");
    pulse(`h:${e.card}`, 120);
  };
  /* The mode banner can be scrolled out of view, so bring it back and pulse it. */
  const changeMode = (m) => { setMode(m); reveal("pa"); pulse("c:mode", 380); };
  const goCriterion = (id) => { setModal(false); reveal("pa"); pulse(`c:${id}`, 380); };

  const sendToPa = (id) => {
    const item = s.queue.find((q) => q.id === id);
    const block = bindBlocker(s, item, now());
    if (block) { toast(block); return; }
    if (requestId !== MAIN) openPatient(REQUESTS[MAIN].patient, MAIN);
    reveal("pa");
    if (paRef.current) paRef.current.scrollTo({ top: 0 });
    const n = item.binds.length;
    runAi("pa", ["Reading the fax...", "Checking the insurer's requirements...", `Updated ${n} ${n === 1 ? "requirement" : "requirements"}`], 1300, () => {
      send({ type: "BIND", id });
      pulse(`c:${item.binds[0].crit}`, 350);
    }, MAIN);
  };
  const requestLab = () => runAi("pa", ["Preparing the fax...", "Fax ready to send"], 900, () => {
    send({ type: "REQUEST_LAB" });
    pulse("q:OUT-201");
    later(() => send({ type: "DISPOSITION", id: "OUT-201", to: "SENDING" }), 600);
    later(() => { send({ type: "DISPOSITION", id: "OUT-201", to: "DELIVERED" }); toast("Fax delivered to the clinic (simulated)"); }, 1500);
  });
  const simulateReply = () => runAi("queue", ["Receiving a fax...", "Reading the fax...", "Reply matched to your request"], 1100, () => {
    send({ type: "REPLY", id: "OUT-201" });
    pulse("q:FAX-202");
    toast("The clinic replied: HbA1c 8.1%");
  });
  const submitPa = () => {
    const id = requestId;
    runAi("pa", [mode === "p1" ? "Sending through the clearinghouse..." : "Sending to the insurer...", "Request accepted"], 1200, () => {
      send({ type: "MOVE", caseId: id, to: "SUBMITTED", role: "Tech", action: mode === "p1" ? "Submitted through the clearinghouse" : "Submitted directly to the insurer" });
      later(() => send({ type: "MOVE", caseId: id, to: "PENDING_PAYER", role: "FHIR Adapter", action: "Insurer received it" }), 1300);
    });
  };
  const openModal = (on) => {
    if (on && !cs) { toast(pc ? `${pc.name} has no prior authorization to sign` : "Open a patient first"); return; }
    setModal(on);
  };
  const act = {
    send,
    split: (id) => { send({ type: "SPLIT", id }); setBench(null); pulse(`q:${id}-A`); },
    verify: (id) => { send({ type: "VERIFY", id }); },
    resolve: (id) => { send({ type: "RESOLVE", id }); },
    attest: (id, rationale, note) => { send({ type: "ATTEST", caseId: id, rationale, note }); setModal(false); reveal("pa"); pulse("c:c4", 200); toast("Signed (demo). You can now submit the request."); },
  };

  const open = cs ? cs.criteria.filter((c) => !isDone(c)).length : 0;
  const fresh = s.queue.filter((q) => q.status === "NEW").length;
  const urgent = s.queue.filter((q) => q.deadline && q.status !== "RESOLVED").length;
  const w = (k) => (side[k].open ? `${side[k].pct}%` : `${RAIL}px`);
  const value = {
    t, s, now, patientId, requestId, pc, req, cs, mode, setMode: changeMode, side, dragging, setDragging, resizeSide: narrow ? null : resizeSide, expand, fold,
    hostTab, setHostTab, bench, record, setRecord, term, setTerm, ai, busy, toast, flashCls, openDoc, closeDoc, openPatient, closePatient, openRequest, openRecord, followEvidence, goCriterion,
    sendToPa, requestLab, simulateReply, submitPa, act, setModal: openModal, setAuditOpen, guide, setGuide, queueRef, paRef, hostRef,
  };

  return (
    <Ctx.Provider value={value}>
      <div ref={root} className="ac-root relative flex flex-col w-full overflow-hidden" style={{ ...cssVars(t), height: "100dvh", minHeight: narrow ? 0 : 560, backgroundColor: t.canvas, color: t.text, colorScheme: "light", transition: "background-color 300ms", userSelect: dragging ? "none" : "auto" }}>
        <style>{CSS}</style>
        <TopBar width={width} narrow={narrow} onReset={onReset} />
        {guide && <GuideBar width={width} />}
        {narrow ? <>
          <div className="relative flex-1 min-h-0 overflow-hidden">
            {view === "host" && <div className="ac-fade h-full"><PatientPanel /></div>}
            {view === "queue" && <div className="ac-fade h-full"><FaxPanel width={width} narrow /></div>}
            {view === "pa" && <div className="ac-fade h-full"><PaPanel width={width} narrow /></div>}
          </div>
          <nav aria-label="Sections" className="grid grid-cols-3 shrink-0" style={{ backgroundColor: t.panel, borderTop: `1px solid ${t.border}` }}>
            {[["queue", "Faxes", Printer, fresh], ["host", "Patients", Users, 0], ["pa", "Prior auth", ClipboardCheck, open]].map(([k, l, Icon, n]) => (
              <button type="button" key={k} aria-current={view === k ? "page" : undefined} onClick={() => setView(k)} className="flex flex-col items-center font-semibold" style={{ padding: "8px 4px", fontSize: 12, gap: 3, color: view === k ? t.accent : t.text2, borderTop: `2px solid ${view === k ? t.accent : "transparent"}`, outlineOffset: -3 }}>
                <Icon size={17} /><span>{l}{n ? ` (${n})` : ""}</span>
              </button>
            ))}
          </nav>
        </> : (
          <div className="relative flex-1 min-h-0 overflow-hidden">
            <div className="absolute inset-0" style={{ padding: `0 ${w("right")} 0 ${w("left")}`, transition: dragging ? "none" : `padding 300ms ${EASE}` }}><PatientPanel /></div>
            <div data-shell className="absolute inset-0 pointer-events-none flex justify-between">
              <Sidecar which="left" shellW={width} railLabel="Faxes" rail={<><RailBadge kind="accent" n={fresh} label={`${fresh} new`} />{urgent > 0 && <RailBadge kind="bad" n={urgent} label={`${urgent} urgent`} />}</>}>{(inner) => <FaxPanel width={inner} />}</Sidecar>
              <Sidecar which="right" shellW={width} railLabel="Prior authorization" rail={cs && <Ring done={4 - open} total={4} />}>{(inner) => <PaPanel width={inner} />}</Sidecar>
            </div>
          </div>
        )}
        <div aria-live="polite" className="absolute left-0 right-0 flex flex-col items-center gap-2 pointer-events-none" style={{ bottom: narrow ? 74 : 20, zIndex: 60, padding: "0 16px" }}>
          {toasts.map((x) => <div key={x.id} className="ac-rise rounded-md font-medium" style={{ padding: "9px 16px", fontSize: 13, lineHeight: "20px", backgroundColor: t.text, color: t.panel, boxShadow: t.shadow }}>{x.text}</div>)}
        </div>
        {modal && cs && <PrescriberModal />}
        {auditOpen && <AuditDrawer />}
      </div>
    </Ctx.Provider>
  );
}
