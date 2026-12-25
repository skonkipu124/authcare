import { useEffect, useRef, useState } from "react";
import {
  Activity, AlertTriangle, Check, CheckCircle2, ChevronDown, ChevronRight, Copy, Eye, FileText, Layers, Link2, Loader2, Lock,
  Play, Send, ShieldCheck, Stethoscope, X,
} from "lucide-react";
import { mono, code } from "../theme.js";
import { useApp } from "../context.js";
import { isoDay, hhmm, daysOld } from "../lib/time.js";
import { LAB_LIMIT, PRESCRIBER } from "../data/fixtures.js";
import { isDone, fieldOf } from "../state/reducer.js";
import { buildFhir } from "../lib/fhir.js";
import { human, tone, STEPS, STEP_LABEL } from "../lib/labels.js";
import { Chip, Btn, Segmented, AiStrip, Status, PanelHead, HeadBtn } from "./ui.jsx";

/* Right sidecar: PA workspace */

/* One line of status and a thin bar. The workflow has six states. */
function Progress({ fsm }) {
  const { t } = useApp();
  const ended = !STEPS.includes(fsm);
  const cur = ended ? STEPS.length : STEPS.indexOf(fsm) + 1;
  const c = fsm === "APPROVED" ? t.ok : fsm === "DENIED" ? t.bad : fsm === "APPEAL" ? t.gap : t.accent;
  return (
    <div role="group" aria-label="Prior authorization progress" style={{ padding: "16px 16px 20px" }}>
      <div className="flex items-baseline justify-between" style={{ marginBottom: 8 }}>
        <span className="font-semibold" style={{ fontSize: 14, lineHeight: "20px", color: t.text }}>{STEP_LABEL[fsm]}</span>
        {!ended && <span style={{ fontSize: 12, color: t.text2 }}>Next: {STEP_LABEL[STEPS[cur]].toLowerCase()}</span>}
      </div>
      <div aria-hidden="true" className="flex" style={{ gap: 4 }}>{STEPS.map((k, i) => <span key={k} className="flex-1 rounded-full" style={{ height: 4, backgroundColor: i < cur ? c : t.border, transition: "background-color 300ms" }} />)}</div>
    </div>
  );
}

function CopyBtn({ text, label }) {
  const { toast } = useApp();
  const [ok, setOk] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setOk(true);
      timer.current = setTimeout(() => setOk(false), 1500);
    } catch {
      toast("Copy is blocked in this embed. Select the text instead.");
    }
  };
  return <Btn small icon={ok ? Check : Copy} aria-label={label} onClick={copy}>{ok ? "Copied" : "Copy"}</Btn>;
}

function PhaseBanner() {
  const { t, mode, pc, cs, flashCls } = useApp();
  const [op, setOp] = useState("submit");
  const [res, setRes] = useState("Claim");
  if (mode === "p1") {
    return (
      <section key="p1" data-flash="c:mode" className={`ac-fade flex items-center justify-between gap-2 ${flashCls("c:mode")}`} style={{ padding: "12px 16px" }} title="Wraps existing clearinghouse — zero tab-switching">
        <span style={{ fontSize: 12, lineHeight: "18px", color: t.text2 }}>Pharmacy-initiated access key<br /><b className="select-all" style={{ ...mono, fontSize: 13, color: t.text }}>{pc.accessKey}</b></span>
        <CopyBtn text={pc.accessKey} label="Copy access key" />
      </section>
    );
  }
  const fhir = buildFhir(pc, cs);
  const set = fhir[op];
  const key = set[res] ? res : Object.keys(set)[0];
  const text = JSON.stringify(set[key], null, 2);
  return (
    <section key="p2" data-flash="c:mode" className={`ac-fade ${flashCls("c:mode")}`} style={{ borderBottom: `1px solid ${t.border}` }}>
      <div className="flex items-center gap-2" style={{ padding: "12px 16px 8px" }}>
        <Layers size={15} color={t.info} className="shrink-0" /><span className="font-semibold flex-1" style={{ fontSize: 13, color: t.text }}>FHIR R4 Da Vinci PAS preview</span>
        <CopyBtn text={text} label="Copy FHIR JSON" />
      </div>
      <div style={{ padding: "0 16px 12px" }}>
        <Segmented full label="FHIR operation" value={op} onChange={(v) => { setOp(v); setRes(v === "submit" ? "Claim" : "ClaimResponse"); }} options={[["submit", "Claim/$submit"], ["inquire", "Claim/$inquire"]]} />
        <div className="flex flex-wrap gap-1" style={{ marginTop: 8 }}>
          {Object.keys(set).map((r) => <button type="button" key={r} aria-pressed={r === key} onClick={() => setRes(r)} className="ac-press rounded-md font-medium" style={{ ...mono, fontSize: 11, padding: "4px 8px", color: r === key ? t.info : t.text2, backgroundColor: r === key ? t.infoBg : t.panel, border: `1px solid ${r === key ? t.info : t.border}` }}>{r}</button>)}
        </div>
      </div>
      <pre tabIndex={0} aria-label={`${key} JSON`} className="ac-scroll" style={{ ...code, margin: 0, height: 192, padding: "12px 16px", fontSize: 11, lineHeight: "16px", color: t.text, backgroundColor: t.sub, outlineOffset: -2, borderTop: `1px solid ${t.border}`, borderBottom: `1px solid ${t.border}` }}>{text}</pre>
      <p style={{ margin: 0, padding: "8px 16px 12px", fontSize: 12, lineHeight: "16px", color: t.text2 }}>
        Direct payer API adapter — swaps backend without changing UI.{op === "inquire" && !fhir.sent ? " A ClaimResponse appears after submission." : ""} Pharmacy-benefit drugs would route through NCPDP SCRIPT ePA; this payload models a medical-benefit payer.
      </p>
    </section>
  );
}

const CRIT_LOOK = {
  AUTO_FILLED: ["ok", CheckCircle2], ATTESTED: ["ok", ShieldCheck], MISSING_DOC: ["gap", AlertTriangle], NEEDS_CLINICAL_ATTESTATION: ["gap", Lock],
};

function LabActions() {
  const { t, s, requestLab, simulateReply, sendToPa, openDoc, busy } = useApp();
  const out = s.queue.find((q) => q.id === "OUT-201");
  const reply = s.queue.find((q) => q.id === "FAX-202");
  if (reply) {
    return (
      <div className="flex flex-col gap-2">
        <p style={{ margin: "0 0 4px", fontSize: 13, lineHeight: "20px", color: t.text2 }}>Clinic replied with HbA1c {fieldOf(reply, "value")}, collected {fieldOf(reply, "collected")}. Check the scan, then attach it.</p>
        <div className="flex flex-wrap gap-2">
          <Btn kind="primary" icon={Link2} disabled={busy} onClick={() => sendToPa("FAX-202")}>Attach to PA Workspace</Btn>
          <Btn icon={Eye} onClick={() => openDoc("FAX-202", 1)}>Open fax</Btn>
        </div>
      </div>
    );
  }
  if (out) {
    const ok = out.disposition === "DELIVERED";
    return (
      <div className="flex flex-col gap-2 items-start">
        <Status kind={ok ? "ok" : "info"} title={out.disposition}>{ok ? "Request delivered to the clinic" : "Sending the request"}</Status>
        {ok && <Btn kind="demo" icon={Play} disabled={busy} onClick={simulateReply} aria-label="Simulate Clinic Reply (HbA1c 8.1%)">Simulate Clinic Reply</Btn>}
      </div>
    );
  }
  return <Btn kind="primary" icon={Send} disabled={busy} onClick={requestLab} aria-label="Request Updated Lab via Outbound Fax" title="Sends a targeted outbound fax to the clinic">Request Updated Lab</Btn>;
}

/* Only the criterion that needs work starts open. The rest are one line until selected. */
function Criterion({ c, active }) {
  const { t, now, cs, flashCls, followEvidence, setModal } = useApp();
  const [pick, setPick] = useState(null);
  const open = pick === null ? active : pick;
  const [kind, Icon] = CRIT_LOOK[c.status];
  const age = c.lab ? daysOld(c.lab.date, now()) : null;
  const todo = !isDone(c);
  const mark = !todo || active ? tone(t, kind).color : t.muted;
  return (
    <li data-flash={`c:${c.id}`} className={flashCls(`c:${c.id}`)} style={{ borderTop: `1px solid ${t.border}` }}>
      <button type="button" aria-expanded={open} onClick={() => setPick(!open)} className="ac-row w-full flex items-center gap-3 text-left" style={{ padding: "14px 16px", outlineOffset: -2 }}>
        <Icon size={18} color={mark} aria-hidden="true" className="shrink-0" />
        <span className="flex-1 min-w-0 font-semibold" style={{ fontSize: 14, lineHeight: "20px", color: todo && !active ? t.text2 : t.text }}>{c.title}<span className="sr-only">, {human(c.status)}</span></span>
        <ChevronDown size={16} color={t.muted} className="shrink-0" aria-hidden="true" style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 200ms" }} />
      </button>
      {open && <div className="ac-fade" style={{ padding: "0 16px 18px 46px" }}>
        {c.lab && todo
          ? <p style={{ margin: "0 0 12px", fontSize: 13, lineHeight: "20px", color: t.text2 }}>The result on file is <b style={{ color: t.gap }}>{age} days old</b> ({c.lab.value}%, {c.lab.date}). The payer accepts {LAB_LIMIT} days or fewer.</p>
          : <p style={{ margin: "0 0 12px", fontSize: 13, lineHeight: "20px", color: t.text2 }}>{c.rule}</p>}
        {!todo && c.ev.length > 0 && <div className="flex flex-wrap items-center gap-2">{c.ev.map((e) => <Chip key={e.label} icon={e.type === "doc" ? FileText : Activity} onClick={() => followEvidence(e)} title="Show source">{e.label}</Chip>)}</div>}
        {c.id === "c3" && todo && <LabActions />}
        {c.id === "c4" && (cs.attestation
          ? <><p style={{ margin: "0 0 12px", fontSize: 13, lineHeight: "20px", color: t.text }}>“{cs.attestation.rationale}”<br /><span style={{ color: t.text2 }}>{`${PRESCRIBER.name}, ${isoDay(cs.attestation.at)} ${hhmm(cs.attestation.at)}`}</span></p><Btn small icon={Eye} onClick={() => setModal(true)}>View attestation</Btn></>
          : active ? <Btn kind="primary" icon={Stethoscope} onClick={() => setModal(true)}>Send to Prescriber</Btn>
          : <p style={{ margin: 0, fontSize: 13, lineHeight: "20px", color: t.text2 }}>Opens after the lab is attached.</p>)}
      </div>}
    </li>
  );
}

function PaFooter() {
  const { t, mode, cs, caseId, submitPa, act, busy } = useApp();
  const line = (text, c) => <p style={{ margin: "0 0 8px", fontSize: 12, lineHeight: "16px", color: c || t.text2 }}>{text}</p>;
  const move = (to, role, action) => act.send({ type: "MOVE", caseId, to, role, action });
  switch (cs.fsm) {
    case "READY_TO_SUBMIT":
      return <>{line("All 4 criteria satisfied. Ready to send.", t.ok)}<Btn full kind="primary" icon={busy ? Loader2 : Send} spin={busy} disabled={busy} onClick={submitPa}>{busy ? "Dispatching…" : mode === "p1" ? "Submit PA" : "Submit PA via Claim/$submit"}</Btn></>;
    case "SUBMITTED":
      return line("Submitted. Waiting for payer acknowledgement…");
    case "PENDING_PAYER":
      return <>{line("Simulate Payer Response")}<div className="grid grid-cols-2 gap-2">
        <Btn kind="demo" icon={Check} onClick={() => move("APPROVED", "FHIR Adapter", "Payer decision received")}>Approve PA</Btn>
        <Btn kind="danger" icon={X} onClick={() => move("DENIED", "FHIR Adapter", "Payer decision received")}>Deny + Appeal</Btn></div></>;
    case "APPROVED":
      return <p className="flex items-center gap-2 font-semibold" style={{ margin: 0, fontSize: 13, color: t.ok }}><CheckCircle2 size={16} className="shrink-0" />Approved. Authorization AUTH-DEMO-2207.</p>;
    case "DENIED":
      return <>{line(`Denied: ${cs.denial}.`, t.bad)}<Btn full kind="primary" icon={FileText} onClick={() => move("APPEAL", "Tech", "Appeal opened")}>Start Appeal</Btn></>;
    case "APPEAL":
      return <><p className="font-semibold" style={{ margin: "0 0 4px", fontSize: 13, color: t.gap }}>Appeal opened</p>{line("Packet carries the 120-day metformin history, the current HbA1c and the signed attestation. The prescriber adds the maximum-dose statement. Use Reset Demo to replay.")}</>;
    default:
      return null;
  }
}

export default function PaPanel({ width, narrow }) {
  const { t, pc, cs, ai, mode, paRef, fold, flashCls } = useApp();
  const done = cs.criteria.filter(isDone).length;
  const current = (cs.criteria.find((c) => !isDone(c)) || {}).id;
  const idle = cs.fsm === "DRAFT" || cs.fsm === "MISSING_DOCS";
  return (
    <div className="h-full flex flex-col" style={{ width, backgroundColor: t.panel }}>
      <PanelHead title="Prior Auth Workspace" sub={`${pc.name}, ${pc.order.brief}`}
        left={!narrow && <HeadBtn icon={ChevronRight} label="Collapse prior auth panel" onClick={() => fold("right")} />} />
      <div ref={paRef} className="ac-scroll flex-1 flex flex-col">
        <div className="shrink-0"><Progress fsm={cs.fsm} /></div>
        {ai && ai.where === "pa" && <div className="shrink-0" style={{ padding: "0 16px 16px" }}><AiStrip ai={ai} /></div>}
        {mode === "p2" && <div className="shrink-0" style={{ borderTop: `1px solid ${t.border}` }}><PhaseBanner /></div>}
        <section className="shrink-0" aria-label="Formulary criteria" style={{ borderBottom: `1px solid ${t.border}` }}>
          <div className="flex items-baseline justify-between" style={{ padding: "12px 16px" }}>
            <h3 className="font-semibold" style={{ fontSize: 13, color: t.text2 }}>Formulary criteria</h3>
            <span style={{ ...mono, fontSize: 12, color: t.text2 }}>{done} of 4 met</span>
          </div>
          <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>{cs.criteria.map((c) => <Criterion key={`${pc.id}-${c.id}-${c.id === current}-${c.status}`} c={c} active={c.id === current} />)}</ol>
        </section>
        {mode === "p1" && <div className="shrink-0"><PhaseBanner /></div>}
        <p className="shrink-0" style={{ margin: 0, padding: "8px 16px 16px", fontSize: 12, lineHeight: "18px", color: t.text2 }}>AuthCare matches administrative facts. It never makes a clinical decision or signs for a prescriber.</p>
      </div>
      {!idle && <footer data-flash="c:footer" className={`shrink-0 ${flashCls("c:footer")}`} style={{ padding: 16, borderTop: `1px solid ${t.border}` }}><PaFooter /></footer>}
    </div>
  );
}
