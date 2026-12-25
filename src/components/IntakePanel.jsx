import { useState } from "react";
import {
  AlertTriangle, ArrowDownLeft, ArrowUpRight, Check, ChevronDown, ChevronLeft, Link2, Lock, Mail, Maximize2, Minimize2, Play,
  Printer, Scissors, Search, Send, ShieldCheck, User, Voicemail, X,
} from "lucide-react";
import { mono, code } from "../theme.js";
import { useApp } from "../context.js";
import { isoDay, hhmm } from "../lib/time.js";
import { bindBlocker } from "../state/reducer.js";
import { CAT_TAG, bar, human } from "../lib/labels.js";
import { Chip, Btn, IconBtn, AiStrip, SlaTimer, Status, PanelHead, HeadBtn } from "./ui.jsx";
import DocViewer from "./DocViewer.jsx";
import VoicePlayer from "./VoicePlayer.jsx";

/* Left sidecar: intake queue */
const CHANNEL_ICON = { FAX: Printer, EMAIL: Mail, VOICEMAIL: Voicemail };
const STATUS_TONE = { NEW: "accent", ATTACHED_TO_PA: "ok", WAITING_ON_CLINIC: "gap", RESOLVED: "ok" };
const needsReview = (q) => q.conf !== null && q.conf < 0.8 && !q.verified;
export const FILTERS = [
  ["hitl", "Needs Review (HITL)", needsReview],
  ["audit", "Audits", (q) => q.cat === "INSURANCE_AUDIT"],
  ["pa", "PA Docs", (q) => q.cat === "PA_CORRESPONDENCE"],
  ["rx", "Rx Orders", (q) => q.cat === "FAX_RX"],
];

function OutboundStatus({ item }) {
  const { now } = useApp();
  const hrs = Math.floor((now() - item.at) / 3600000);
  const sent = item.disposition === "DELIVERED";
  return <>
    <Status kind={sent ? "ok" : item.disposition === "FAILED_FAX" ? "bad" : "info"} title={item.disposition}>{human(item.disposition)}</Status>
    {sent && (item.status === "WAITING_ON_CLINIC"
      ? <Status kind="gap" title={item.status}>{hrs ? `Waiting ${hrs} hrs` : "Waiting, just sent"}</Status>
      : <Status kind={STATUS_TONE[item.status]} title={item.status}>{human(item.status)}</Status>)}
  </>;
}

function ThreadStrip({ corr }) {
  const { t, s, openDoc } = useApp();
  const items = s.queue.filter((q) => q.corr === corr).sort((a, b) => a.at - b.at);
  return (
    <div className="ac-fade ac-over" style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${t.border}` }}>
      <div className="font-semibold" style={{ fontSize: 12, color: t.info, marginBottom: 4 }}>{items.length > 1 ? "Round trip matched" : "Waiting for the reply"}</div>
      {items.map((q, i) => (
        <button type="button" key={q.id} onClick={() => openDoc(q.id, 1)} className="flex items-center gap-2 w-full text-left rounded" style={{ fontSize: 12, color: t.text, minHeight: 28 }}>
          {q.dir === "OUTBOUND" ? <ArrowUpRight size={13} color={t.info} /> : <ArrowDownLeft size={13} color={t.ok} />}
          <span style={mono}>{q.id}</span><span style={{ color: t.text2 }}>{`${i === 0 ? "sent" : "replied"} ${isoDay(q.at).slice(5)} ${hhmm(q.at)}`}</span>
        </button>
      ))}
    </div>
  );
}

/* Flat queue row: two text lines, at most three badges, then only the actions this item needs. */
function QueueRow({ item }) {
  const { t, act, openDoc, thread, setThread, flashCls, simulateReply, busy } = useApp();
  const Icon = CHANNEL_ICON[item.channel];
  const linked = thread && thread === item.corr;
  const urgent = item.deadline && item.status !== "RESOLVED";
  const review = needsReview(item);
  const out = item.dir === "OUTBOUND";
  const edge = urgent || item.disposition === "FAILED_FAX" ? "bad" : review ? "gap" : item.status === "ATTACHED_TO_PA" || item.verified ? "ok" : null;
  const canReply = item.canReply && item.disposition === "DELIVERED" && item.status !== "RESOLVED";
  return (
    <article data-flash={`q:${item.id}`} className={`ac-row shrink-0 ${flashCls(`q:${item.id}`)}`} style={{ borderBottom: `1px solid ${t.border}`, ...bar(t, edge), padding: "16px 16px 14px 13px" }}>
      <div className="flex items-start gap-3">
        <Icon size={16} color={t.muted} aria-label={item.channel} className="shrink-0" style={{ marginTop: 2 }} />
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-2">
            <div className="flex-1 flex flex-wrap gap-1">
              <Chip kind={CAT_TAG[item.cat]} title={item.cat}>{human(item.cat)}</Chip>
              {urgent && <SlaTimer deadline={item.deadline} />}
              {review && <Chip kind="gap">Needs Review</Chip>}
            </div>
            <span className="shrink-0" style={{ ...mono, fontSize: 12, lineHeight: "20px", color: t.text2 }}>{`${isoDay(item.at).slice(5)} ${hhmm(item.at)}`}</span>
          </div>
          <button type="button" onClick={() => openDoc(item.id, 1)} title={item.title} aria-label={`Open ${item.id}: ${item.title}`} className="ac-open block w-full truncate text-left font-semibold" style={{ marginTop: 6, fontSize: 13, lineHeight: "20px", color: t.text }}>{item.title}</button>
          <div className="flex items-center gap-1" style={{ ...mono, fontSize: 12, lineHeight: "20px", color: t.text2 }}>
            <span className="inline-flex shrink-0" title={out ? "Outbound" : "Inbound"}>{out ? <ArrowUpRight size={14} aria-label="Outbound" color={t.accent} /> : <ArrowDownLeft size={14} aria-label="Inbound" />}</span>
            <span className="truncate">{item.id}, {item.who}</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 flex flex-wrap items-center" style={{ columnGap: 12 }}>
              {out ? <OutboundStatus item={item} />
                : item.verified && item.status !== "ATTACHED_TO_PA" ? <Status kind="ok">Staff verified</Status>
                : <Status kind={STATUS_TONE[item.status]} title={item.status}>{human(item.status)}</Status>}
              {item.conf !== null && <span title="Extraction confidence" style={{ ...mono, fontSize: 12, lineHeight: "20px", color: item.conf < 0.8 ? t.gap : t.text2 }}>Confidence {item.conf.toFixed(2)}</span>}
            </div>
            <button type="button" aria-pressed={!!item.mine} onClick={() => act.send({ type: "CLAIM", id: item.id })} className="ac-press ac-over shrink-0 inline-flex items-center gap-1 rounded font-medium" style={{ fontSize: 12, minHeight: 28, padding: "0 4px", color: item.mine ? t.accent : t.text2 }}>
              {item.mine ? <Lock size={12} /> : <User size={12} />}{item.mine ? "Claimed: You" : "Claim"}
            </button>
          </div>
        </div>
      </div>
      {item.channel === "VOICEMAIL" && <div className="ac-over" style={{ marginTop: 8 }}><VoicePlayer item={item} /></div>}
      {(review || item.splittable || canReply || item.corr) && <div className="flex flex-wrap items-center gap-2" style={{ marginTop: 8, paddingLeft: 28 }}>
        {review && <span className="ac-over"><Btn small icon={AlertTriangle} onClick={() => openDoc(item.id, 1)}>Verify</Btn></span>}
        {item.splittable && <span className="ac-over"><Btn small icon={Scissors} onClick={() => act.split(item.id)}>Split Bundle</Btn></span>}
        {canReply && <span className="ac-over"><Btn small kind="demo" icon={Play} disabled={busy} onClick={simulateReply}>Simulate Clinic Reply</Btn></span>}
        {item.corr && <button type="button" aria-expanded={!!linked} onClick={() => setThread(linked ? null : item.corr)} className="ac-press ac-over inline-flex items-center gap-1 rounded font-semibold" style={{ ...mono, fontSize: 11, minHeight: 28, color: t.info }}><Link2 size={12} aria-hidden="true" />{item.corr}<ChevronDown size={12} aria-hidden="true" style={{ transform: linked ? "rotate(180deg)" : "none", transition: "transform 200ms" }} /></button>}
      </div>}
      {linked && <ThreadStrip corr={item.corr} />}
    </article>
  );
}

function Workbench({ item, page, width }) {
  const { t, s, act, now, closeDoc, sendToPa, busy, resizeSide } = useApp();
  const [json, setJson] = useState(false);
  const wide = width >= 500;
  const unclear = item.fields.some((f) => f.v.includes("?") || !f.v.trim());
  const block = item.binds ? bindBlocker(s, item, now()) : null;
  const attached = item.status === "ATTACHED_TO_PA";
  return (
    <section aria-label={`Document workbench ${item.id}`} className="ac-bench absolute inset-0 flex flex-col" style={{ backgroundColor: t.panel, zIndex: 5 }}>
      <PanelHead as="div" title={item.title} sub={`${item.id}, ${item.who}`}
        left={<HeadBtn icon={ChevronLeft} label="Back to queue" onClick={closeDoc} />}
        right={resizeSide && <HeadBtn icon={wide ? Minimize2 : Maximize2} label={wide ? "Narrow document" : "Widen document"} onClick={() => resizeSide("left", wide ? 31 : 38)} />} />
      <div className="ac-scroll flex-1" style={{ padding: 12 }}>
        <div className="grid gap-4" style={{ gridTemplateColumns: wide ? "minmax(0, 1.2fr) minmax(0, 1fr)" : "minmax(0, 1fr)" }}>
          {item.pages ? <DocViewer key={item.id} item={item} start={page} /> : <VoicePlayer item={item} transcript />}
          <div>
            <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
              <h3 className="font-semibold" style={{ fontSize: 13, color: t.text }}>Extracted fields</h3>
              <button type="button" onClick={() => setJson(!json)} aria-pressed={json} className="rounded font-semibold" style={{ ...mono, fontSize: 11, color: t.accent, padding: "4px 8px", minHeight: 28 }}>{json ? "Edit fields" : "{ } JSON"}</button>
            </div>
            {json
              ? <pre className="ac-scroll rounded-lg" style={{ ...code, fontSize: 11, lineHeight: "16px", padding: 12, margin: 0, color: t.text, backgroundColor: t.sub, border: `1px solid ${t.border}` }}>{JSON.stringify({ ...Object.fromEntries(item.fields.map((f) => [f.k, f.v])), confidenceScore: item.conf }, null, 2)}</pre>
              : <div className="flex flex-col gap-2">
                {item.fields.map((f) => {
                  const bad = f.v.includes("?") || !f.v.trim();
                  return (
                    <label key={f.k} className="block">
                      <span style={{ ...mono, fontSize: 11, color: bad ? t.gap : t.text2 }}>{f.k}{f.edited ? " (edited)" : ""}</span>
                      <input value={f.v} disabled={attached || item.status === "RESOLVED"} onChange={(e) => act.send({ type: "EDIT", id: item.id, k: f.k, v: e.target.value })}
                        className="block w-full rounded-md" style={{ marginTop: 4, padding: "8px 9px", fontSize: 13, color: t.text, backgroundColor: bad ? t.gapBg : t.sub, border: `1px solid ${bad ? t.gap : t.field}` }} />
                      {bad && f.suggest && <button type="button" onClick={() => act.send({ type: "EDIT", id: item.id, k: f.k, v: f.suggest })} className="ac-press rounded font-semibold text-left" style={{ fontSize: 12, color: t.accent, padding: "4px 0" }}>{`Use suggestion: ${f.suggest}`}</button>}
                    </label>
                  );
                })}
                <div className="flex justify-between" style={{ ...mono, fontSize: 11, color: t.text2, paddingTop: 4 }}>
                  <span>confidenceScore</span><span className="font-bold" style={{ color: item.conf !== null && item.conf < 0.8 ? t.gap : t.text }}>{item.conf === null ? "n/a (outbound)" : item.conf.toFixed(2)}</span>
                </div>
              </div>}
            {item.hitl && !item.verified && <p className="flex gap-2" style={{ margin: "12px 0 0", paddingLeft: 9, fontSize: 12, lineHeight: "16px", color: t.gap, ...bar(t, "gap") }}><AlertTriangle size={14} className="shrink-0" style={{ marginTop: 4 }} />Low-confidence handwriting. Compare each “?” with the scan, correct it, then verify.</p>}
          </div>
        </div>
      </div>
      <footer className="shrink-0" style={{ padding: 12, borderTop: `1px solid ${t.border}`, backgroundColor: t.sub }}>
        {block && !attached && <p style={{ fontSize: 12, color: t.gap, margin: "0 0 8px" }}>{block}</p>}
        <div className="flex flex-wrap gap-2">
          {item.binds && <Btn kind="primary" icon={attached ? Check : Send} disabled={busy || !!block} onClick={() => sendToPa(item.id)}>{attached ? "Attached to PA" : item.id === "FAX-202" ? "Attach to PA Workspace" : "Send to PA Workspace"}</Btn>}
          {item.dir === "INBOUND" && !attached && item.status !== "RESOLVED" && <Btn icon={ShieldCheck} disabled={item.verified || unclear} onClick={() => act.verify(item.id)}>{item.verified ? "Verified" : "Mark Verified"}</Btn>}
          {item.splittable && <Btn icon={Scissors} onClick={() => act.split(item.id)}>Split 2-Page Bundle</Btn>}
          {!item.binds && item.dir === "INBOUND" && !attached && <Btn icon={Check} disabled={item.status === "RESOLVED"} onClick={() => act.resolve(item.id)}>{item.status === "RESOLVED" ? "Resolved" : "Mark Resolved"}</Btn>}
        </div>
      </footer>
    </section>
  );
}

export default function IntakePanel({ width, narrow }) {
  const { t, s, bench, ai, queueRef, fold, side, resizeSide, navOpen, chip, setChip } = useApp();
  const [dir, setDir] = useState("ALL");
  const [q, setQ] = useState("");
  const [low, setLow] = useState(false);
  const count = (d) => s.queue.filter((i) => d === "ALL" || i.dir === d).length;
  const term = q.trim().toLowerCase();
  const list = s.queue.filter((i) => (dir === "ALL" || i.dir === dir)
    && (!chip || FILTERS.find((f) => f[0] === chip)[2](i))
    && (!term || [i.id, i.title, i.who, i.cat, i.corr].join(" ").toLowerCase().includes(term)));
  const main = list.filter((i) => !i.low);
  const lows = list.filter((i) => i.low);
  const item = bench && s.queue.find((i) => i.id === bench.id);
  return (
    <div className="relative h-full flex flex-col" style={{ width, backgroundColor: t.panel }}>
      <header className="shrink-0" style={{ padding: "12px 16px 12px", borderBottom: `1px solid ${t.border}` }}>
        <div className="flex items-center gap-2">
          <h2 className="font-semibold flex-1" style={{ fontSize: 16, lineHeight: "24px", color: t.text }}>Intake Triage</h2>
          {!narrow && [30, 38].map((p) => <button type="button" key={p} aria-label={`Set intake panel to ${p}%`} aria-pressed={Math.round(side.left.pct) === p} onClick={() => resizeSide("left", p)} className="ac-press ac-soft rounded-md" style={{ ...mono, fontSize: 11, padding: "4px 8px", color: Math.round(side.left.pct) === p ? t.accent : t.text2, border: `1px solid ${t.border}`, backgroundColor: t.panel }}>{p}%</button>)}
          {!narrow && <IconBtn icon={ChevronLeft} label="Collapse intake panel" style={{ width: 28, height: 28 }} onClick={() => fold("left")} />}
        </div>
        <div className="flex items-center gap-2 rounded-md" style={{ marginTop: 12, padding: "0 12px", backgroundColor: t.sub, border: `1px solid ${t.field}` }}>
          <Search size={14} color={t.muted} aria-hidden="true" />
          <input id="queue-search" aria-label="Search queue" placeholder="Search patient, ID or thread" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setQ(""); }} className="flex-1 min-w-0" style={{ fontSize: 13, padding: "8px 0", border: 0, backgroundColor: "transparent", color: t.text }} />
          {q && <button type="button" aria-label="Clear search" onClick={() => setQ("")} className="flex items-center justify-center shrink-0" style={{ width: 28, height: 28, color: t.text2 }}><X size={14} /></button>}
        </div>
        {!navOpen && <div className="flex flex-wrap gap-1" style={{ marginTop: 12 }}>
          {FILTERS.map(([k, l]) => (
            <button type="button" key={k} aria-pressed={chip === k} onClick={() => setChip(chip === k ? null : k)} className="ac-press rounded font-medium whitespace-nowrap" style={{ fontSize: 12, lineHeight: "16px", padding: "4px 8px", color: chip === k ? t.accent : t.text2, backgroundColor: chip === k ? t.accentBg : t.panel, border: `1px solid ${chip === k ? t.accent : t.border}` }}>{l}</button>
          ))}
        </div>}
        <div className="grid grid-cols-3" role="group" aria-label="Direction" style={{ margin: "8px -16px -12px" }}>
          {[["ALL", "All"], ["INBOUND", "Inbound"], ["OUTBOUND", "Outbound"]].map(([v, l]) => (
            <button type="button" key={v} aria-pressed={dir === v} onClick={() => setDir(v)} className="font-semibold whitespace-nowrap" style={{ fontSize: 13, padding: "10px 0", color: dir === v ? t.accent : t.text2, borderBottom: `2px solid ${dir === v ? t.accent : "transparent"}`, transition: "color 180ms, border-color 180ms" }}>
              {l} <span style={{ ...mono, fontSize: 11 }}>{count(v)}</span>
            </button>
          ))}
        </div>
      </header>
      <div ref={queueRef} className="ac-scroll flex-1 flex flex-col">
        {ai && ai.where === "queue" && <div className="shrink-0" style={{ padding: 12, borderBottom: `1px solid ${t.border}` }}><AiStrip ai={ai} /></div>}
        {main.map((i) => <QueueRow key={i.id} item={i} />)}
        {!list.length && <div className="text-center" style={{ padding: "36px 12px", fontSize: 13, color: t.text2 }}>
          <p style={{ marginBottom: 12 }}>No items match these filters.</p>
          <Btn small onClick={() => { setQ(""); setChip(null); setDir("ALL"); }}>Clear filters</Btn>
        </div>}
        {lows.length > 0 && <div className="shrink-0">
          <button type="button" aria-expanded={low} onClick={() => setLow(!low)} className="flex items-center gap-2 w-full font-medium" style={{ padding: "12px 16px", outlineOffset: -2, borderBottom: `1px solid ${t.border}`, fontSize: 12, color: t.text2 }}>
            <ChevronDown size={14} style={{ transform: low ? "none" : "rotate(-90deg)", transition: "transform 200ms" }} />Low priority, auto-filtered ({lows.length})
          </button>
          {low && lows.map((i) => <QueueRow key={i.id} item={i} />)}
        </div>}
      </div>
      {item && <Workbench key={item.id} item={item} page={bench.page} width={width} />}
    </div>
  );
}
