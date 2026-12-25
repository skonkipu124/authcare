import { useState } from "react";
import { Activity, Lock, User, X } from "lucide-react";
import { SANS } from "../theme.js";
import { useApp } from "../context.js";
import { clockTime, isoDay, niceDay } from "../lib/time.js";
import { PATIENTS } from "../data/patients.js";
import { REQUESTS } from "../data/requests.js";
import { ROLE, human } from "../lib/labels.js";
import { isHuman } from "../state/reducer.js";
import { Chip, IconBtn, Segmented } from "./ui.jsx";
import { useDialog } from "../hooks/useDialog.js";

export default function AuditDrawer() {
  const { t, s, setAuditOpen } = useApp();
  const ref = useDialog(() => setAuditOpen(false));
  const [who, setWho] = useState("all");
  const rows = [...s.audit].reverse().filter((e) => who === "all" || (who === "human") === isHuman(e.role));
  return (
    <div className="ac-fade absolute inset-0 flex justify-end" style={{ zIndex: 50, backgroundColor: t.scrim }} onClick={(e) => { if (e.target === e.currentTarget) setAuditOpen(false); }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Activity log" className="ac-drawer h-full w-full flex flex-col" style={{ maxWidth: 440, backgroundColor: t.panel, color: t.text, borderLeft: `1px solid ${t.border}`, boxShadow: t.shadow, outline: "none" }}>
        <header className="shrink-0" style={{ padding: 16, borderBottom: `1px solid ${t.border}` }}>
          <div className="flex items-center gap-2"><h2 className="font-bold flex-1" style={{ fontSize: 17 }}>Activity log</h2><IconBtn icon={X} label="Close activity log" onClick={() => setAuditOpen(false)} /></div>
          <p className="flex items-center gap-1" style={{ margin: "4px 0 12px", fontSize: 12, color: t.text2 }}><Lock size={12} />A permanent record. Nothing here can be edited or deleted.</p>
          <Segmented full label="Who did it" value={who} onChange={setWho} options={[["all", "All"], ["human", "People"], ["auto", "Automated"]]} />
        </header>
        <ol className="ac-scroll flex-1" style={{ margin: 0, padding: "4px 16px 16px", listStyle: "none" }}>
          {rows.map((e) => (
            <li key={e.seq} style={{ padding: "12px 0", borderBottom: `1px solid ${t.border}` }}>
              <div className="flex items-center gap-2" style={{ fontSize: 12, color: t.text2 }}><span>{niceDay(isoDay(e.at))}, {clockTime(e.at)}</span><span className="ml-auto" style={{ fontFamily: SANS }}><Chip kind={isHuman(e.role) ? "accent" : "plain"} icon={isHuman(e.role) ? User : Activity}>{ROLE[e.role] || e.role}</Chip></span></div>
              <div className="font-semibold" style={{ marginTop: 4, fontSize: 13, lineHeight: "20px" }}>{e.action}</div>
              <div style={{ marginTop: 4, fontSize: 12, lineHeight: "16px", color: t.text2, overflowWrap: "anywhere" }}>{REQUESTS[e.entity] ? `${PATIENTS[REQUESTS[e.entity].patient].name}, ${REQUESTS[e.entity].order.brief}` : e.entity}{/^[A-Z_]+$/.test(e.to) ? `, now ${human(e.to).toLowerCase()}` : ""}</div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
