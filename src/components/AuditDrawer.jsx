import { useState } from "react";
import { Activity, Lock, User, X } from "lucide-react";
import { SANS } from "../theme.js";
import { useApp } from "../context.js";
import { clockTime, isoDay, niceDay } from "../lib/time.js";
import { orderOf, titleOf } from "../lib/records.js";
import { ROLE, human } from "../lib/labels.js";
import { isHuman } from "../state/reducer.js";
import { Chip, IconBtn, Segmented } from "./ui.jsx";
import { useDialog } from "../hooks/useDialog.js";

export default function AuditDrawer() {
  const { t, s, setAuditOpen, setView, openRecord, openRequest, openDoc } = useApp();
  const ref = useDialog(() => setAuditOpen(false));
  const [who, setWho] = useState("all");
  /* What a row is about, and how to open it. */
  const about = (id) => {
    const rec = s.records[id];
    const cs = s.cases[id];
    const fax = s.queue.find((q) => q.id === id);
    if (rec) return { name: rec.type === "patient" ? rec.name : `${s.records[rec.pid].name}, ${titleOf(rec)}`, open: rec.removed ? null : () => openRecord(id) };
    if (cs) return { name: `${s.records[cs.patient].name}, ${orderOf(s.records, cs).brief}`, open: () => openRequest(id) };
    return fax ? { name: `${fax.title}, ${id}`, open: () => openDoc(id, 1) } : { name: id };
  };
  const rows = [...s.audit].reverse().filter((e) => who === "all" || (who === "human") === isHuman(e.role));
  return (
    <div className="ac-fade absolute inset-0 flex justify-end" style={{ zIndex: 50, backgroundColor: t.scrim }} onClick={(e) => { if (e.target === e.currentTarget) setAuditOpen(false); }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Audit log" className="ac-drawer h-full w-full flex flex-col" style={{ maxWidth: 440, backgroundColor: t.panel, color: t.text, borderLeft: `1px solid ${t.border}`, boxShadow: t.shadow, outline: "none" }}>
        <header className="shrink-0" style={{ padding: 16, borderBottom: `1px solid ${t.border}` }}>
          <div className="flex items-center gap-2"><h2 className="font-bold flex-1" style={{ fontSize: 16 }}>Audit log</h2><IconBtn icon={X} label="Close audit log" onClick={() => setAuditOpen(false)} /></div>
          <p className="flex items-center gap-1" style={{ margin: "4px 0 12px", fontSize: 13, color: t.text2 }}><Lock size={12} />Read-only. Entries cannot be edited or deleted.</p>
          <Segmented full label="User type" value={who} onChange={setWho} options={[["all", "All"], ["human", "Users"], ["auto", "System"]]} />
        </header>
        <ol className="ac-scroll flex-1" style={{ margin: 0, padding: "4px 16px 16px", listStyle: "none" }}>
          {rows.map((e) => {
            const { name, open } = about(e.entity);
            return (
              <li key={e.seq} style={{ padding: "12px 0", borderBottom: `1px solid ${t.border}` }}>
                <div className="flex items-center gap-2" style={{ fontSize: 13, color: t.text2 }}><span>{niceDay(isoDay(e.at))}, {clockTime(e.at)}</span><span className="ml-auto" style={{ fontFamily: SANS }}><Chip kind={isHuman(e.role) ? "accent" : "plain"} icon={isHuman(e.role) ? User : Activity}>{ROLE[e.role] || e.role}</Chip></span></div>
                <div className="font-semibold" style={{ marginTop: 4, fontSize: 14, lineHeight: "20px" }}>{e.action}{/^[A-Z_]+$/.test(e.to) && !["SAVED", "REFILLED", "REMOVED", "RESTORED"].includes(e.to) && <span className="font-medium" style={{ color: t.text2 }}>, now {human(e.to).toLowerCase()}</span>}</div>
                {open
                  ? <button type="button" onClick={() => { setAuditOpen(false); setView("specialist"); open(); }} className="ac-tap font-medium text-left" style={{ fontSize: 13, lineHeight: "18px", color: t.accent, overflowWrap: "anywhere" }}>{name}</button>
                  : <div style={{ marginTop: 4, fontSize: 13, lineHeight: "18px", color: t.text2, overflowWrap: "anywhere" }}>{name}</div>}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
