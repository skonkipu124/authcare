import { useEffect, useRef, useState } from "react";
import {
  Activity, AlertTriangle, Check, CheckCircle2, ChevronDown, ChevronRight, ClipboardCheck, Copy, FileText, Loader2, Lock,
  Paperclip, Plus, Printer, Send, ShieldCheck, X,
} from "lucide-react";
import { code } from "../theme.js";
import { useApp } from "../context.js";
import { clockTime, isoDay, niceDay, niceWhen } from "../lib/time.js";
import { ME, REPLIES } from "../data/fixtures.js";
import { TYPES, orderOf, requestsOf } from "../lib/records.js";
import { authOf, followUps, infoRequest, needsReminder, plannedFor, renewalDue, LEVELS, ownedBy, requestStatus, worklist } from "../lib/worklist.js";
import { isRejected, providerOf } from "../lib/appeal.js";
import { isDone, fieldOf, metCount } from "../state/reducer.js";
import { buildFhir } from "../lib/fhir.js";
import { human, STEPS, STEP_LABEL } from "../lib/labels.js";
import Appeal, { Denial } from "./Appeal.jsx";
import OwnerFilter from "./OwnerFilter.jsx";
import FollowUp from "./FollowUp.jsx";
import { AiStrip, Btn, Chip, LevelBar, PanelHead, Segmented, SideTheme, Status, Tile } from "./ui.jsx";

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
            <span className={compact ? "sr-only" : ""} style={{ marginTop: 4, padding: "0 2px", fontSize: 12, lineHeight: "16px", fontWeight: here ? 700 : 500, color: here ? (ended ? endColor : t.text) : t.text2 }}>{STEP_LABEL[here && ended ? fsm : step]}</span>
          </li>
        );
      })}
    </ol>
    {compact && <p className="text-center font-semibold" aria-hidden="true" style={{ margin: "8px 0 0", fontSize: 13, color: ended ? endColor : t.text }}>{`Step ${cur + 1} of 6: ${STEP_LABEL[fsm]}`}</p>}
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

/* The two integration routes. Phase 1 works through an electronic prior authorization (ePA) portal, phase 2 calls the payer's FHIR API. */
function SendRoute() {
  const { t, cs, requestId, act, mode, setMode, flashCls } = useApp();
  const open = ["DRAFT", "MISSING_DOCS", "READY_TO_SUBMIT"].includes(cs.fsm);
  return (
    <section data-flash="c:mode" aria-label="Submission method" className={`shrink-0 ${flashCls("c:mode")}`} style={{ padding: 16 }}>
      <h3 className="font-semibold" style={{ margin: "0 0 8px", fontSize: 14, color: t.text }}>Review type</h3>
      {open
        ? <Segmented full label="Review type" value={cs.priority} onChange={(to) => act.send({ type: "PRIORITY", caseId: requestId, to })} options={[["standard", "Standard"], ["expedited", "Expedited"]]} />
        : <p style={{ margin: 0, fontSize: 14, lineHeight: "20px", color: t.text2 }}>{cs.priority === "expedited" ? "Expedited" : "Standard"}</p>}
      <h3 className="font-semibold" style={{ margin: "16px 0 8px", fontSize: 14, color: t.text }}>Submission method</h3>
      <Segmented full label="Submission method" value={mode} onChange={setMode} options={[["p1", "ePA portal"], ["p2", "Direct to payer"]]} />
      {mode === "p1" ? <AccessKey /> : <FhirPreview />}
    </section>
  );
}

function AccessKey() {
  const { t, req } = useApp();
  return <>
    <div className="ac-fade flex items-center justify-between gap-2" style={{ marginTop: 12 }}>
      <span style={{ fontSize: 13, lineHeight: "18px", color: t.text2 }}>Request key<br /><b className="font-semibold select-all" style={{ fontSize: 14, color: t.text }}>{req.accessKey}</b></span>
      <CopyBtn text={req.accessKey} label="Copy request key" />
    </div>
    <p style={{ margin: "8px 0 0", fontSize: 13, lineHeight: "18px", color: t.text2 }}>Submitted through your existing ePA portal.</p>
  </>;
}

function FhirPreview() {
  const { t, s, pc, coverage, req, cs } = useApp();
  const [op, setOp] = useState("submit");
  const [res, setRes] = useState("Claim");
  const service = req.service && !/^[A-Z]/i.test(req.order.cpt);
  const fhir = buildFhir(pc, coverage, req, cs, s.records);
  const set = fhir[op];
  const key = set[res] ? res : Object.keys(set)[0];
  const text = JSON.stringify(set[key], null, 2);
  return (
    <div className="ac-fade" style={{ marginTop: 16 }}>
      <div className="flex items-center gap-2" style={{ marginBottom: 8 }}>
        <span className="font-semibold flex-1" style={{ fontSize: 14, color: t.text }}>FHIR payload</span>
        <CopyBtn text={text} label="Copy JSON" />
      </div>
      <Segmented full label="Request type" value={op} onChange={(v) => { setOp(v); setRes(v === "submit" ? "Claim" : "ClaimResponse"); }} options={[["submit", "Submit"], ["inquire", "Check status"]]} />
      <div className="flex flex-wrap gap-1" style={{ marginTop: 8 }}>
        {Object.keys(set).map((r) => <button type="button" key={r} aria-pressed={r === key} onClick={() => setRes(r)} className="ac-press rounded-md font-medium" style={{ fontSize: 13, padding: "4px 8px", color: r === key ? t.info : t.text2, backgroundColor: t.raised, border: `1px solid ${r === key ? t.info : t.border}` }}>{r}</button>)}
      </div>
      <pre tabIndex={0} aria-label={`${key} JSON`} className="ac-scroll" style={{ ...code, margin: "8px 0 0", height: 180, padding: 12, borderRadius: 8, fontSize: 12, lineHeight: "16px", color: t.text, backgroundColor: t.raised, border: `1px solid ${t.border}` }}>{text}</pre>
      <p style={{ margin: "8px 0 0", fontSize: 13, lineHeight: "18px", color: t.text2 }}>
        FHIR R4, Da Vinci PAS.{op === "inquire" && !fhir.sent ? " The payer response appears after submission." : ""} {service ? "The federal rule behind this connection covers scans, procedures and other services." : "The federal rule behind this connection does not cover drugs yet, so the ePA portal is the usual route for this one."}
      </p>
    </div>
  );
}

const CRIT_LOOK = {
  AUTO_FILLED: ["ok", CheckCircle2], ATTESTED: ["ok", ShieldCheck], MISSING_DOC: ["gap", AlertTriangle], NEEDS_CLINICAL_ATTESTATION: ["gap", Lock], REJECTED: ["bad", X],
};

/* Asking an outside office for proof. The fax itself is sent, answered and attached in Faxes. */
function ProofFax({ c }) {
  const { t, s, requestLab, sendToPa, goToFax, compareFax, busy, comparing } = useApp();
  const out = s.queue.find((q) => q.id === c.fax);
  const reply = s.queue.find((q) => q.id === REPLIES[c.fax].item.id);
  if (reply) {
    return (
      <div className="flex flex-col gap-2">
        <p style={{ margin: 0, fontSize: 14, lineHeight: "20px", color: t.text2 }}>Reply received: {fieldOf(reply, "value") ? `${fieldOf(reply, "value")}, collected ${niceDay(fieldOf(reply, "collected"))}` : fieldOf(reply, "drugName")}.{comparing && " Check it against the fax, then attach it there."}</p>
        {!comparing && <div className="flex flex-wrap gap-2">
          <Btn kind="primary" icon={Paperclip} disabled={busy} onClick={() => sendToPa(reply.id)}>Attach reply</Btn>
          <Btn onClick={() => compareFax(reply)}>Compare in Faxes</Btn>
        </div>}
      </div>
    );
  }
  if (!out) return <Btn kind="primary" icon={Send} disabled={busy} onClick={requestLab}>Request HbA1c from lab</Btn>;
  const ok = out.disposition === "DELIVERED";
  return (
    <div className="flex flex-col gap-2 items-start">
      <Status kind={ok ? "ok" : "info"}>{ok ? "Request delivered, awaiting reply" : "Sending the request"}</Status>
      <Btn kind="primary" icon={Printer} onClick={() => goToFax(out.id)}>Open request in Faxes</Btn>
    </div>
  );
}

/* Proof can also be entered by hand. Saving the record updates the requirement. */
const NAMES = { hba1c: "HbA1c", rizatriptan: "Rizatriptan" };
function FixByHand({ link }) {
  const { req, openForm } = useApp();
  if (link.of === "med") return <Btn small icon={Plus} onClick={() => openForm(req.service ? "service" : "med", { id: req.med })}>Select indication</Btn>;
  const preset = link.type === "condition" ? { code: link.key } : link.type === "visit" ? {} : { name: NAMES[link.latest] || link.key || "" };
  return <Btn small icon={Plus} onClick={() => openForm(link.type, { preset })}>{link.type === "test" ? "Enter result" : `Add ${TYPES[link.type].one.toLowerCase()}`}</Btn>;
}

/* The requirement to work on now is open. The rest are one line until selected. */
function Requirement({ c, next }) {
  const { t, now, req, cs, requestId, attached, flashCls, followEvidence, act, setView, comparing } = useApp();
  const [pick, setPick] = useState(null);
  const fresh = !!attached && attached.request === requestId && attached.criteria.includes(c.id);
  const open = pick === null ? next || fresh : pick;
  const no = isRejected(cs, c);
  const status = no ? "REJECTED" : c.status;
  const [kind, Icon] = CRIT_LOOK[status];
  const todo = !isDone(c);
  const who = providerOf(cs);
  const p = { margin: "0 0 12px", fontSize: 14, lineHeight: "20px", color: t.text2 };
  return (
    <li data-flash={`c:${c.id}`} className={flashCls(`c:${c.id}`)} style={{ borderTop: `1px solid ${t.border}`, backgroundColor: next || open ? t.gapWash : undefined }}>
      <button type="button" aria-expanded={open} onClick={() => setPick(!open)} className="ac-row w-full flex items-center gap-3 text-left" style={{ padding: "8px 16px", outlineOffset: -2 }}>
        <Tile kind={todo && !next ? "done" : kind} icon={Icon} size={20} />
        <span className="flex-1 min-w-0 font-medium" style={{ fontSize: 14, lineHeight: "20px", color: t.text }}>{c.title}</span>
        <span className="shrink-0" style={{ fontSize: 13, color: no ? t.bad : todo ? t.gap : t.ok }}>{no && c.added ? "New from payer" : human(status)}</span>
        <ChevronDown size={16} color={t.muted} className="shrink-0" aria-hidden="true" style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 200ms" }} />
      </button>
      {open && <div className="ac-fade" style={{ padding: "0 16px 12px 48px" }}>
        <p style={p}>{no ? <>Payer: {cs.denied}.<br />{c.added ? "Added with the denial" : "Criterion"}: {c.rule}.<br />{c.ev.length > 0 && (c.added ? "On file now:" : "Sent with the request:")}</> : (todo && c.why) || c.rule}</p>
        {c.ev.length > 0 && <div className="flex flex-wrap items-center gap-2">{c.ev.map((e) => <Chip key={e.label} kind="info" icon={e.type === "doc" ? FileText : Activity} onClick={() => followEvidence(e)} title="Open where this came from">{e.label}</Chip>)}</div>}
        {c.link && todo && <div className="flex flex-col items-start gap-2" style={{ marginTop: c.ev.length ? 12 : 0 }}>{c.fax && REPLIES[c.fax] && <ProofFax c={c} />}{req.fsm === "MISSING_DOCS" && !comparing && <FixByHand link={c.link} />}</div>}
        {c.id === "c4" && <>
          {cs.attestation && <p style={{ ...p, color: t.text }}>“{cs.attestation.rationale}”<br /><span style={{ color: t.text2 }}>{`${who.name}, ${niceDay(isoDay(cs.attestation.at))}`}</span></p>}
          {cs.returned && <p style={{ ...p, color: t.gap }}>Returned by {who.short}: {cs.returned.reason}</p>}
          {cs.attestation ? null
            : cs.toSign ? <div className="flex flex-col items-start gap-2"><Status kind="plain">{`With ${who.short} since ${niceWhen(cs.toSign, now())}`}</Status><Btn kind="demo" onClick={() => setView("provider")}>Open provider view (demo)</Btn></div>
            : next ? <Btn kind="primary" icon={Send} onClick={() => act.sendToSign(requestId)}>Send to {who.short}</Btn>
            : <p style={{ ...p, margin: 0 }}>Available when the criteria above are met.</p>}
        </>}
      </div>}
    </li>
  );
}

function PaFooter() {
  const { t, s, now, req, cs, requestId, submitPa, goToFax, act, setView, busy } = useApp();
  const who = providerOf(cs).short;
  const gaps = cs.criteria.filter((c) => !isDone(c));
  const line = (text, c) => <p style={{ margin: "0 0 8px", fontSize: 13, lineHeight: "18px", color: c || t.text2 }}>{text}</p>;
  const move = (to, role, action) => act.send({ type: "MOVE", caseId: requestId, to, role, action });
  switch (cs.fsm) {
    case "READY_TO_SUBMIT":
      return <>{line("All 4 criteria met.", t.ok)}<Btn full kind="primary" icon={busy ? Loader2 : Send} spin={busy} disabled={busy} onClick={submitPa}>{busy ? "Sending…" : "Submit to payer"}</Btn></>;
    case "SUBMITTED":
      return line("Submitted. Waiting for payer receipt…");
    case "PENDING_PAYER": {
      const ask = infoRequest(s, requestId);
      return <>
        {ask && <div style={{ marginBottom: 12 }}>{line(`The payer needs more information by ${clockTime(ask.deadline)} today.`, t.gap)}<Btn full kind="primary" icon={Printer} onClick={() => goToFax(ask.id)}>Respond in Faxes</Btn></div>}
        {line("Demo: simulate the payer determination.")}<div className="grid grid-cols-2 gap-2">
          <Btn kind="demo" icon={Check} onClick={() => move("APPROVED", "FHIR Adapter", "Payer determination received")}>Approve</Btn>
          <Btn kind="danger" icon={X} onClick={() => move("DENIED", "FHIR Adapter", "Payer determination received")}>Deny</Btn></div></>;
    }
    case "APPROVED": {
      const steps = followUps(cs);
      const next = steps.find((f) => !f.at);
      const due = renewalDue(cs, now());
      return <>
        <p className="flex items-center gap-2 font-semibold" style={{ margin: "0 0 8px", fontSize: 14, color: t.ok }}><CheckCircle2 size={16} className="shrink-0" />{next ? "Approved. Close the request:" : "Approved and closed"}</p>
        <div className="grid grid-cols-2 gap-2">{steps.map((f) => (f.at
          ? <Status key={f.who} kind="ok">{f.done} {niceDay(isoDay(f.at)).split(",")[0]}</Status>
          : <Btn key={f.who} kind={f === next ? "primary" : "secondary"} onClick={() => act.notify(requestId, f.who)}>{f.label}</Btn>))}</div>
        {!next && !req.service && <div style={{ marginTop: 12 }}>{due && line(`This approval ends in ${authOf(cs, now()).left} days.`, t.gap)}<Btn full kind={due ? "primary" : "secondary"} onClick={() => act.renew(requestId)}>Start renewal</Btn></div>}
      </>;
    }
    case "DENIED":
      return <>
        {cs.final ? <>
          {line("The appeal was turned down. The patient can ask for an independent external review.")}
          {cs.told.patient ? <Status kind="ok">Patient told {niceDay(isoDay(cs.told.patient)).split(",")[0]}</Status> : <Btn full kind="primary" onClick={() => act.notify(requestId, "patient")}>Tell patient about external review</Btn>}
        </> : cs.appeal ? <>
          {cs.appeal.signed ? <Btn full kind="primary" icon={Send} onClick={() => act.sendAppeal(requestId)}>Send appeal to payer</Btn>
            : cs.appeal.toSign ? <>{line(`The letter is with ${who} for signature.`)}<Btn full kind="demo" onClick={() => setView("provider")}>Open provider view (demo)</Btn></>
            : <>{!cs.appeal.enc.length && line("Choose at least one record to enclose.", t.gap)}<Btn full kind="primary" icon={Send} disabled={!cs.appeal.enc.length || !cs.appeal.letter.trim()} onClick={() => act.sendToSign(requestId)}>Send to {who} to sign</Btn></>}
        </> : cs.p2p === "REQUESTED" ? <>
          {line("Peer-to-peer requested: the provider speaks with the payer's reviewer. Demo: simulate the outcome.")}
          <div className="grid grid-cols-2 gap-2"><Btn kind="demo" icon={Check} onClick={() => move("APPROVED", "FHIR Adapter", "Denial overturned after peer-to-peer")}>Overturned</Btn><Btn kind="danger" icon={X} onClick={() => act.send({ type: "P2P", caseId: requestId, upheld: true })}>Upheld</Btn></div>
        </> : <>
          {cs.p2p === "UPHELD" && line("The denial was upheld after the peer-to-peer.")}
          <div className="flex flex-wrap gap-2">{!cs.p2p && <Btn onClick={() => act.send({ type: "P2P", caseId: requestId })} style={{ flex: "1 1 150px" }}>Request peer-to-peer</Btn>}<Btn kind="primary" icon={FileText} onClick={() => act.startAppeal(requestId)} style={{ flex: "1 1 120px" }}>Start appeal</Btn></div>
        </>}
      </>;
    case "APPEAL":
      return <>{line("Demo: simulate the appeal decision.")}<div className="grid grid-cols-2 gap-2">
        <Btn kind="demo" icon={Check} onClick={() => move("APPROVED", "FHIR Adapter", "Denial overturned on appeal")}>Overturned</Btn>
        <Btn kind="danger" icon={X} onClick={() => move("DENIED", "FHIR Adapter", "Denial upheld on appeal")}>Upheld</Btn></div></>;
    default:
      if (gaps.length === 1 && gaps[0].id === "c4") return cs.toSign ? <>{line(`Waiting for ${who} to sign. You can submit after that.`)}{needsReminder(s, cs, now()) ? <Btn full kind="primary" icon={Send} onClick={() => act.remind(requestId)}>Remind {who}</Btn> : cs.reminded && <Status kind="plain">Reminder sent {niceDay(isoDay(cs.reminded))}</Status>}</> : <>{line("The other 3 criteria are met.", t.ok)}<Btn full kind="primary" icon={Send} onClick={() => act.sendToSign(requestId)}>Send to {who} to sign</Btn></>;
      return <>{line(`${gaps.length} ${gaps.length === 1 ? "criterion" : "criteria"} not met. Cannot submit yet.`)}<Btn full icon={Lock} disabled>Submit to payer</Btn></>;
  }
}

/* The approval in force. It stays in view while a renewal is prepared. */
function Approval() {
  const { t, now, cs, req } = useApp();
  const auth = authOf(cs, now());
  if (!auth) return null;
  const rows = [["Authorization no.", auth.number], ["Valid", `${niceDay(auth.from)} to ${niceDay(auth.to)}`], req.service ? ["Location", req.order.sig.split(", ")[1] || "Not specified"] : ["Quantity", req.order.qty]];
  return (
    <section aria-label="Authorization" className="shrink-0" style={{ margin: "0 16px 16px", padding: 12, borderRadius: 6, border: `1px solid ${t.border}`, backgroundColor: t.raised }}>
      <h3 className="font-semibold" style={{ margin: "0 0 4px", fontSize: 14, color: t.text }}>{cs.fsm === "APPROVED" ? "Authorization" : "Current authorization"}</h3>
      <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "auto minmax(0, 1fr)", columnGap: 16, rowGap: 2, fontSize: 14, lineHeight: "20px" }}>{rows.map(([k, v]) => [<dt key={k} style={{ color: t.text2 }}>{k}</dt>, <dd key={`${k}v`} style={{ margin: 0, color: t.text }}>{v}</dd>])}</dl>
    </section>
  );
}

/* With no patient open, every patient's requests in order of priority. A row opens the patient on that request. */
function Worklist() {
  const { t, s, now, openRequest, owner } = useApp();
  const at = now();
  const all = worklist(ownedBy(s, owner), at);
  return (
    <div className="ac-scroll ac-fade flex-1">
      {!all.length && <p style={{ margin: 0, padding: 16, fontSize: 14, color: t.text2 }}>No requests for this owner.</p>}
      {LEVELS.map(([k, label, kind]) => {
        const rows = all.filter((w) => w.level === k);
        return rows.length > 0 && (
          <section key={k} aria-label={label} style={{ borderBottom: `1px solid ${t.border}` }}>
            <h3 className="font-semibold" style={{ padding: "12px 16px 6px", fontSize: 14, color: t.text }}>{label} <span className="font-medium" style={{ fontSize: 14, color: t.text2 }}>{rows.length}</span></h3>
            <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>{rows.map(({ cs, text, how, level }) => (
              <li key={cs.id} style={{ borderTop: `1px solid ${t.border}`, backgroundColor: k !== "wait" && k !== "done" ? t.raised : undefined }}>
                <button type="button" onClick={() => openRequest(cs.id)} className="ac-row w-full flex items-center gap-3 text-left" style={{ padding: "8px 16px 8px 20px", outlineOffset: -2, fontSize: 14, lineHeight: "20px" }}>
                  <LevelBar kind={kind} />
                  <span className="flex-1 min-w-0">
                    <span className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="font-semibold" style={{ fontSize: 14, color: t.text }}>{s.records[cs.patient].name}</span><Status kind={kind}>{requestStatus(s, cs, at)[1]}</Status></span>
                    <span className="block" style={{ color: t.text2 }}>{orderOf(s.records, cs).brief}{cs.priority === "expedited" && ", expedited"}, {cs.owner === ME ? "yours" : cs.owner}</span>
                    {level !== "done" && plannedFor(s, cs, at) && <span className="block font-medium" style={{ color: t.text }}>{plannedFor(s, cs, at).text}</span>}
                    <span className="block font-semibold" style={{ marginTop: 2, color: t.text }}>{text}</span>
                    <span className="block" style={{ fontSize: 13, lineHeight: "18px", color: t.text2 }}>{how}</span>
                  </span>
                  <ChevronRight size={15} color={t.muted} aria-hidden="true" className="shrink-0" />
                </button>
              </li>
            ))}</ul>
          </section>
        );
      })}
    </div>
  );
}

/* The open patient needs no approval. */
function Empty() {
  const { t } = useApp();
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center" style={{ padding: 32 }}>
      <Tile kind="info" icon={ClipboardCheck} size={44} />
      <p className="font-semibold" style={{ margin: "16px 0 4px", fontSize: 14 }}>No prior authorizations</p>
      <p style={{ margin: 0, maxWidth: 260, fontSize: 14, lineHeight: "20px", color: t.text2 }}>Open a medication or order to start one.</p>
    </div>
  );
}

/* One tab for each of the open patient's orders that needs prior authorization. */
function RequestTabs() {
  const { s, pc, requestId, openRequest } = useApp();
  const mine = requestsOf(s.cases, pc.id);
  if (mine.length < 2) return null;
  return <div className="shrink-0" style={{ padding: "12px 16px 0" }}><Segmented full label={`Prior authorizations for ${pc.name}`} value={requestId} onChange={openRequest} options={mine.map((r) => [r.id, orderOf(s.records, r).short, STEP_LABEL[s.cases[r.id].fsm]])} /></div>;
}

function Request({ width }) {
  const { t, pc, coverage, req, cs, openRecord, ai, requestId, paRef, flashCls } = useApp();
  const done = metCount(cs);
  const next = cs.criteria.find((c) => !isDone(c) || isRejected(cs, c));
  return <>
    <RequestTabs />
    <div ref={paRef} className="ac-scroll flex-1 flex flex-col">
      <div className="shrink-0" style={{ padding: "12px 16px 0" }}>
        <h3><button type="button" title="Open this order" onClick={() => openRecord(req.med)} className="inline-flex items-center gap-1 font-semibold text-left" style={{ fontSize: 15, lineHeight: "20px", letterSpacing: "-.01em", color: t.text }}>{req.order.brief}<ChevronRight size={16} className="shrink-0" aria-hidden="true" /></button></h3>
        <p style={{ margin: "2px 0 0", fontSize: 14, lineHeight: "20px", color: t.text2 }}>For <button type="button" onClick={() => openRecord(pc.id)} className="font-medium underline" style={{ color: t.accent }}>{pc.name}</button>, {coverage ? <button type="button" onClick={() => openRecord(coverage.id)} className="font-medium underline text-left" style={{ color: t.accent }}>{coverage.name}</button> : "no insurance on file"}</p>
      </div>
      <div className="shrink-0" style={{ padding: "14px 8px" }}><Stepper fsm={cs.fsm} compact={width < 375} /></div>
      {ai && ai.where === "pa" && ai.requestId === requestId && <div className="shrink-0" style={{ padding: "0 16px 16px" }}><AiStrip ai={ai} /></div>}
      <Approval />
      <Denial />
      <Appeal key={requestId} />
      <section className="shrink-0" aria-label="Payer criteria" style={{ borderBottom: `1px solid ${t.border}` }}>
        <div className="flex items-baseline justify-between" style={{ padding: "2px 16px 8px" }}>
          <h3 className="font-semibold" style={{ fontSize: 14, color: t.text }}>Payer criteria</h3>
          <span style={{ fontSize: 13, color: t.text2 }}>{done} of {cs.criteria.length} {cs.fsm === "DENIED" || cs.fsm === "APPEAL" ? "accepted" : "met"}</span>
        </div>
        <ol style={{ margin: 0, padding: 0, listStyle: "none" }}>{cs.criteria.map((c) => <Requirement key={`${requestId}-${c.id}-${c.status}-${c === next}-${cs.fsm}`} c={c} next={c === next} />)}</ol>
      </section>
      <FollowUp key={`f${requestId}`} />
      <SendRoute />
      <p className="shrink-0" style={{ margin: 0, padding: "0 16px 16px", fontSize: 13, lineHeight: "18px", color: t.text2 }}>AuthCare does not make clinical decisions or sign for providers.</p>
    </div>
    <footer data-flash="c:footer" className={`shrink-0 ${flashCls("c:footer")}`} style={{ padding: "12px 16px 16px", borderTop: `1px solid ${t.border}` }}><PaFooter /></footer>
  </>;
}

function PriorAuth({ width }) {
  const { t, cs, pc, closePatient } = useApp();
  return (
    <div className="h-full flex flex-col" style={{ width, backgroundColor: t.panel }}>
      <PanelHead icon={ClipboardCheck} title="Prior authorization">{pc && <Btn small aria-label="All requests" onClick={closePatient}>{width < 330 ? "All" : "All requests"}</Btn>}{!pc && <OwnerFilter />}</PanelHead>
      {cs ? <Request width={width} /> : pc ? <Empty /> : <Worklist />}
    </div>
  );
}

export default function PaPanel(props) {
  return <SideTheme side="right"><PriorAuth {...props} /></SideTheme>;
}
