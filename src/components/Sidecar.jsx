import { useRef } from "react";
import { ChevronLeft, ChevronRight, ClipboardCheck, Printer } from "lucide-react";
import { mono, stencil, EASE, SIDE } from "../theme.js";
import { useApp } from "../context.js";
import { tone } from "../lib/labels.js";

/* Side panel shell: arrow bar, resize, cross-fade */
export const RAIL = 56;
/* The section name on a closed strip. The sign-in page lands its own copy exactly on it. */
export const STRIP_NAME = { fontSize: 27, opacity: 0.6 };
const BAR = 28;
const DRAG_START = 5;
const MIN_PCT = 26;
const MAX_PCT = 38;
export const BOTH_PCT = 35;
export const clampPct = (p) => Math.min(MAX_PCT, Math.max(MIN_PCT, p));

export function Ring({ done, total }) {
  const { t } = useApp();
  const r = 13;
  const len = 2 * Math.PI * r;
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
      <circle cx="17" cy="17" r={r} fill="none" stroke={t.border} strokeWidth="4" />
      <circle cx="17" cy="17" r={r} fill="none" stroke={done === total ? t.ok : t.accent} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(len * done) / total} ${len}`} transform="rotate(-90 17 17)" style={{ transition: "stroke-dasharray 400ms" }} />
      <text x="17" y="21" textAnchor="middle" fontSize="11" fontWeight="700" fill={t.text}>{done}</text>
    </svg>
  );
}

export function RailBadge({ kind, n, label }) {
  const { t } = useApp();
  return <span title={label} className="flex items-center justify-center rounded font-bold" style={{ ...mono, ...tone(t, kind), border: `1px solid ${tone(t, kind).color}66`, fontSize: 12, minWidth: 26, height: 26 }}>{n}</span>;
}

/* One button per panel, on the edge that faces the patient area. Open, it is a slim bar with an arrow.
   Closed, it is a strip with the counts, the name and a tall striped arrow area. A click anywhere opens or closes the panel, a drag resizes it. The same element serves both states, so focus is never lost. */
function ArrowBar({ which, name, rail }) {
  const { side, dragging, setDragging, resizeSide, expand, fold } = useApp();
  const t = SIDE[which];
  const { open, pct } = side[which];
  const left = which === "left";
  const drag = useRef(null);
  const moved = useRef(false);
  const Arrow = left === open ? ChevronLeft : ChevronRight;
  const Icon = left ? Printer : ClipboardCheck;
  const label = `${open ? "Close" : "Open"} ${name.toLowerCase()}`;
  const down = (e) => {
    moved.current = false;
    if (!open || e.button !== 0) return;
    drag.current = { x: e.clientX, pct, shell: e.currentTarget.closest("[data-shell]").getBoundingClientRect().width };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.x) * (left ? 1 : -1);
    if (!moved.current && Math.abs(dx) < DRAG_START) return;
    if (!moved.current) { moved.current = true; setDragging(true); }
    resizeSide(which, d.pct + (dx / d.shell) * 100);
  };
  const end = () => { drag.current = null; setDragging(false); };
  const click = () => {
    if (moved.current) { moved.current = false; return; }
    (open ? fold : expand)(which);
  };
  const key = (e) => {
    const step = { ArrowLeft: left ? -1 : 1, ArrowRight: left ? 1 : -1 }[e.key];
    if (e.key === "Enter" || e.key === " ") moved.current = false;
    if (open && step) { e.preventDefault(); resizeSide(which, pct + step); }
  };
  return (
    <button type="button" aria-expanded={open} aria-label={label} title={open ? `${label} (drag to resize)` : label}
      aria-description={open ? "Use the left and right arrow keys to resize" : undefined}
      onClick={click} onKeyDown={key} onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      className="ac-bar absolute top-0 bottom-0 flex flex-col items-center"
      style={{ [left ? "right" : "left"]: 0, width: open ? BAR : RAIL, paddingTop: open ? 0 : 16, backgroundColor: t.head, color: t.text, touchAction: "none", cursor: dragging ? "col-resize" : "pointer", outlineOffset: -3, transition: dragging ? "none" : `width 300ms ${EASE}` }}>
      {!open && <>
        <span className="flex flex-col items-center gap-3 shrink-0"><Icon size={20} color={t.accent} aria-hidden="true" />{rail}</span>
        <span data-strip-name={which} className="uppercase whitespace-nowrap shrink-0" style={{ ...stencil, ...STRIP_NAME, writingMode: "vertical-rl", transform: left ? "rotate(180deg)" : "none", margin: "16px 0", lineHeight: "32px" }}>{name}</span>
      </>}
      <span className="ac-fill flex flex-1 min-h-0 items-center justify-center" style={open ? { width: "100%", color: t.accent } : { width: "100%", color: t.accent, backgroundImage: `repeating-linear-gradient(${left ? 135 : 45}deg, ${t.stripes[0]} 0 7px, ${t.stripes[1]} 7px 14px)` }}><Arrow size={open ? 26 : 34} strokeWidth={2.75} className="shrink-0" aria-hidden="true" /></span>
    </button>
  );
}

export default function Sidecar({ which, shellW, children, rail, railLabel }) {
  const { side, dragging } = useApp();
  const t = SIDE[which];
  const { open, pct } = side[which];
  const inner = Math.round((shellW * pct) / 100) - BAR;
  return (
    <aside aria-label={railLabel} className="pointer-events-auto relative h-full shrink-0 overflow-hidden"
      style={{ width: open ? `${pct}%` : RAIL, transition: dragging ? "none" : `width 300ms ${EASE}`, backgroundColor: t.panel }}>
      <div className="absolute top-0 bottom-0" style={{ [which]: 0, width: inner, opacity: open ? 1 : 0, visibility: open ? "visible" : "hidden", transition: `opacity 180ms ease ${open ? "120ms" : "0ms"}, visibility 0ms linear ${open ? "0ms" : "180ms"}` }}>{children(inner)}</div>
      <ArrowBar which={which} name={railLabel} rail={rail} />
    </aside>
  );
}
