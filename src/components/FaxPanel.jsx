import { useState } from "react";
import {
  AlertTriangle, ArrowDownLeft, ArrowUpRight, Check, ChevronDown, ChevronLeft, Maximize2, Minimize2, Play,
  Paperclip, Plus, Printer, Scissors, Send, ShieldCheck, User,
} from "lucide-react";
import { code } from "../theme.js";
import { useApp } from "../context.js";
import { daysOld, niceDay, niceWhen } from "../lib/time.js";
import { bindBlocker, fieldOf } from "../state/reducer.js";
import { bar, human } from "../lib/labels.js";
import { patientNamed, requestOfFax } from "../lib/records.js";
import { LAB, REPLIES, TEAM_FAX } from "../data/fixtures.js";
import { Field } from "./RecordForm.jsx";
import { AiStrip, Btn, IconBtn, PanelHead, SearchBox, Segmented, SideTheme, SlaTimer, Status } from "./ui.jsx";
import DocViewer from "./DocViewer.jsx";
import VoicePlayer from "./VoicePlayer.jsx";

const CHANNEL = { FAX: "Fax", EMAIL: "Email", VOICEMAIL: "Voicemail", PORTAL: "Portal message" };
const needsReview = (q) => q.conf !== null && q.conf < 0.8 && !q.verified;

/* Faxes are grouped by what they need from staff, most important first. */
const isDoneFax = (q) => q.status === "RESOLVED" || q.status === "ATTACHED_TO_PA";
const GROUPS = [
  ["urgent", "Urgent", (q) => !isDoneFax(q) && q.deadline],
  ["todo", "Needs review", (q) => !isDoneFax(q) && !q.deadline && q.dir === "INBOUND"],
  ["waiting", "Awaiting reply", (q) => !isDoneFax(q) && q.dir === "OUTBOUND"],
  ["done", "Completed", isDoneFax],
];
const groupTone = { urgent: "bad", todo: "gap", waiting: "plain", done: "ok" };

function OutboundStatus({ item }) {
  const { now } = useApp();
  const hrs = Math.floor((now() - item.at) / 3600000);
  if (item.disposition === "FAILED_FAX") return <Status kind="gap">Not delivered</Status>;
  if (item.disposition !== "DELIVERED") return <Status kind="info">Sending</Status>;
  return <Status kind="plain">{hrs ? `Delivered, ${hrs} h ago` : "Delivered just now"}</Status>;
}

function ThreadStrip({ corr }) {
  const { t, s, now, openDoc } = useApp();
  const items = s.queue.filter((q) => q.corr === corr).sort((a, b) => a.at - b.at);
  return (
    <div className="ac-fade" style={{ marginTop: 16, paddingTop: 12, borderTop: `1px solid ${t.border}` }}>
      <div className="font-semibold" style={{ fontSize: 13, color: t.info, marginBottom: 4 }}>{items.length > 1 ? "Request and reply" : "Awaiting reply"}</div>
      {items.map((q, i) => (
        <button type="button" key={q.id} onClick={() => openDoc(q.id, 1)} className="flex items-center gap-2 w-full text-left rounded" style={{ fontSize: 13, color: t.text, minHeight: 28 }}>
          {q.dir === "OUTBOUND" ? <ArrowUpRight size={13} color={t.info} /> : <ArrowDownLeft size={13} color={t.ok} />}
          <span className="truncate">{q.title}</span><span className="shrink-0" style={{ color: t.text2 }}>{`${i === 0 ? "sent" : "received"} ${niceWhen(q.at, now())}`}</span>
        </button>
      ))}
    </div>
  );
}

/* What it is, who it is about, and one status. Everything else is in the opened fax. */
function FaxRow({ item }) {
  const { t, now, openDoc, flashCls } = useApp();
  const channel = CHANNEL[item.channel];
  const done = isDoneFax(item);
  const fresh = item.status === "NEW";
  const status = done ? null
    : item.deadline ? <SlaTimer deadline={item.deadline} />
    : item.dir === "OUTBOUND" ? <OutboundStatus item={item} />
    : needsReview(item) ? <Status kind="gap">Low confidence, verify</Status>
    : item.verified ? <Status kind="ok">Verified</Status> : null;
  return (
    <article data-flash={`q:${item.id}`} className={`ac-row flex items-start gap-3 ${flashCls(`q:${item.id}`)}`} style={{ padding: "7px 16px 7px 32px" }}>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-3">
          <button type="button" onClick={() => openDoc(item.id, 1)} title={item.title} aria-label={`Open ${item.title}, ${item.id}`} className={`ac-open flex-1 min-w-0 truncate text-left ${fresh ? "font-semibold" : "font-medium"}`} style={{ fontSize: 14, lineHeight: "20px", color: t.text }}>{item.title}</button>
          <span className="shrink-0" style={{ fontSize: 13, color: t.text2 }}>{niceWhen(item.at, now())}</span>
        </div>
        <div className="truncate" style={{ fontSize: 14, lineHeight: "20px", color: t.text2 }}>{item.who}, {channel.toLowerCase()} {item.dir === "OUTBOUND" ? "sent" : "received"}</div>
        {status && <div style={{ marginTop: 4 }}>{status}</div>}
      </div>
    </article>
  );
}

function FaxGroup({ k, label, items, forceOpen }) {
  const { t } = useApp();
  const [open, setOpen] = useState(k !== "done");
  const shown = open || forceOpen;
  if (!items.length) return null;
  return (
    <section aria-label={label} className="shrink-0" style={{ borderBottom: `1px solid ${t.border}`, paddingBottom: shown ? 4 : 0 }}>
      <button type="button" aria-expanded={shown} onClick={() => setOpen(!open)} className="w-full flex items-center gap-2 text-left" style={{ padding: shown ? "10px 16px 4px" : "10px 16px", outlineOffset: -2, fontSize: 14, color: t.text }}>
        <span aria-hidden="true" className="rounded-full" style={{ width: 8, height: 8, backgroundColor: t.edge[groupTone[k]] }} />
        <span className="font-semibold">{label}</span><span style={{ color: t.text2 }}>{items.length}</span>
        <ChevronDown size={15} color={t.muted} className="ml-auto" aria-hidden="true" style={{ transform: shown ? "none" : "rotate(-90deg)", transition: "transform 200ms" }} />
      </button>
      {shown && items.map((i) => <FaxRow key={i.id} item={i} />)}
    </section>
  );
}

const FIELD = { patientName: "Patient", dob: "DOB", drugName: "Medication", diagnosis: "Diagnosis", ldl: "LDL cholesterol", decision: "Decision", reason: "Reason", authNo: "Authorization number", "4548-4 / HbA1c": "HbA1c", requestType: "Requested", responseDue: "Response due", quantity: "Quantity", requested: "Requested", correlationId: "Reference", visitDate: "Visit date", sender: "Sender", actionRequired: "Action required", loinc: "LOINC", value: "Result", sig: "Sig", message: "Message", collected: "Collected" };

/* What the fax has to prove, next to what it says. */
function Match({ item, request }) {
  const { t, s, now } = useApp();
  const cs = s.cases[request];
  const day = fieldOf(item, "collected");
  const age = daysOld(day, now());
  const said = fieldOf(item, "value") ? `${fieldOf(item, "value")}, collected ${niceDay(day)}${age === null ? "" : ` (${age} days ago)`}` : fieldOf(item, "drugName") || fieldOf(item, "diagnosis");
  return (
    <section aria-label="Payer criterion" className="shrink-0" style={{ padding: "10px 12px", borderTop: `1px solid ${t.border}`, backgroundColor: t.raised, fontSize: 14, lineHeight: "20px" }}>
      {item.binds.map((b) => {
        const c = cs.criteria.find((x) => x.id === b.crit);
        return <p key={b.crit} style={{ margin: 0, color: t.text }}><span className="font-semibold">{c.title}</span><span className="block" style={{ color: t.text2 }}>Payer asks: {c.rule}</span></p>;
      })}
      <p style={{ margin: "2px 0 0", color: t.text }}>This fax says: <b className="font-semibold">{said}</b></p>
    </section>
  );
}

function Workbench({ item, page, width }) {
  const { t, s, act, now, closeDoc, sendToPa, simulateReply, ai, busy, resizeSide, openRecord, backToRequest, flashCls, comparing } = useApp();
  const [json, setJson] = useState(false);
  const wide = width >= 500 && !comparing;
  const person = patientNamed(s.records, item.who);
  const unclear = item.fields.some((f) => f.v.includes("?") || !f.v.trim());
  const block = item.binds ? bindBlocker(s, item, now()) : null;
  const attached = item.status === "ATTACHED_TO_PA";
  const request = requestOfFax(s.cases, REPLIES, item);
  const out = item.dir === "OUTBOUND";
  const sent = item.disposition === "DELIVERED";
  return (
    <section aria-label={item.title} className="ac-bench absolute inset-0 flex flex-col" style={{ backgroundColor: t.panel, zIndex: 5 }}>
      <div className="flex items-center gap-2 shrink-0" style={{ padding: "10px 12px", borderBottom: `1px solid ${t.border}` }}>
        <IconBtn icon={ChevronLeft} label="Back to all faxes" onClick={closeDoc} />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold truncate" style={{ fontSize: 14, lineHeight: "20px", color: t.text }}>{item.title}</h3>
          <div className="truncate" style={{ fontSize: 13, lineHeight: "18px", color: t.text2 }}>{item.who}, {item.id}</div>
        </div>
        <button type="button" aria-pressed={!!item.mine} onClick={() => act.send({ type: "CLAIM", id: item.id })} className="ac-press inline-flex items-center gap-1 rounded font-medium shrink-0" style={{ fontSize: 13, minHeight: 32, padding: "0 8px", color: t.accent, backgroundColor: item.mine ? t.accentBg : "transparent" }}>{item.mine ? <Check size={13} /> : <User size={13} />}{item.mine ? "Assigned to you" : "Assign to me"}</button>
        {resizeSide && !comparing && <IconBtn icon={wide ? Minimize2 : Maximize2} label={wide ? "Make narrower" : "Make wider"} onClick={() => resizeSide("left", wide ? 31 : 38, !wide)} />}
      </div>
      <div className="ac-scroll flex-1" style={{ padding: 12 }}>
        <div className="grid gap-4" style={{ gridTemplateColumns: wide ? "minmax(0, 1.2fr) minmax(0, 1fr)" : "minmax(0, 1fr)" }}>
          {item.pages ? <DocViewer key={item.id} item={item} start={page} focus={comparing} /> : <VoicePlayer item={item} transcript />}
          <div>
            <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
              <h3 className="font-semibold" style={{ fontSize: 14, color: t.text }}>Extracted data</h3>
              <button type="button" onClick={() => setJson(!json)} aria-pressed={json} className="rounded font-semibold" style={{ fontSize: 13, color: t.accent, padding: "4px 8px", minHeight: 28 }}>{json ? "Edit fields" : "View JSON"}</button>
            </div>
            {json
              ? <pre className="ac-scroll rounded-lg" style={{ ...code, fontSize: 13, lineHeight: "18px", padding: 12, margin: 0, color: t.text, backgroundColor: t.sub, border: `1px solid ${t.border}` }}>{JSON.stringify({ ...Object.fromEntries(item.fields.map((f) => [f.k, f.v])), confidenceScore: item.conf }, null, 2)}</pre>
              : <div className="flex flex-col gap-2">
                {item.fields.map((f) => {
                  const bad = f.v.includes("?") || !f.v.trim();
                  return (
                    <label key={f.k} className="block">
                      <span style={{ fontSize: 13, color: bad ? t.gap : t.text2 }}>{FIELD[f.k] || f.k}{f.edited ? " (edited)" : ""}</span>
                      <input value={f.v} disabled={attached || item.status === "RESOLVED"} onChange={(e) => act.send({ type: "EDIT", id: item.id, k: f.k, v: e.target.value })}
                        className="block w-full rounded-md" style={{ marginTop: 4, padding: "5px 8px", fontSize: 14, color: t.text, backgroundColor: bad ? t.gapBg : t.raised, border: `1px solid ${bad ? t.gap : t.field}` }} />
                      {bad && f.suggest && <button type="button" onClick={() => act.send({ type: "EDIT", id: item.id, k: f.k, v: f.suggest })} className="ac-press rounded font-semibold text-left" style={{ fontSize: 13, color: t.accent, padding: "4px 0" }}>{`Use suggestion: ${f.suggest}`}</button>}
                    </label>
                  );
                })}
                <div className="flex justify-between" style={{ fontSize: 13, color: t.text2, paddingTop: 4 }}>
                  <span>OCR confidence</span><span className="font-bold" style={{ color: item.conf !== null && item.conf < 0.8 ? t.gap : t.text }}>{item.conf === null ? "Outbound" : `${Math.round(item.conf * 100)}%`}</span>
                </div>
              </div>}
            {person && <div style={{ marginTop: 12 }}><Btn small icon={User} onClick={() => openRecord(person.id)}>{`Open ${person.name}`}</Btn></div>}
            {item.hitl && !item.verified && <p className="flex gap-2" style={{ margin: "12px 0 0", paddingLeft: 9, fontSize: 13, lineHeight: "18px", color: t.gap, ...bar(t, "gap") }}><AlertTriangle size={14} className="shrink-0" style={{ marginTop: 4 }} />Low OCR confidence. Compare each “?” with the fax, correct it, then mark verified.</p>}
            {item.corr && <ThreadStrip corr={item.corr} />}
          </div>
        </div>
      </div>
      {item.binds && !attached && request && <Match item={item} request={request} />}
      <footer data-flash="q:bench" className={`shrink-0 ${flashCls("q:bench")}`} style={{ padding: 12, borderTop: `1px solid ${t.border}`, backgroundColor: t.sub }}>
        {ai && ai.where === "queue" && <div style={{ marginBottom: 8 }}><AiStrip ai={ai} /></div>}
        {out && <p role="status" style={{ margin: "0 0 8px" }}><Status kind={item.disposition === "FAILED_FAX" ? "gap" : sent ? "ok" : "info"}>{item.disposition === "FAILED_FAX" ? "Not delivered" : !sent ? "Sending the fax" : item.noReply ? "Sent and delivered" : item.status === "RESOLVED" ? "Reply received" : "Fax sent and delivered. Awaiting reply."}</Status></p>}
        {block && !attached && <p style={{ fontSize: 13, color: t.gap, margin: "0 0 8px" }}>{block}</p>}
        <div className="flex flex-wrap gap-2">
          {item.canReply && sent && item.status !== "RESOLVED" && <Btn kind="demo" icon={Play} disabled={busy} onClick={() => simulateReply(item.id)}>Simulate reply</Btn>}
          {item.binds && <Btn kind="primary" icon={attached ? Check : Paperclip} disabled={busy || !!block} onClick={() => sendToPa(item.id)}>{attached ? "Attached to prior authorization" : "Attach to prior authorization"}</Btn>}
          {!out && !item.asks && !attached && item.status !== "RESOLVED" && <Btn icon={ShieldCheck} disabled={item.verified || unclear} onClick={() => act.verify(item.id)}>{item.verified ? "Verified" : "Mark verified"}</Btn>}
          {item.asks && item.status !== "RESOLVED" && <Btn kind="primary" icon={Send} onClick={() => act.respond(item)}>Send requested records</Btn>}
          {item.splittable && <Btn icon={Scissors} onClick={() => act.split(item.id)}>Split document</Btn>}
          {!item.binds && !item.asks && !out && !attached && <Btn icon={Check} disabled={item.status === "RESOLVED"} onClick={() => act.resolve(item.id)}>{item.status === "RESOLVED" ? "Complete" : "Mark complete"}</Btn>}
          {request && <Btn disabled={busy} onClick={() => backToRequest(request)}>{out || item.binds ? "Back to prior authorization" : "Go to prior authorization"}</Btn>}
        </div>
      </footer>
    </section>
  );
}

const FAX_FIELDS = [{ k: "to", label: "To", required: true }, { k: "number", label: "Fax number", required: true }, { k: "patient", label: "Patient" }, { k: "subject", label: "Subject", required: true }, { k: "message", label: "Message", kind: "long", required: true }];
function Compose() {
  const { t, s, pc, setBench, sendFax } = useApp();
  const [d, setD] = useState({ to: LAB.name, number: LAB.fax, patient: pc ? pc.name : "", subject: "", message: "" });
  const [tried, setTried] = useState(false);
  const wrong = FAX_FIELDS.filter((f) => f.required && !d[f.k].trim()).map((f) => f.k);
  const people = [["", "None"], ...Object.values(s.records).filter((r) => r.type === "patient").map((r) => [r.name, r.name])];
  return (
    <form noValidate aria-label="New fax" onSubmit={(e) => { e.preventDefault(); if (wrong.length) setTried(true); else sendFax(d); }} className="ac-bench absolute inset-0 flex flex-col" style={{ backgroundColor: t.panel, zIndex: 5 }}>
      <div className="flex items-center gap-2 shrink-0" style={{ padding: "10px 12px", borderBottom: `1px solid ${t.border}` }}><IconBtn icon={ChevronLeft} label="Back to all faxes" onClick={() => setBench(null)} /><h3 className="font-semibold" style={{ fontSize: 14 }}>New fax</h3></div>
      <div className="ac-scroll flex-1 flex flex-col gap-3" style={{ padding: 16 }}>
        {FAX_FIELDS.map((f) => <Field key={f.k} f={f} id={`fax-${f.k}`} value={d[f.k]} error={tried && wrong.includes(f.k) && `${f.label} is required`} options={f.k === "patient" ? people : null} onChange={(v) => setD({ ...d, [f.k]: v })} />)}
      </div>
      <footer className="shrink-0" style={{ padding: 12, borderTop: `1px solid ${t.border}`, backgroundColor: t.sub }}><Btn full kind="primary" type="submit" icon={Send}>Send fax (simulated)</Btn></footer>
    </form>
  );
}

function Faxes({ width }) {
  const { t, s, bench, setBench, ai, queueRef } = useApp();
  const [dir, setDir] = useState("ALL");
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const list = s.queue.filter((i) => (dir === "ALL" || i.dir === dir) && (!term || [i.id, i.title, i.who, human(i.cat), i.corr].join(" ").toLowerCase().includes(term)));
  const item = bench && s.queue.find((i) => i.id === bench.id);
  return (
    <div className="h-full flex flex-col" style={{ width, backgroundColor: t.panel }}>
      <PanelHead icon={Printer} title="Faxes" detail={TEAM_FAX} />
      <div className="relative flex-1 min-h-0 flex flex-col">
        <div className="shrink-0 flex flex-col gap-3" style={{ padding: "10px 16px", borderBottom: `1px solid ${t.border}` }}>
          <div className="flex gap-2"><div className="flex-1 min-w-0"><SearchBox id="fax-search" label="Search faxes" value={q} onChange={setQ} /></div><Btn icon={Plus} onClick={() => setBench({ compose: true })} style={{ height: 32, padding: "0 12px", borderRadius: 6 }}>New fax</Btn></div>
          <Segmented full label="Direction" value={dir} onChange={setDir} options={[["ALL", "All"], ["INBOUND", "Received"], ["OUTBOUND", "Sent"]]} />
        </div>
        <div ref={queueRef} className="ac-scroll flex-1 flex flex-col">
          {ai && ai.where === "queue" && <div className="shrink-0" style={{ padding: 12 }}><AiStrip ai={ai} /></div>}
          {GROUPS.map(([k, label, test]) => <FaxGroup key={k} k={k} label={label} items={list.filter(test)} forceOpen={!!term} />)}
          {!list.length && <div className="text-center" style={{ padding: "36px 16px", fontSize: 14, color: t.text2 }}>
            <p style={{ marginBottom: 12 }}>No faxes match.</p>
            <Btn small onClick={() => { setQ(""); setDir("ALL"); }}>Show all faxes</Btn>
          </div>}
        </div>
        {bench && bench.compose && <Compose />}
        {item && <Workbench key={item.id} item={item} page={bench.page} width={width} />}
      </div>
    </div>
  );
}

export default function FaxPanel(props) {
  return <SideTheme side="left"><Faxes {...props} /></SideTheme>;
}
