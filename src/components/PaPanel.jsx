import { useEffect, useRef, useState } from "react";
import {
  Activity, AlertTriangle, Check, CheckCircle2, ChevronDown, ChevronRight, ClipboardCheck, Copy, Eye, FileText, Loader2, Lock,
  Play, Plus, Send, ShieldCheck, Stethoscope, X,
} from "lucide-react";
import { code } from "../theme.js";
import { useApp } from "../context.js";
import { isoDay, niceDay } from "../lib/time.js";
import { PRESCRIBER, REPLIES } from "../data/fixtures.js";
import { TYPES, orderOf, requestsOf } from "../lib/records.js";
import { isDone, fieldOf } from "../state/reducer.js";
import { buildFhir } from "../lib/fhir.js";
import { human, STEPS, STEP_LABEL } from "../lib/labels.js";
import { AiStrip, Btn, Chip, PanelHead, Segmented, SideTheme, Status, Tile } from "./ui.jsx";

/* Right panel: prior authorization */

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
            <span className={compact ? "sr-only" : ""} style={{ marginTop: 4, padding: "0 4px", fontSize: 12, lineHeight: "15px", fontWeight: here ? 700 : 500, color: here ? (ended ? endColor : t.text) : t.text2 }}>{STEP_LABEL[here && ended ? fsm : step]}</span>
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

/* The two integration routes. Phase 1 works through a clearinghouse, phase 2 calls the insurer's FHIR API. */
function SendRoute() {
  const { t, mode, setMode, flashCls } = useApp();
  return (
    <section data-flash="c:mode" aria-label="How it is sent" className={`shrink-0 ${flashCls("c:mode")}`} style={{ padding: 16 }}>
      <h3 className="font-semibold" style={{ margin: "0 0 8px", fontSize: 14, color: t.text }}>How it is sent</h3>
      <Segmented full label="How it is sent" value={mode} onChange={setMode} options={[["p1", "Clearinghouse"], ["p2", "Direct to insurer"]]} />
      {mode === "p1" ? <AccessKey /> : <FhirPreview />}
    </section>
  );
}

function AccessKey() {
  const { t, req } = useApp();
  return <>
    <div className="ac-fade flex items-center justify-between gap-2" style={{ marginTop: 12 }}>
      <span style={{ fontSize: 12, lineHeight: "18px", color: t.text2 }}>Access key<br /><b className="font-semibold select-all" style={{ fontSize: 15, color: t.text }}>{req.accessKey}</b></span>
      <CopyBtn text={req.accessKey} label="Copy access key" />
    </div>
    <p style={{ margin: "8px 0 0", fontSize: 12, lineHeight: "18px", color: t.text2 }}>Goes through the service your pharmacy already uses.</p>
  </>;
}

function FhirPreview() {
  const { t, s, pc, coverage, req, cs } = useApp();
  const [op, setOp] = useState("submit");
  const [res, setRes] = useState("Claim");
  const fhir = buildFhir(pc, coverage, req, cs, s.records);
  const set = fhir[op];
  const key = set[res] ? res : Object.keys(set)[0];
  const text = JSON.stringify(set[key], null, 2);
  return (
    <div className="ac-fade" style={{ marginTop: 16 }}>
      <div className="flex items-center gap-2" style={{ marginBottom: 8 }}>
        <span className="font-semibold flex-1" style={{ fontSize: 13, color: t.text }}>Data the insurer receives</span>
        <CopyBtn text={text} label="Copy data" />
      </div>
      <Segmented full label="Request type" value={op} onChange={(v) => { setOp(v); setRes(v === "submit" ? "Claim" : "ClaimResponse"); }} options={[["submit", "Submit"], ["inquire", "Check status"]]} />
      <div className="flex flex-wrap gap-1" style={{ marginTop: 8 }}>
        {Object.keys(set).map((r) => <button type="button" key={r} aria-pressed={r === key} onClick={() => setRes(r)} className="ac-press rounded-md font-medium" style={{ fontSize: 12, padding: "4px 8px", color: r === key ? t.info : t.text2, backgroundColor: t.raised, border: `1px solid ${r === key ? t.info : t.border}` }}>{r}</button>)}
      </div>
      <pre tabIndex={0} aria-label={`${key} JSON`} className="ac-scroll" style={{ ...code, margin: "8px 0 0", height: 180, padding: 12, borderRadius: 8, fontSize: 11, lineHeight: "16px", color: t.text, backgroundColor: t.raised, border: `1px solid ${t.border}` }}>{text}</pre>
      <p style={{ margin: "8px 0 0", fontSize: 12, lineHeight: "18px", color: t.text2 }}>
        Uses the FHIR R4 Da Vinci PAS standard.{op === "inquire" && !fhir.sent ? " The insurer's answer appears after you submit." : ""} Pharmacy drugs would use NCPDP SCRIPT ePA. This example models a medical benefit.
      </p>
    </div>
  );
}

const CRIT_LOOK = {
  AUTO_FILLED: ["ok", CheckCircle2], ATTESTED: ["ok", ShieldCheck], MISSING_DOC: ["gap", AlertTriangle], NEEDS_CLINICAL_ATTESTATION: ["gap", Lock],
};

/* Asking the clinic for proof: send the fax, play the reply, then add it. */
function ClinicFax({ c }) {
  const { t, s, requestLab, simulateReply, sendToPa, openDoc, busy } = useApp();
  const out = s.queue.find((q) => q.id === c.fax);
  const reply = s.queue.find((q) => q.id === REPLIES[c.fax].item.id);
  if (reply) {
    return (
      <div className="flex flex-col gap-2">
        <p style={{ margin: 0, fontSize: 13, lineHeight: "20px", color: t.text2 }}>The clinic replied: {fieldOf(reply, "value") ? `${fieldOf(reply, "value")}, taken ${niceDay(fieldOf(reply, "collected"))}` : fieldOf(reply, "drugName")}. Check the fax, then add it.</p>
        <div className="flex flex-wrap gap-2">
          <Btn kind="primary" icon={Check} disabled={busy} onClick={() => sendToPa(reply.id)}>Add to request</Btn>
          <Btn icon={Eye} onClick={() => openDoc(reply.id, 1)}>View fax</Btn>
        </div>
      </div>
    );
  }
  if (!out) return <Btn kind="primary" icon={Send} disabled={busy} onClick={requestLab}>Fax the clinic for a new test</Btn>;
  const ok = out.disposition === "DELIVERED";
  return (
    <div className="flex flex-col gap-2 items-start">
      <Status kind={ok ? "ok" : "info"}>{ok ? "Request delivered to the clinic" : "Sending the request"}</Status>
      {ok && <div className="flex flex-wrap gap-2"><Btn kind="demo" icon={Play} disabled={busy} onClick={() => simulateReply(out.id)}>Play the clinic&apos;s reply</Btn><Btn icon={Eye} onClick={() => openDoc(out.id, 1)}>View fax</Btn></div>}
    </div>
  );
}

/* Proof can also be entered by hand. Saving the record updates the requirement. */
const NAMES = { hba1c: "HbA1c", rizatriptan: "Rizatriptan" };
function FixByHand({ link }) {
  const { req, openForm } = useApp();
  if (link.of === "med") return <Btn small icon={Plus} onClick={() => openForm("med", { id: req.med })}>Choose the condition</Btn>;
  const preset = link.type === "condition" ? { code: link.key } : link.type === "visit" ? {} : { name: NAMES[link.latest] || link.key || "" };
  return <Btn small icon={Plus} onClick={() => openForm(link.type, { preset })}>{link.type === "test" ? "Enter a result" : `Add ${TYPES[link.type].one.toLowerCase()}`}</Btn>;
}

/* The requirement to work on now is open. The rest are one line until selected. */
function Requirement({ c, next }) {
  const { t, req, cs, flashCls, followEvidence, setModal } = useApp();
  const [pick, setPick] = useState(null);
  const open = pick === null ? next : pick;
  const [kind, Icon] = CRIT_LOOK[c.status];
  const todo = !isDone(c);
  const p = { margin: "0 0 12px", fontSize: 13, lineHeight: "20px", color: t.text2 };
  return (
    <li data-flash={`c:${c.id}`} className={flashCls(`c:${c.id}`)} style={{ borderTop: `1px solid ${t.border}`, backgroundColor: next ? t.gapWash : undefined }}>
      <button type="button" aria-expanded={open} onClick={() => setPick(!open)} className="ac-row w-full flex items-center gap-3 text-left" style={{ padding: "12px 16px", outlineOffset: -2 }}>
        <Tile kind={todo && !next ? "done" : kind} icon={Icon} size={26} />
        <span className="flex-1 min-w-0 font-medium" style={{ fontSize: 14, lineHeight: "20px", color: t.text }}>{c.title}</span>
        <span className="shrink-0" style={{ fontSize: 12, color: todo ? t.gap : t.ok }}>{human(c.status)}</span>
        <ChevronDown size={16} color={t.muted} className="shrink-0" aria-hidden="true" style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 200ms" }} />
      </button>
      {open && <div className="ac-fade" style={{ padding: "0 16px 16px 54px" }}>
        <p style={p}>{(todo && c.why) || c.rule}</p>
        {c.ev.length > 0 && <div className="flex flex-wrap items-center gap-2">{c.ev.map((e) => <Chip key={e.label} kind="info" icon={e.type === "doc" ? FileText : Activity} onClick={() => followEvidence(e)} title="Open where this came from">{e.label}</Chip>)}</div>}
        {c.link && todo && <div className="flex flex-col items-start gap-2" style={{ marginTop: c.ev.length ? 12 : 0 }}>{c.fax && REPLIES[c.fax] && <ClinicFax c={c} />}{req.fsm === "MISSING_DOCS" && <FixByHand link={c.link} />}</div>}
        {c.id === "c4" && <>
          {cs.attestation && <p style={{ ...p, color: t.text }}>“{cs.attestation.rationale}”<br /><span style={{ color: t.text2 }}>{`${PRESCRIBER.name}, ${niceDay(isoDay(cs.attestation.at))}`}</span></p>}
          {cs.attestation ? <Btn small icon={Eye} onClick={() => setModal(true)}>View signature</Btn>
            : next ? <Btn kind="primary" icon={Stethoscope} onClick={() => setModal(true)}>Open for {PRESCRIBER.name.split(",")[0]}</Btn>
            : <p style={{ ...p, margin: 0 }}>Opens when everything above is done.</p>}
        </>}
      </div>}
    </li>
  );
}

function PaFooter() {
  const { t, req, cs, requestId, submitPa, act, busy } = useApp();
  const gaps = cs.criteria.filter((c) => !isDone(c));
  const line = (text, c) => <p style={{ margin: "0 0 8px", fontSize: 12, lineHeight: "18px", color: c || t.text2 }}>{text}</p>;
  const move = (to, role, action) => act.send({ type: "MOVE", caseId: requestId, to, role, action });
  switch (cs.fsm) {
    case "READY_TO_SUBMIT":
      return <>{line("All 4 requirements are met.", t.ok)}<Btn full kind="primary" icon={busy ? Loader2 : Send} spin={busy} disabled={busy} onClick={submitPa}>{busy ? "Sending…" : "Submit to insurer"}</Btn></>;
    case "SUBMITTED":
      return line("Sent. Waiting for the insurer to receive it…");
    case "PENDING_PAYER":
      return <>{line("In this demo, you decide for the insurer.")}<div className="grid grid-cols-2 gap-2">
        <Btn kind="demo" icon={Check} onClick={() => move("APPROVED", "FHIR Adapter", "Insurer's decision received")}>Approve</Btn>
        <Btn kind="danger" icon={X} onClick={() => move("DENIED", "FHIR Adapter", "Insurer's decision received")}>Deny</Btn></div></>;
    case "APPROVED":
      return <p className="flex items-center gap-2 font-semibold" style={{ margin: 0, fontSize: 13, color: t.ok }}><CheckCircle2 size={16} className="shrink-0" />Approved. Reference {req.ref}.</p>;
    case "DENIED":
      return <>{line(`Denied: ${cs.denied}.`, t.bad)}<Btn full kind="primary" icon={FileText} onClick={() => move("APPEAL", "Tech", "Appeal started")}>Start appeal</Btn></>;
    case "APPEAL":
      return <><p className="font-semibold" style={{ margin: "0 0 4px", fontSize: 13, color: t.gap }}>Appeal started</p>{line(req.appeal)}<Btn full kind="demo" icon={Check} onClick={() => move("APPROVED", "FHIR Adapter", "Appeal approved")}>Play the insurer: approve the appeal</Btn></>;
    default:
      return <>{line(`${gaps.length} ${gaps.length === 1 ? "requirement" : "requirements"} left before you can submit.`)}<Btn full icon={Lock} disabled>Submit to insurer</Btn></>;
  }
}

/* Nothing to show yet: no patient is open, or the patient needs no approval. */
function Empty() {
  const { t, pc } = useApp();
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center" style={{ padding: 32 }}>
      <Tile kind="info" icon={ClipboardCheck} size={44} />
      <p className="font-semibold" style={{ margin: "16px 0 4px", fontSize: 15 }}>{pc ? "No prior authorizations" : "Open a patient"}</p>
      <p style={{ margin: 0, maxWidth: 260, fontSize: 13, lineHeight: "20px", color: t.text2 }}>{pc ? `None of ${pc.name.split(" ")[0]}'s medications need approval yet. Open a medication to start a request.` : "Their prior authorizations will show here, one for each medication that needs approval."}</p>
    </div>
  );
}

/* One tab for each of the open patient's medications that needs approval. */
function RequestTabs() {
  const { s, pc, requestId, openRequest } = useApp();
  const mine = requestsOf(s.cases, pc.id);
  if (mine.length < 2) return null;
  return <div className="shrink-0" style={{ padding: "12px 16px 0" }}><Segmented full label={`Prior authorizations for ${pc.name}`} value={requestId} onChange={openRequest} options={mine.map((r) => [r.id, orderOf(s.records, r).short, STEP_LABEL[s.cases[r.id].fsm]])} /></div>;
}

function Request({ width }) {
  const { t, pc, coverage, req, cs, openRecord, ai, requestId, paRef, flashCls } = useApp();
  const done = cs.criteria.filter(isDone).length;
  const next = cs.criteria.find((c) => !isDone(c));
  return <>
    <RequestTabs />
    <div ref={paRef} className="ac-scroll flex-1 flex flex-col">
      <div className="shrink-0" style={{ padding: "16px 16px 0" }}>
        <h3><button type="button" title="Open this medication" onClick={() => openRecord(req.med)} className="inline-flex items-center gap-1 font-semibold text-left" style={{ fontSize: 16, lineHeight: "22px", letterSpacing: "-.01em", color: t.text }}>{req.order.brief}<ChevronRight size={16} className="shrink-0" aria-hidden="true" /></button></h3>
        <p style={{ margin: "2px 0 0", fontSize: 13, lineHeight: "20px", color: t.text2 }}>For <button type="button" onClick={() => openRecord(pc.id)} className="font-medium underline" style={{ color: t.accent }}>{pc.name}</button>, {coverage ? <button type="button" onClick={() => openRecord(coverage.id)} className="font-medium underline text-left" style={{ color: t.accent }}>{coverage.name}</button> : "no insurance on file"}</p>
      </div>
      <div className="shrink-0" style={{ padding: "20px 8px" }}><Stepper fsm={cs.fsm} compact={width < 375} /></div>
      {ai && ai.where === "pa" && ai.requestId === requestId && <div className="shrink-0" style={{ padding: "0 16px 16px" }}><AiStrip ai={ai} /></div>}
      <section className="shrink-0" aria-label="What the insurer needs" style={{ borderBottom: `1px solid ${t.border}` }}>
        <div className="flex items-baseline justify-between" style={{ padding: "4px 16px 12px" }}>
          <h3 className="font-semibold" style={{ fontSize: 14, color: t.text }}>What the insurer needs</h3>
          <span style={{ fontSize: 12, color: t.text2 }}>{done} of 4 done</span>
        </div>
        <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>{cs.criteria.map((c) => <Requirement key={`${requestId}-${c.id}-${c.status}-${c === next}`} c={c} next={c === next} />)}</ol>
      </section>
      <SendRoute />
      <p className="shrink-0" style={{ margin: 0, padding: "0 16px 16px", fontSize: 12, lineHeight: "18px", color: t.text2 }}>AuthCare gathers the paperwork. It never makes a clinical decision or signs for a prescriber.</p>
    </div>
    <footer data-flash="c:footer" className={`shrink-0 ${flashCls("c:footer")}`} style={{ padding: "12px 16px 16px", borderTop: `1px solid ${t.border}` }}><PaFooter /></footer>
  </>;
}

function PriorAuth({ width }) {
  const { t, cs } = useApp();
  return (
    <div className="h-full flex flex-col" style={{ width, backgroundColor: t.panel }}>
      <PanelHead icon={ClipboardCheck} title="Prior authorization" />
      {cs ? <Request width={width} /> : <Empty />}
    </div>
  );
}

export default function PaPanel(props) {
  return <SideTheme side="right"><PriorAuth {...props} /></SideTheme>;
}
