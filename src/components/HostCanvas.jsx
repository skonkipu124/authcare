import React, { useState } from "react";
import { AlertTriangle, Check, CheckCircle2, ChevronDown, Plus } from "lucide-react";
import { mono } from "../theme.js";
import { useApp } from "../context.js";
import { BASE, isoDay, hhmm, daysOld } from "../lib/time.js";
import { LAB_LIMIT, PRESCRIBER } from "../data/fixtures.js";
import { bar } from "../lib/labels.js";
import { Chip, Btn, Status } from "./ui.jsx";

/* Host canvas: Meridian Chart */
const HOST_TABS = [["orders", "Orders"], ["labs", "Labs"], ["fills", "Fill history"], ["problems", "Problems"], ["notes", "Notes"]];

function HostCard({ card, title, right, children }) {
  const { t, flashCls } = useApp();
  return (
    <section data-flash={`h:${card}`} className={flashCls(`h:${card}`)} style={{ borderRadius: 10, backgroundColor: t.panel, border: `1px solid ${t.border}`, padding: 16 }}>
      <div className="flex flex-wrap items-center justify-between gap-2" style={{ marginBottom: 8 }}><h3 className="font-semibold" style={{ fontSize: 14, color: t.text }}>{title}</h3>{right}</div>
      {children}
    </section>
  );
}

function Facts({ rows }) {
  const { t } = useApp();
  return (
    <dl style={{ margin: 0, display: "grid", gridTemplateColumns: "minmax(72px, auto) minmax(0, 1fr)", columnGap: 16, rowGap: 4, fontSize: 13, lineHeight: "20px" }}>
      {rows.filter((r) => r[1]).map(([k, v, code]) => <React.Fragment key={k}><dt style={{ color: t.text2 }}>{k}</dt><dd style={{ margin: 0, color: t.text, ...(code ? mono : null) }}>{v}</dd></React.Fragment>)}
    </dl>
  );
}

function HostOrders() {
  const { t, pc, cs, flashCls } = useApp();
  const [sel, setSel] = useState(null);
  const blocked = cs.fsm !== "APPROVED";
  const lab = cs.criteria[2].lab;
  const faxed = lab.date !== pc.lab.date;
  const awaiting = pc.id === "case-glp1" && !faxed;
  const orders = [
    { name: pc.order.brief, tag: blocked ? "PA required" : "Claim paid", kind: blocked ? "gap" : "ok", full: pc.order.name, rows: [["Sig", pc.order.sig], ["Quantity", pc.order.qty], ["RxNorm", pc.order.rxnorm, 1], ["NDC", pc.order.ndc, 1], ["Written", pc.order.written, 1]] },
    { name: "Metformin 1000 mg", tag: "Active", kind: "ok", full: "Metformin HCl 1000 mg Oral Tablet", rows: [["Sig", "Take 1 tablet twice daily with food"], ["Quantity", "60 tablets / 30 days"], ["RxNorm", "861004", 1], ["Last fill", pc.fills[0][0], 1]] },
    { name: "HbA1c", tag: awaiting ? "Awaiting report" : faxed ? "Report received" : "Resulted", kind: awaiting ? "gap" : "ok", full: "Hemoglobin A1c, lab order", rows: [["LOINC", "4548-4", 1], ["Last result", `${lab.value}% on ${lab.date}`], ["Source", faxed && "Clinic fax, attached through AuthCare"]] },
  ];
  return (
    <section data-flash="h:order" className={`overflow-hidden ${flashCls("h:order")}`} style={{ backgroundColor: t.panel, border: `1px solid ${t.border}`, borderRadius: 10 }} role="group" aria-label="Orders">
      {orders.map((x, i) => {
        const open = i === sel;
        return (
          <div key={x.name} style={{ borderTop: i ? `1px solid ${t.border}` : 0 }}>
            <button type="button" aria-expanded={open} onClick={() => setSel(open ? null : i)} className="ac-row w-full flex items-center gap-3 text-left" style={{ padding: 16, outlineOffset: -2 }}>
              <span className="flex-1 font-semibold" style={{ fontSize: 14, lineHeight: "20px", color: t.text }}>{x.name}</span>
              <Status kind={x.kind}>{x.tag}</Status>
              <ChevronDown size={16} color={t.muted} className="shrink-0" aria-hidden="true" style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 200ms" }} />
            </button>
            {open && <div className="ac-fade" style={{ padding: "0 16px 16px" }}><Facts rows={[["Order", x.full], ...x.rows]} /></div>}
          </div>
        );
      })}
    </section>
  );
}

function HostNotes() {
  const { t, pc, now, toast } = useApp();
  const [text, setText] = useState("");
  const [mine, setMine] = useState([]);
  const add = () => { if (!text.trim()) return; setMine([{ at: now(), text: text.trim() }, ...mine]); setText(""); toast("Note added to the Meridian Chart mock"); };
  return <>
    <HostCard card="newnote" title="Add chart note">
      <textarea id="chart-note" aria-label="Chart note" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type here with both panels open" className="block w-full rounded-md" style={{ padding: 12, fontSize: 13, resize: "vertical", color: t.text, backgroundColor: t.sub, border: `1px solid ${t.field}` }} />
      <div style={{ marginTop: 8 }}><Btn small icon={Plus} disabled={!text.trim()} onClick={add}>Add note</Btn></div>
    </HostCard>
    {mine.map((n) => <HostCard key={n.at} card={`n${n.at}`} title="Staff note (you)" right={<span style={{ ...mono, fontSize: 12, color: t.text2 }}>{`${isoDay(n.at)} ${hhmm(n.at)}`}</span>}><p style={{ margin: 0, fontSize: 13, lineHeight: "20px", color: t.text, overflowWrap: "anywhere" }}>{n.text}</p></HostCard>)}
    {pc.notes.map(([d, who, body]) => <HostCard key={d} card={`note${d}`} title={who} right={<span style={{ ...mono, fontSize: 12, color: t.text2 }}>{d}</span>}><p style={{ margin: 0, fontSize: 13, lineHeight: "20px", color: t.text }}>{body}</p></HostCard>)}
  </>;
}

export default function HostCanvas() {
  const { t, pc, cs, hostTab, setHostTab, hostRef, now } = useApp();
  const [more, setMore] = useState(false);
  const age = daysOld(pc.lab.date, now());
  const stale = age > LAB_LIMIT;
  const newLab = cs.criteria[2].lab.date !== pc.lab.date;
  const paid = cs.fsm === "APPROVED";
  return (
    <main className="h-full flex flex-col" style={{ color: t.text }}>
      <div className="flex flex-wrap items-center gap-x-3 shrink-0" style={{ padding: "8px 16px", backgroundColor: t.panel, borderBottom: `1px solid ${t.border}`, fontSize: 12, color: t.text2 }}>
        <span className="font-semibold" style={{ color: t.text }}>Meridian Chart • Rx &amp; Order Host</span><span className="ml-auto" style={mono}>{isoDay(BASE)}</span>
      </div>
      <div ref={hostRef} className="ac-scroll flex-1">
        <div className="flex flex-col gap-5" style={{ padding: 24, maxWidth: 760, margin: "0 auto" }}>
          <section>
            <div className="flex flex-wrap items-baseline gap-x-3"><h1 className="font-bold" style={{ fontSize: 22, lineHeight: "28px" }}>{pc.name}</h1></div>
            <p className="flex flex-wrap items-center" style={{ margin: "4px 0 0", columnGap: 12, fontSize: 13, lineHeight: "20px", color: t.text2 }}>{pc.dob ? `DOB ${pc.dob} (Age ${pc.age}), ${pc.sex}` : "Demographics not included in this demo case"}
              <button type="button" aria-expanded={more} onClick={() => setMore(!more)} className="font-semibold rounded" style={{ padding: "4px 0", color: t.accent }}>{more ? "Hide coverage" : "Coverage and prescriber"}</button></p>
            {more && <div className="ac-fade" style={{ marginTop: 8 }}><Facts rows={[["MRN", `${pc.mrn} (synthetic)`], ["Plan", pc.plan], ["Billing", `BIN ${pc.bin}, PCN ${pc.pcn}, GRP ${pc.grp}`], ["Prescriber", PRESCRIBER.name], ["NPI", `${PRESCRIBER.npi} (synthetic)`]]} /></div>}
          </section>
          <div className="flex gap-2 rounded" style={{ padding: "12px 12px 12px 9px", fontSize: 13, lineHeight: "20px", color: t.text, backgroundColor: t.panel, border: `1px solid ${t.border}`, ...bar(t, paid ? "ok" : "gap") }}>
            {paid ? <CheckCircle2 size={16} color={t.ok} className="shrink-0" style={{ marginTop: 4 }} /> : <AlertTriangle size={16} color={t.gap} className="shrink-0" style={{ marginTop: 4 }} />}
            <span><b>{paid ? "Claim paid" : "Claim rejected"}:</b> {paid ? "Prior authorization on file" : pc.trigger}</span>
          </div>
          <div className="ac-tabs flex" role="tablist" aria-label="Chart sections" style={{ borderBottom: `1px solid ${t.border}` }}>
            {HOST_TABS.map(([k, l]) => (
              <button type="button" role="tab" key={k} aria-selected={hostTab === k} onClick={() => setHostTab(k)} className="inline-flex items-center gap-1 font-semibold whitespace-nowrap shrink-0" style={{ padding: "9px 9px", fontSize: 13, color: hostTab === k ? t.accent : t.text2, borderBottom: `2px solid ${hostTab === k ? t.accent : "transparent"}`, transition: "color 180ms, border-color 180ms", outlineOffset: -2 }}>{l}</button>
            ))}
          </div>
          {hostTab === "orders" && <HostOrders key={pc.id} />}
          {hostTab === "labs" && <>
            <HostCard card="a1c" title="HbA1c" right={<Chip kind={stale ? "gap" : "ok"} icon={stale ? AlertTriangle : Check}>{stale ? `Stale, ${age} days old` : `Current, ${age} days old`}</Chip>}>
              <div className="font-bold" style={{ fontSize: 30, lineHeight: "36px" }}>{pc.lab.value}%</div>
              <div style={{ marginTop: 8 }}><Facts rows={[["Collected", pc.lab.date, 1], ["LOINC", "4548-4", 1], ["Range", "4.0–5.6%"], ["Source", "FHIR Observation"]]} /></div>
              {newLab && <p style={{ margin: "12px 0 0", paddingLeft: 9, fontSize: 12, lineHeight: "16px", color: t.info, ...bar(t, "info") }}>A newer result ({cs.criteria[2].lab.value}%, {cs.criteria[2].lab.date}) arrived through AuthCare. It has not been filed to this chart.</p>}
            </HostCard>
            <HostCard card="otherlabs" title="Other results">
              {pc.labs.map(([n, v, d, hi]) => <div key={n} className="flex flex-wrap justify-between gap-x-3" style={{ padding: "8px 0", fontSize: 13, borderTop: `1px solid ${t.border}` }}><span>{n}</span><span><b style={{ color: hi ? t.gap : t.text }}>{v}{hi ? " (high)" : ""}</b> <span style={{ ...mono, fontSize: 12, color: t.text2 }}>{d}</span></span></div>)}
            </HostCard>
          </>}
          {hostTab === "fills" && <HostCard card="metformin" title="Metformin HCl 1000 mg Oral Tablet" right={<Chip kind="ok" icon={Check}>120 days</Chip>}>
            <Facts rows={[["RxNorm", "861004", 1], ["Claims", pc.fillNote], ["Source", "FHIR MedicationRequest"]]} />
            <div style={{ marginTop: 12 }}>{pc.fills.map(([d, n]) => <div key={d} className="flex justify-between" style={{ ...mono, padding: "8px 0", fontSize: 12, borderTop: `1px solid ${t.border}` }}><span>{d}</span><span style={{ color: t.text2 }}>{n} days, paid</span></div>)}</div>
          </HostCard>}
          {hostTab === "problems" && <HostCard card="condition" title="Active problems" right={<Chip kind="ok" icon={Check}>Verified</Chip>}>
            {[["E11.65", "Type 2 diabetes mellitus with hyperglycemia"], ["Z79.84", "Long term (current) use of oral hypoglycemic drugs"]].map(([code, l]) => <div key={code} className="flex gap-3" style={{ padding: "8px 0", fontSize: 13, lineHeight: "20px", borderTop: `1px solid ${t.border}` }}><b className="shrink-0" style={{ ...mono, width: 56, color: t.accent }}>{code}</b><span>{l}</span></div>)}
          </HostCard>}
          {hostTab === "notes" && <HostNotes key={pc.id} />}
        </div>
      </div>
    </main>
  );
}
