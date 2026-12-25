import { useEffect, useRef, useState } from "react";
import {
  Activity, AlertTriangle, Check, CheckCircle2, ChevronRight, Copy, Eye, FileText, Layers, Link2, Loader2, Lock,
  PenLine, Play, Send, ShieldCheck, Stethoscope, X,
} from "lucide-react";
import { mono, code } from "../theme.js";
import { useApp } from "../context.js";
import { isoDay, hhmm, daysOld } from "../lib/time.js";
import { LAB_LIMIT, CORR_MAYA, PRESCRIBER } from "../data/fixtures.js";
import { isDone, fieldOf } from "../state/reducer.js";
import { buildFhir } from "../lib/fhir.js";
import { bar, human, STEPS, STEP_LABEL, FSM_TONE } from "../lib/labels.js";
import { Chip, Btn, IconBtn, Segmented, AiStrip, BarTheme, Tile } from "./ui.jsx";

/* Right sidecar: PA workspace */

function Stepper({ fsm, compact }) {
  const { t } = useApp();
  const ended = !STEPS.includes(fsm);
  const cur = ended ? 5 : STEPS.indexOf(fsm);
  const endColor = fsm === "APPROVED" ? t.ok : fsm === "DENIED" ? t.bad : t.gap;
  return <>
    <ol className="grid grid-cols-6" aria-label="Prior authorization progress" style={{ margin: 0, padding: 0, listStyle: "none" }}>
      {STEPS.map((step, i) => {
        const past = i < cur;
        const here = i === cur;
        const c = here && ended ? endColor : past || here ? t.accent : t.strong;
        return (
          <li key={step} aria-current={here ? "step" : undefined} className="relative flex flex-col items-center text-center">
            {i > 0 && <span aria-hidden="true" className="absolute" style={{ height: 2, top: 9, right: "50%", width: "100%", backgroundColor: past || here ? t.accent : t.border, transition: "background-color 300ms" }} />}
            <span className="relative flex items-center justify-center rounded-full" style={{ zIndex: 1, width: 20, height: 20, border: `2px solid ${c}`, backgroundColor: past || (here && ended) ? c : t.panel, color: here && ended ? t.panel : t.accentInk, transition: "background-color 300ms, border-color 300ms" }}>
              {past || (here && fsm === "APPROVED") ? <Check size={12} strokeWidth={3} /> : here && ended ? <X size={12} strokeWidth={3} /> : here ? <span className="rounded-full" style={{ width: 8, height: 8, backgroundColor: t.accent }} /> : null}
            </span>
            <span className={compact ? "sr-only" : ""} style={{ marginTop: 4, padding: "0 4px", fontSize: 11, lineHeight: "13px", fontWeight: here ? 700 : 500, color: here ? (ended ? endColor : t.text) : t.text2 }}>{STEP_LABEL[here && ended ? fsm : step]}</span>
          </li>
        );
      })}
    </ol>
    {compact && <p className="text-center font-semibold" aria-hidden="true" style={{ margin: "8px 0 0", fontSize: 12, color: ended ? endColor : t.text }}>{`Step ${cur + 1} of 6: ${STEP_LABEL[fsm]}`}</p>}
  </>;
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
      <section key="p1" data-flash="c:mode" className={`ac-fade ${flashCls("c:mode")}`} style={{ padding: 16, backgroundColor: t.infoWash, borderBottom: `1px solid ${t.border}` }}>
        <div style={{ fontSize: 12, color: t.text2 }}>Pharmacy-initiated access key</div>
        <div className="flex items-center justify-between gap-2" style={{ marginTop: 4 }}>
          <span className="font-bold select-all" style={{ ...mono, fontSize: 18, letterSpacing: ".02em", color: t.accent }}>{pc.accessKey}</span>
          <CopyBtn text={pc.accessKey} label="Copy access key" />
        </div>
        <p style={{ margin: "8px 0 0", fontSize: 12, lineHeight: "16px", color: t.text2 }}>Wraps existing clearinghouse — zero tab-switching</p>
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
        <p style={{ margin: 0, fontSize: 12, lineHeight: "16px", color: t.text2 }}>Clinic replied with HbA1c {fieldOf(reply, "value")}, collected {fieldOf(reply, "collected")}. Check the scan, then attach it.</p>
        <div className="flex flex-wrap gap-2">
          <Btn small kind="primary" icon={Link2} disabled={busy} onClick={() => sendToPa("FAX-202")}>Attach to PA Workspace</Btn>
          <Btn small icon={Eye} onClick={() => openDoc("FAX-202", 1)}>Open fax</Btn>
        </div>
      </div>
    );
  }
  if (out) {
    const ok = out.disposition === "DELIVERED";
    return (
      <div className="flex flex-col gap-2 items-start">
        <div className="flex flex-wrap gap-1">
          <Chip kind={ok ? "ok" : "info"} icon={ok ? Check : Send} title={out.disposition}>{human(out.disposition)}</Chip>
          <Chip icon={Link2} code onClick={() => openDoc("OUT-201", 1)}>{CORR_MAYA}</Chip>
        </div>
        {ok && <Btn small kind="demo" icon={Play} disabled={busy} onClick={simulateReply} aria-label="Simulate Clinic Reply (HbA1c 8.1%)">Simulate Clinic Reply</Btn>}
      </div>
    );
  }
  return <Btn small kind="primary" icon={Send} disabled={busy} onClick={requestLab} aria-label="Request Updated Lab via Outbound Fax" title="Sends a targeted outbound fax to the clinic">Request Updated Lab</Btn>;
}

/* `next` washes the one criterion to work on now. */
function Criterion({ c, i, next }) {
  const { t, now, cs, flashCls, followEvidence, setModal } = useApp();
  const [kind, Icon] = CRIT_LOOK[c.status];
  const age = c.lab ? daysOld(c.lab.date, now()) : null;
  const open = !isDone(c);
  return (
    <li data-flash={`c:${c.id}`} className={flashCls(`c:${c.id}`)} style={{ borderBottom: `1px solid ${t.border}`, ...bar(t, kind), backgroundColor: next ? t.gapWash : undefined, padding: "12px 16px 12px 13px", transition: "border-color 300ms" }}>
      <div className="flex gap-3">
        <Tile kind={kind} icon={Icon} />
        <div className="flex-1 min-w-0">
          <div className="font-semibold" style={{ fontSize: 14, lineHeight: "20px", color: t.text }}>{`${i + 1}. ${c.title}`}</div>
          <p style={{ margin: "0px 0 8px", fontSize: 12, lineHeight: "16px", color: t.text2 }}>{c.rule}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Chip kind={kind} title={c.status}>{human(c.status)}</Chip>
            {c.ev.map((e) => <Chip key={e.label} kind="info" icon={e.type === "doc" ? FileText : Activity} onClick={() => followEvidence(e)} title="Show source">{e.label}</Chip>)}
          </div>
          {c.lab && open && <p style={{ margin: "8px 0", color: t.gap, fontSize: 12, lineHeight: "16px" }}><b>On file: {c.lab.value}% from {c.lab.date}.</b> {age} days old; payer accepts {LAB_LIMIT} or fewer.</p>}
          {c.id === "c3" && open && <LabActions />}
          {c.id === "c4" && <div style={{ marginTop: 12 }}>
            {cs.attestation && <p style={{ margin: "0 0 8px", fontSize: 12, lineHeight: "16px", color: t.text }}>“{cs.attestation.rationale}”<br /><span style={{ color: t.text2 }}>{`${PRESCRIBER.name}, ${isoDay(cs.attestation.at)} ${hhmm(cs.attestation.at)}`}</span></p>}
            <Btn small icon={cs.attestation ? Eye : PenLine} onClick={() => setModal(true)}>{cs.attestation ? "View attestation" : "Open Review & Attest"}</Btn>
          </div>}
        </div>
      </div>
    </li>
  );
}

function PaFooter() {
  const { t, mode, cs, caseId, submitPa, act, busy, setModal } = useApp();
  const gaps = cs.criteria.filter((c) => !isDone(c));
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
      return <>{line(`${gaps.length} open: ${gaps.map((g) => g.title).join("; ")}`, t.gap)}
        <div className="flex flex-wrap gap-2">
          <Btn icon={Lock} disabled style={{ flex: "1 1 auto" }}>Submit PA</Btn>
          {gaps.length === 1 && gaps[0].id === "c4" && <Btn kind="primary" icon={Stethoscope} style={{ flex: "1 1 auto" }} onClick={() => setModal(true)}>Send to Prescriber</Btn>}
        </div></>;
  }
}

function PaHeader({ narrow }) {
  const { t, pc, cs, fold } = useApp();
  return (
    <header className="shrink-0" style={{ padding: "12px 16px", backgroundColor: t.panel }}>
      <div className="flex items-center gap-2">
        {!narrow && <IconBtn icon={ChevronRight} label="Collapse prior auth panel" style={{ width: 28, height: 28 }} onClick={() => fold("right")} />}
        <h2 className="font-bold flex-1 truncate" style={{ fontSize: 15, color: t.text }}>Prior Auth Workspace</h2>
        <Chip kind={FSM_TONE[cs.fsm]} title={cs.fsm}>{human(cs.fsm)}</Chip>
      </div>
      <p style={{ margin: "8px 0 0", fontSize: 13, lineHeight: "20px", color: t.text2 }}><b style={{ color: t.text }}>{pc.name}</b>, {pc.order.brief}</p>
    </header>
  );
}

export default function PaPanel({ width, narrow }) {
  const { t, cs, ai, paRef, flashCls } = useApp();
  const done = cs.criteria.filter(isDone).length;
  const next = cs.criteria.find((c) => !isDone(c));
  return (
    <div className="h-full flex flex-col" style={{ width, backgroundColor: t.panel }}>
      <BarTheme><PaHeader narrow={narrow} /></BarTheme>
      <div ref={paRef} className="ac-scroll flex-1 flex flex-col">
        <div className="shrink-0" style={{ padding: "16px 12px", borderBottom: `1px solid ${t.border}` }}><Stepper fsm={cs.fsm} compact={width < 345} /></div>
        {ai && ai.where === "pa" && <div className="shrink-0" style={{ padding: "12px 16px", borderBottom: `1px solid ${t.border}` }}><AiStrip ai={ai} /></div>}
        <div className="shrink-0"><PhaseBanner /></div>
        <section className="shrink-0">
          <div className="flex items-baseline justify-between" style={{ padding: "16px 16px 8px", borderBottom: `1px solid ${t.border}` }}>
            <h3 className="font-semibold" style={{ fontSize: 14, color: t.text }}>Formulary criteria</h3>
            <span style={{ ...mono, fontSize: 12, color: t.text2 }}>{done} of 4 met</span>
          </div>
          <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>{cs.criteria.map((c, i) => <Criterion key={c.id} c={c} i={i} next={c === next} />)}</ol>
        </section>
        <p className="shrink-0" style={{ margin: 0, padding: 16, fontSize: 12, lineHeight: "16px", color: t.text2 }}>AuthCare matches administrative facts. It never makes a clinical decision or signs for a prescriber.</p>
      </div>
      <footer data-flash="c:footer" className={`shrink-0 ${flashCls("c:footer")}`} style={{ padding: 16, borderTop: `1px solid ${t.border}` }}><PaFooter /></footer>
    </div>
  );
}
