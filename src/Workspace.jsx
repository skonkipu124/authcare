import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { ClipboardCheck, Printer, Users } from "lucide-react";
import { THEME, EASE, CSS, cssVars } from "./theme.js";
import { Ctx } from "./context.js";
import { BASE } from "./lib/time.js";
import { MAIN } from "./data/requests.js";
import { REPLIES } from "./data/fixtures.js";
import { providerOf, signatures } from "./lib/appeal.js";
import { TYPES, coverageOf, orderOf, requestFor, requestOfFax, titleOf } from "./lib/records.js";
import { relevantRequest, worklist } from "./lib/worklist.js";
import { patientBundle } from "./lib/fhir.js";
import { loadDemo, saveDemo } from "./lib/storage.js";
import { initialState, metCount, bindBlocker, reducer } from "./state/reducer.js";
import FaxPanel from "./components/FaxPanel.jsx";
import PaPanel from "./components/PaPanel.jsx";
import PatientPanel from "./components/PatientPanel.jsx";
import ProviderView from "./components/ProviderView.jsx";
import AuditDrawer from "./components/AuditDrawer.jsx";
import Sidecar, { RAIL, BOTH_PCT, clampPct, Ring, RailBadge } from "./components/Sidecar.jsx";
import TopBar from "./components/TopBar.jsx";
import GuideBar from "./components/GuideBar.jsx";

/* Workspace: orchestration */
const NARROW = 960;

export default function Workspace({ onReset, onSignOut, wasReset }) {
  const t = THEME;
  const [saved] = useState(loadDemo);
  const [s, dispatch] = useReducer(reducer, saved, (x) => (x ? x.state : initialState()));
  /* Nothing is open at the start. `requestId` always belongs to the open patient. */
  const [patientId, setPatientId] = useState(null);
  const [requestId, setRequestId] = useState(null);
  /* The specialist's view or the provider's. `doctor` is whose signatures the provider view shows. */
  const [view, setRole] = useState("specialist");
  const [doctor, setDoctor] = useState("okafor");
  /* How each request is sent. Scans and surgery go straight to the payer, drugs through the ePA portal, until staff choose otherwise. */
  const [modes, setModes] = useState({});
  const [side, setSide] = useState({ left: { open: false, pct: 31 }, right: { open: false, pct: 31 } });
  const [dragging, setDragging] = useState(false);
  const [tab, setTab] = useState("host");
  const [hostTab, setHostTab] = useState("orders");
  const [bench, setBench] = useState(null);
  /* The criteria a fax was just attached to. They stay open so the document can be seen. */
  const [attached, setAttached] = useState(null);
  const [record, setRecord] = useState(false);
  /* Opened items and forms, the last one on top. Back closes the top one. */
  const [pages, setPages] = useState([]);
  const [term, setTerm] = useState("");
  /* Which patients the list shows, by what their requests need. */
  const [work, setWork] = useState("all");
  /* Whose requests the lists show: everyone's, or one person's. */
  const [owner, setOwner] = useState("all");
  /* Panel widths while a fax is compared with a requirement. */
  const [split, setSplit] = useState({ left: 40, right: 36 });
  const [ai, setAi] = useState(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState({ key: null, n: 0 });
  const [toasts, setToasts] = useState([]);
  const [auditOpen, setAuditOpen] = useState(false);
  const [guide, setGuide] = useState(true);
  const [width, setWidth] = useState(1200);

  const root = useRef(null);
  const queueRef = useRef(null);
  const paRef = useRef(null);
  const hostRef = useRef(null);
  const started = useRef(Date.now() - (saved ? saved.elapsed : 0));
  const timers = useRef([]);
  const toastId = useRef(0);
  const lock = useRef(false);
  const sideNow = useRef(side);
  sideNow.current = side;

  const now = useCallback(() => BASE + (Date.now() - started.current), []);
  const later = useCallback((fn, ms) => { timers.current.push(setTimeout(fn, ms)); }, []);
  const toast = useCallback((text, undo) => {
    const id = ++toastId.current;
    setToasts((l) => [...l.slice(-1), { id, text, undo }]);
    later(() => setToasts((l) => l.filter((x) => x.id !== id)), undo ? 7000 : 2600);
  }, [later]);

  useEffect(() => () => { timers.current.forEach(clearTimeout); timers.current = []; }, []);
  /* Loading a saved demo is not a change, so it keeps the time of the last one. */
  useEffect(() => saveDemo(s, now(), saved && s === saved.state ? saved.changedAt : undefined), [s, now, saved]);
  useEffect(() => { if (wasReset) toast("Demo reset to its starting state"); }, [wasReset, toast]);
  useEffect(() => {
    const node = root.current;
    setWidth(node.clientWidth);
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  const narrow = width < NARROW;
  const pc = s.records[patientId];
  const cs = s.cases[requestId];
  const req = cs && { ...cs, order: orderOf(s.records, cs) };
  const mode = cs ? modes[requestId] || (cs.service && !/^[A-Z]/i.test(req.order.cpt) ? "p2" : "p1") : "p1";
  /* A fax that can prove the open request, beside that request. The patient list steps back until it is attached or closed. */
  const beside = bench && s.queue.find((q) => q.id === bench.id);
  const comparing = !narrow && side.left.open && side.right.open && !!cs && cs.fsm === "MISSING_DOCS" && !!beside && beside.dir === "INBOUND" && !!beside.binds && beside.status !== "ATTACHED_TO_PA" && requestOfFax(s.cases, REPLIES, beside) === requestId;
  const shown = comparing ? { left: { open: true, pct: split.left }, right: { open: true, pct: split.right } } : side;
  const send = (a) => dispatch({ ...a, at: now() });

  /* A panel the app opens replaces the other one (`solo`). A panel the user opens with its arrow bar leaves the other alone,
     and two open panels are capped so the chart keeps its share of the width. */
  const applySide = (which, patch, solo) => {
    const cur = sideNow.current;
    const other = which === "left" ? "right" : "left";
    let mine = { ...cur[which], ...patch };
    let rest = solo ? { ...cur[other], open: false } : cur[other];
    if (mine.open && rest.open) [mine, rest] = [mine, rest].map((x) => ({ ...x, pct: Math.min(x.pct, BOTH_PCT) }));
    const next = { ...cur, [which]: mine, [other]: rest };
    sideNow.current = next;
    setSide(next);
  };
  const resizeSide = (which, pct, solo) => (comparing ? setSplit((x) => ({ ...x, [which]: Math.min(42, Math.max(30, pct)) })) : applySide(which, { pct: clampPct(pct), open: true }, solo));
  const expand = (which) => applySide(which, { open: true });
  const fold = (which) => applySide(which, { open: false });
  const SIDE_OF = { queue: "left", pa: "right" };
  /* Hands over to one panel and closes the other, for steps that move the work between them. */
  const goTo = (v) => (narrow ? setTab(v) : applySide(SIDE_OF[v], { open: true }, true));
  /* Shows a fax beside the requirement it answers, so the two can be compared. */
  const goBoth = () => { if (narrow) { setTab("queue"); return; } expand("right"); expand("left"); };
  /* Makes sure a panel can be seen. If it already is, nothing moves. */
  const reveal = (v) => { if (narrow || !sideNow.current[SIDE_OF[v]].open) goTo(v); };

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
  /* Opens a fax that may have been added a moment ago, so it is not looked up first. */
  const goToFax = (id) => { goTo("queue"); setBench({ id, page: 1 }); };
  const compareFax = (item) => {
    const id = requestOfFax(s.cases, REPLIES, item);
    if (id && id !== requestId) openPatient(s.cases[id].patient, id);
    setBench({ id: item.id, page: 1 });
    goBoth();
    if (id) pulse(`c:${item.binds[0].crit}`, 380);
  };
  const closeDoc = () => { const id = bench.id; setBench(null); pulse(`q:${id}`); };
  const toTop = () => [paRef, hostRef].forEach((r) => { if (r.current) r.current.scrollTo({ top: 0 }); });
  /* Opening a patient brings up their own prior authorizations, the most relevant one first. */
  const openPatient = (id, request = relevantRequest(s, id, now())) => {
    setRecord(false);
    setPages([]);
    setTerm("");
    setPatientId(id);
    setRequestId(request);
    setAttached(null);
    toTop();
    if (request && !narrow) goTo("pa");
  };
  /* The panel stays as it is and goes back to the list of every request. */
  const closePatient = () => { setPatientId(null); setRequestId(null); setPages([]); setRecord(false); toTop(); };
  const openRequest = (id) => {
    if (s.cases[id].patient !== patientId) openPatient(s.cases[id].patient, id);
    setRequestId(id);
    toTop();
    reveal("pa");
  };
  /* From a fax back to the prior authorization it belongs to. */
  const backToRequest = (id) => { openRequest(id); goTo("pa"); };
  const openHistory = (tab) => { setTerm(""); setPages([]); setHostTab(tab); setRecord(true); };
  const showPage = (page) => { setTerm(""); setPages((l) => [...l, page]); if (narrow) setTab("host"); };
  /* Any record opens in the middle. A requested order also brings up its prior authorization. */
  const openRecord = (id) => {
    const rec = s.records[id];
    if (!rec || rec.removed) { toast("This record was removed"); return; }
    if (rec.pid !== patientId) openPatient(rec.pid);
    const mine = requestFor(s.cases, id);
    if (mine) { setRequestId(mine.id); if (!narrow) reveal("pa"); }
    const top = pages[pages.length - 1];
    if (rec.pid === patientId && top && top.id === id && !top.form) { if (narrow) setTab("host"); return; }
    showPage({ id });
  };
  const openForm = (type, { id, preset } = {}) => showPage({ form: type, id, preset });
  const back = () => setPages((l) => l.slice(0, -1));
  const undoTo = (old) => () => send({ type: "UNDO", record: old });
  const saveRecord = (draft) => {
    const old = draft.id && s.records[draft.id];
    const id = draft.id || `${draft.type === "patient" ? "pt" : draft.type}-${now()}`;
    const pid = old ? old.pid : draft.type === "patient" ? id : patientId;
    send({ type: "SAVE", record: { ...draft, id, pid } });
    back();
    if (old) { toast("Changes saved", undoTo(old)); return; }
    if (draft.type === "patient") openPatient(id, null);
    else showPage({ id });
    toast(`${TYPES[draft.type].one} added`, draft.type === "patient" ? undefined : () => send({ type: "REMOVE", id }));
  };
  const exportPatient = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(patientBundle(s.records, patientId), null, 2)], { type: "application/fhir+json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${pc.name.toLowerCase().replace(/\W+/g, "-")}-fhir.json` });
    a.click();
    later(() => URL.revokeObjectURL(url), 1000);
    toast("Chart exported as FHIR");
  };
  const followEvidence = (e) => {
    if (e.type === "doc") { openDoc(e.id, e.page); return; }
    openRecord(e.id);
  };
  /* The mode banner can be scrolled out of view, so bring it back and pulse it. */
  const changeMode = (m) => { setModes((x) => ({ ...x, [requestId]: m })); reveal("pa"); pulse("c:mode", 380); };
  const goCriterion = (id) => { reveal("pa"); pulse(`c:${id}`, 380); };

  const sendToPa = (id) => {
    const item = s.queue.find((q) => q.id === id);
    const block = bindBlocker(s, item, now());
    if (block) { toast(block); return; }
    const target = item.request || MAIN;
    if (requestId !== target) openPatient(s.cases[target].patient, target);
    setBench(null);
    goTo("pa");
    if (paRef.current) paRef.current.scrollTo({ top: 0 });
    const n = item.binds.length;
    runAi("pa", ["Reading the fax...", "Checking payer criteria...", `Updated ${n} ${n === 1 ? "criterion" : "criteria"}`], 1300, () => {
      send({ type: "BIND", id });
      setAttached({ request: target, criteria: item.binds.map((b) => b.crit) });
      pulse(`c:${item.binds[0].crit}`, 350);
    }, target);
  };
  const requestLab = () => runAi("pa", ["Preparing the fax...", "Fax ready to send"], 900, () => {
    send({ type: "REQUEST_LAB" });
    goToFax("OUT-201");
    pulse("q:bench", 380);
    later(() => send({ type: "DISPOSITION", id: "OUT-201", to: "SENDING" }), 600);
    later(() => send({ type: "DISPOSITION", id: "OUT-201", to: "DELIVERED" }), 1500);
  });
  const simulateReply = (id) => runAi("queue", ["Receiving a fax...", "Reading the fax...", "Reply matched to your request"], 1100, () => {
    send({ type: "REPLY", id });
    compareFax(REPLIES[id].item);
  });
  const sendFax = (draft) => {
    const id = `OUT-${300 + s.queue.filter((q) => /^OUT-3/.test(q.id)).length + 1}`;
    send({ type: "SEND_FAX", id, ...draft });
    setBench(null);
    pulse(`q:${id}`);
    later(() => { send({ type: "DISPOSITION", id, to: "DELIVERED" }); toast("Fax delivered (simulated)"); }, 1500);
  };
  const submitPa = () => {
    const id = requestId;
    runAi("pa", [mode === "p1" ? "Sending to the ePA portal..." : "Sending to payer...", "Request accepted"], 1200, () => {
      send({ type: "MOVE", caseId: id, to: "SUBMITTED", role: "Tech", action: mode === "p1" ? "Submitted through ePA portal" : "Submitted directly to payer" });
      later(() => send({ type: "MOVE", caseId: id, to: "PENDING_PAYER", role: "FHIR Adapter", action: "Received by payer" }), 1300);
    });
  };
  /* Opens on a provider who has something to sign, the open request's own provider first. */
  const setView = (to) => {
    const waiting = signatures(s.cases).map((x) => providerOf(x.cs).id);
    const own = cs && providerOf(cs).id;
    if (to === "provider") setDoctor(waiting.includes(own) ? own : waiting[0] || own || "okafor");
    setRole(to);
  };
  const act = {
    send,
    refill: (med) => { send({ type: "REFILL", id: med.id }); toast(`${med.name}: refill sent to pharmacy`, undoTo(med)); },
    setStatus: (rec, status) => { send({ type: "SAVE", record: { ...rec, status } }); toast(`${titleOf(rec)}: ${status.toLowerCase()}`, undoTo(rec)); },
    remove: (rec) => { send({ type: "REMOVE", id: rec.id }); back(); toast(`${titleOf(rec)} removed`, () => send({ type: "RESTORE", id: rec.id })); },
    startPa: (med) => { send({ type: "START_PA", id: med.id }); setRequestId(`pa-${med.id}`); reveal("pa"); toast("Prior authorization started from chart data"); },
    notify: (id, who) => { send({ type: "NOTIFY", caseId: id, who }); toast({ pharmacy: "Approval sent to the pharmacy", scheduling: "Released to scheduling", patient: s.cases[id].final ? "Patient told by portal message" : "Patient notified by portal message" }[who]); },
    renew: (id) => { send({ type: "RENEW", caseId: id }); toTop(); toast("Renewal started from chart data"); },
    respond: (item) => { send({ type: "RESPOND", id: item.id }); setBench(null); backToRequest(item.asks); toast("Requested records sent to the payer"); },
    split: (id) => { send({ type: "SPLIT", id }); setBench(null); pulse(`q:${id}-A`); },
    verify: (id) => { send({ type: "VERIFY", id }); },
    resolve: (id) => { send({ type: "RESOLVE", id }); },
    sendToSign: (id) => { send({ type: "SEND_TO_SIGN", caseId: id }); toast(`Sent to ${providerOf(s.cases[id]).short} for signature`); },
    attest: (id, rationale, note) => { send({ type: "ATTEST", caseId: id, rationale, note }); toast("Signed (demo). The specialist can submit it."); },
    signAppeal: (id) => { send({ type: "SIGN_APPEAL", caseId: id }); toast("Letter signed (demo). The specialist can send it."); },
    returnToStaff: (id, reason) => { send({ type: "RETURN", caseId: id, reason }); toast(`Returned to ${s.cases[id].owner}`); },
    remind: (id) => { send({ type: "REMIND", caseId: id }); toast(`Reminder sent to ${providerOf(s.cases[id]).short} (simulated)`); },
    startAppeal: (id) => { send({ type: "START_APPEAL", caseId: id }); pulse("c:appeal", 120); },
    sendAppeal: (id) => { send({ type: "SEND_APPEAL", caseId: id }); toast("Appeal sent to the payer (simulated)"); },
  };

  const total = cs ? cs.criteria.length : 0;
  const open = cs ? total - metCount(cs) : 0;
  const fresh = s.queue.filter((q) => q.status === "NEW").length;
  const urgent = s.queue.filter((q) => q.deadline && q.status !== "RESOLVED").length;
  const toDo = worklist(s, now()).filter((x) => !["wait", "done"].includes(x.level)).length;
  const w = (k) => (shown[k].open ? `${shown[k].pct}%` : `${RAIL}px`);
  const value = {
    t, s, now, patientId, requestId, pc, req, cs, mode, setMode: changeMode, side: shown, comparing, owner, setOwner, dragging, setDragging, resizeSide: narrow ? null : resizeSide, expand, fold,
    hostTab, setHostTab, bench, setBench, record, setRecord, pages, back, openForm, openHistory, saveRecord, exportPatient, sendFax, coverage: patientId && coverageOf(s.records, patientId), term, setTerm, work, setWork, ai, busy, toast, flashCls, openDoc, closeDoc, openPatient, closePatient, openRequest, openRecord, followEvidence, goCriterion, goToFax, backToRequest, attached, pulse, view, setView, doctor, setDoctor, compareFax,
    sendToPa, requestLab, simulateReply, submitPa, act, setAuditOpen, guide, setGuide, queueRef, paRef, hostRef,
  };

  return (
    <Ctx.Provider value={value}>
      <div ref={root} className="ac-root relative flex flex-col w-full overflow-hidden" style={{ ...cssVars(t), height: "100dvh", minHeight: narrow ? 0 : 560, backgroundColor: t.canvas, color: t.text, colorScheme: "light", transition: "background-color 300ms", userSelect: dragging ? "none" : "auto" }}>
        <style>{CSS}</style>
        <TopBar width={width} narrow={narrow} onReset={onReset} onSignOut={onSignOut} />
        {guide && <GuideBar width={width} />}
        {view === "provider" ? <ProviderView narrow={narrow} /> : narrow ? <>
          <div className="relative flex-1 min-h-0 overflow-hidden">
            {tab === "host" && <div className="ac-fade h-full"><PatientPanel /></div>}
            {tab === "queue" && <div className="ac-fade h-full"><FaxPanel width={width} narrow /></div>}
            {tab === "pa" && <div className="ac-fade h-full"><PaPanel width={width} narrow /></div>}
          </div>
          <nav aria-label="Sections" className="grid grid-cols-3 shrink-0" style={{ backgroundColor: t.panel, borderTop: `1px solid ${t.border}` }}>
            {[["queue", "Faxes", Printer, fresh], ["host", "Patients", Users, 0], ["pa", "Prior auth", ClipboardCheck, pc ? open : toDo]].map(([k, l, Icon, n]) => (
              <button type="button" key={k} aria-current={tab === k ? "page" : undefined} onClick={() => setTab(k)} className="flex flex-col items-center font-semibold" style={{ padding: "8px 4px", fontSize: 12, gap: 3, color: tab === k ? t.accent : t.text2, borderTop: `2px solid ${tab === k ? t.accent : "transparent"}`, outlineOffset: -3 }}>
                <Icon size={17} /><span>{l}{n ? ` (${n})` : ""}</span>
              </button>
            ))}
          </nav>
        </> : (
          <div className="relative flex-1 min-h-0 overflow-hidden">
            <div className="absolute inset-0" style={{ padding: `0 ${w("right")} 0 ${w("left")}`, transition: dragging ? "none" : `padding 300ms ${EASE}` }}><PatientPanel /></div>
            <div data-shell className="absolute inset-0 pointer-events-none flex justify-between">
              <Sidecar which="left" shellW={width} railLabel="Faxes" rail={<><RailBadge kind="accent" n={fresh} label={`${fresh} new`} />{urgent > 0 && <RailBadge kind="bad" n={urgent} label={`${urgent} urgent`} />}</>}>{(inner) => <FaxPanel width={inner} />}</Sidecar>
              <Sidecar which="right" shellW={width} railLabel="Prior authorization" rail={cs ? <Ring done={total - open} total={total} /> : !pc && toDo > 0 && <RailBadge kind="accent" n={toDo} label={`${toDo} need action`} />}>{(inner) => <PaPanel width={inner} />}</Sidecar>
            </div>
          </div>
        )}
        <div aria-live="polite" className="absolute left-0 right-0 flex flex-col items-center gap-2 pointer-events-none" style={{ bottom: narrow && view === "specialist" ? 74 : 20, zIndex: 60, padding: "0 16px" }}>
          {toasts.map((x) => <div key={x.id} className="ac-rise rounded-md font-medium" style={{ padding: "9px 16px", fontSize: 14, lineHeight: "20px", backgroundColor: t.text, color: t.panel, boxShadow: t.shadow, pointerEvents: "auto" }}>{x.text}{x.undo && <button type="button" onClick={() => { x.undo(); setToasts((l) => l.filter((y) => y.id !== x.id)); }} className="font-bold underline" style={{ marginLeft: 12, minHeight: 24, color: t.panel }}>Undo</button>}</div>)}
        </div>
        {auditOpen && <AuditDrawer />}
      </div>
    </Ctx.Provider>
  );
}
