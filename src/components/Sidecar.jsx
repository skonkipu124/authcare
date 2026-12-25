import { ChevronLeft, ChevronRight, ClipboardCheck, GripVertical, Printer } from "lucide-react";
import { mono, EASE, SIDE } from "../theme.js";
import { useApp } from "../context.js";
import { tone } from "../lib/labels.js";

/* Sidecar shell: resize, rail, cross-fade */
export const RAIL = 52;
const MIN_PCT = 26;
const MAX_PCT = 38;
export const FOLD_PCT = 35;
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

export default function Sidecar({ which, shellW, children, rail, railLabel }) {
  const { side, dragging, setDragging, resizeSide, expand } = useApp();
  const t = SIDE[which];
  const { open, pct } = side[which];
  const left = which === "left";
  const inner = Math.round((shellW * pct) / 100);
  const move = (e) => {
    if (!dragging) return;
    const box = e.currentTarget.closest("[data-shell]").getBoundingClientRect();
    resizeSide(which, ((left ? e.clientX - box.left : box.right - e.clientX) / box.width) * 100);
  };
  const key = (e) => {
    const step = { ArrowLeft: left ? -1 : 1, ArrowRight: left ? 1 : -1 }[e.key];
    if (step) { e.preventDefault(); resizeSide(which, pct + step); }
  };
  const fade = (on) => ({ opacity: on ? 1 : 0, visibility: on ? "visible" : "hidden", transition: `opacity 180ms ease ${on ? "120ms" : "0ms"}, visibility 0ms linear ${on ? "0ms" : "180ms"}` });
  return <>
    <aside aria-label={railLabel} className="pointer-events-auto relative h-full shrink-0 overflow-hidden"
      style={{ width: open ? `${pct}%` : RAIL, transition: dragging ? "none" : `width 300ms ${EASE}`, backgroundColor: t.panel, [left ? "borderRight" : "borderLeft"]: `1px solid ${t.border}` }}>
        <div className="absolute top-0 bottom-0" style={{ [left ? "left" : "right"]: 0, width: inner, ...fade(open) }}>{children(inner)}</div>
        <button type="button" onClick={() => expand(which)} aria-label={`Open ${railLabel.toLowerCase()}`} title={`Open ${railLabel.toLowerCase()}`} className="ac-rail absolute top-0 bottom-0 flex flex-col items-center gap-3" style={{ [left ? "left" : "right"]: 0, width: RAIL - 1, padding: "11px 0 16px", color: t.text2, backgroundColor: t.head, outlineOffset: -3, ...fade(!open) }}>
          <span className="flex items-center justify-center" style={{ width: 30, height: 30, borderRadius: 6, color: t.text, backgroundColor: t.raised, border: `1px solid ${t.strong}` }}>{left ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}</span>
          {left ? <Printer size={19} color={t.accent} /> : <ClipboardCheck size={19} color={t.accent} />}
          {rail}
          <span className="font-semibold whitespace-nowrap" style={{ writingMode: "vertical-rl", transform: left ? "rotate(180deg)" : "none", fontSize: 13, color: t.text }}>{railLabel}</span>
        </button>
    </aside>
      {open && <div role="separator" tabIndex={0} aria-orientation="vertical" aria-label={`Resize ${railLabel}`} aria-valuemin={MIN_PCT} aria-valuemax={MAX_PCT} aria-valuenow={Math.round(pct)} data-handle={which}
        className="ac-handle pointer-events-auto absolute top-0 bottom-0 flex items-center justify-center" style={{ [left ? "left" : "right"]: `calc(${pct}% - 8px)`, width: 16, cursor: "col-resize", touchAction: "none", zIndex: 10 }}
        onKeyDown={key} onPointerMove={move} onPointerUp={() => setDragging(false)} onPointerCancel={() => setDragging(false)}
        onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDragging(true); }}>
        <span className="ac-grip flex items-center justify-center rounded" style={{ width: 13, height: 36, backgroundColor: t.raised, color: t.text2, border: `1px solid ${t.strong}`, transition: "background-color 180ms" }}><GripVertical size={11} /></span>
      </div>}
  </>;
}
