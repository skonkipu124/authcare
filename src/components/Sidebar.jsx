import { useState } from "react";
import { ChevronDown, ClipboardCheck, Compass, History, Inbox, Link2, Moon, MoreHorizontal, RotateCcw, Server, Stethoscope, Sun } from "lucide-react";
import { mono } from "../theme.js";
import { useApp } from "../context.js";
import { CASES } from "../data/fixtures.js";
import { useDialog } from "../hooks/useDialog.js";
import { FILTERS } from "./IntakePanel.jsx";

export const NAV_OPEN = 226;
export const NAV_RAIL = 70;

function Item({ icon: Icon, badge, label, sub, aria, count, on, expanded, onClick }) {
  const { t, navOpen } = useApp();
  return (
    <button type="button" aria-label={aria || label} title={navOpen ? undefined : [label, sub].filter(Boolean).join(": ")} aria-pressed={on} aria-expanded={expanded} onClick={onClick}
      className={`ac-press ac-nav relative w-full flex items-center text-left ${navOpen ? "" : "justify-center"}`}
      style={{ gap: 10, minHeight: sub && navOpen ? 44 : 38, padding: navOpen ? "4px 10px" : 0, borderRadius: 8, color: on ? t.navAccent : t.navText, backgroundColor: on ? "rgba(51,181,245,.13)" : undefined }}>
      {badge ? <span aria-hidden="true" className="flex items-center justify-center rounded-full font-semibold shrink-0" style={{ width: 26, height: 26, fontSize: 11, color: on ? "#06283A" : t.navText, backgroundColor: on ? t.navAccent : t.navRaised }}>{badge}</span> : Icon && <Icon size={17} className="shrink-0" aria-hidden="true" />}
      {navOpen && <span className="flex-1 min-w-0">
        <span className="block font-medium truncate" style={{ fontSize: 13, lineHeight: "18px" }}>{label}</span>
        {sub && <span className="block truncate" style={{ fontSize: 11, lineHeight: "15px", color: t.navMuted }}>{sub}</span>}
      </span>}
      {count != null && (navOpen
        ? <span className="font-medium text-center" style={{ ...mono, minWidth: 22, padding: "0 5px", borderRadius: 4, fontSize: 11, lineHeight: "18px", color: t.navText, backgroundColor: t.navRaised }}>{count}</span>
        : <span className="absolute font-semibold text-center" style={{ ...mono, top: -2, right: 0, minWidth: 18, padding: "0 4px", borderRadius: 4, fontSize: 11, lineHeight: "16px", color: t.navText, backgroundColor: t.navRaised }}>{count}</span>)}
    </button>
  );
}

function Group({ title, children }) {
  const { t, navOpen } = useApp();
  return (
    <div role="group" aria-label={title} style={{ padding: navOpen ? "10px 8px" : "8px 6px" }}>
      {navOpen && title && <div aria-hidden="true" className="font-medium" style={{ padding: "0 10px 4px", fontSize: 11, lineHeight: "18px", letterSpacing: ".04em", color: t.navMuted }}>{title}</div>}
      <div className="flex flex-col" style={{ gap: 2 }}>{children}</div>
    </div>
  );
}

/* `after` runs once a choice is made, so the phone drawer can close itself. */
function NavContent({ after }) {
  const { t, s, navOpen, narrow, side, view, caseId, switchCase, mode, setMode, chip, pickFilter, reveal, setModal, setAuditOpen, guide, setGuide, isDark, setDark, onReset } = useApp();
  const [more, setMore] = useState(false);
  const go = (fn) => () => { fn(); if (after) after(); };
  const onQueue = narrow ? view === "queue" : side.left.open;
  const onPa = narrow ? view === "pa" : side.right.open;
  const fresh = s.queue.filter((q) => q.status === "NEW").length;
  return (
    <nav aria-label="Main" className="ac-dark ac-scroll h-full flex flex-col" style={{ borderRadius: 14, backgroundColor: t.nav, color: t.navText, scrollbarColor: `${t.navRaised} transparent` }}>
      <div className={`flex items-center shrink-0 ${navOpen ? "" : "justify-center"}`} style={{ gap: 10, height: 64, padding: navOpen ? "0 18px" : 0 }}>
        <svg width="26" height="26" viewBox="0 0 28 28" className="shrink-0" role="img" aria-label="AuthCare"><rect width="28" height="28" rx="7" fill={t.navAccent} /><path d="M7 14.5l4.5 4.5L21 9" fill="none" stroke="#1B1822" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {navOpen && <span className="font-bold" style={{ fontSize: 17 }}>AuthCare</span>}
      </div>
      <Group title="Workspace">
        <Item icon={ClipboardCheck} label="Prior auth" on={onPa} onClick={go(() => reveal("pa"))} />
        <Item icon={Inbox} label="Intake" count={fresh || null} on={onQueue && (!chip || !navOpen)} onClick={go(() => pickFilter(null))} />
        {navOpen && onQueue && <div className="ac-fade flex flex-col" style={{ gap: 2, paddingLeft: 27 }}>
          {FILTERS.map(([k, l, test]) => <Item key={k} label={l.replace(" (HITL)", "")} count={s.queue.filter(test).length} on={chip === k} onClick={go(() => pickFilter(k))} />)}
        </div>}
      </Group>
      <Group title="Cases">
        {Object.values(CASES).map((c) => <Item key={c.id} badge={c.name.split(" ").map((w) => w[0]).join("")} label={c.name} on={caseId === c.id} onClick={go(() => switchCase(c.id))} />)}
      </Group>
      <div className="mt-auto" />
      <Group>
        <Item icon={more ? ChevronDown : MoreHorizontal} label="More" expanded={more} onClick={() => setMore(!more)} />
        {more && <div className="ac-fade flex flex-col" style={{ gap: 2 }}>
          <Item icon={Link2} label="Phase 1" sub="Sidecar Wrapper" aria="Phase 1: Sidecar Wrapper" on={mode === "p1"} onClick={go(() => setMode("p1"))} />
          <Item icon={Server} label="Phase 2" sub="Direct FHIR PAS API" aria="Phase 2: Direct FHIR PAS API" on={mode === "p2"} onClick={go(() => setMode("p2"))} />
          <Item icon={Stethoscope} label="Prescriber View" onClick={go(() => setModal(true))} />
          <Item icon={History} label="Audit Log" onClick={go(() => setAuditOpen(true))} />
          {!guide && <Item icon={Compass} label="Show guide" onClick={go(() => setGuide(true))} />}
          <Item icon={isDark ? Sun : Moon} label={isDark ? "Light mode" : "Dark mode"} aria={isDark ? "Switch to light mode" : "Switch to dark mode"} onClick={() => setDark(!isDark)} />
          <Item icon={RotateCcw} label="Reset Demo" onClick={onReset} />
        </div>}
      </Group>
    </nav>
  );
}

export default function Sidebar() {
  const { t, navOpen } = useApp();
  return <div className="shrink-0" style={{ width: navOpen ? NAV_OPEN : NAV_RAIL, padding: "10px 0 10px 10px", backgroundColor: t.panel }}><NavContent /></div>;
}

export function MenuDrawer() {
  const { t, setMenu } = useApp();
  const close = () => setMenu(false);
  const ref = useDialog(close);
  return (
    <div className="ac-fade absolute inset-0" style={{ zIndex: 50, padding: 8, backgroundColor: t.scrim }} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Menu" className="ac-bench h-full" style={{ width: 264, outline: "none" }}><NavContent after={close} /></div>
    </div>
  );
}
