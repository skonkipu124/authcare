import { ChevronLeft, ChevronRight, ClipboardCheck, GripVertical, Inbox } from "lucide-react";
import { mono, EASE } from "../theme.js";
import { useApp } from "../context.js";

/* Sidecar shell: resize, rail, cross-fade */
export const RAIL = 52;
const INSET = 10;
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
      <circle cx="17" cy="17" r={r} fill="none" stroke={t.navRaised} strokeWidth="4" />
      <circle cx="17" cy="17" r={r} fill="none" stroke={done === total ? "#7CCB80" : t.navAccent} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(len * done) / total} ${len}`} transform="rotate(-90 17 17)" style={{ transition: "stroke-dasharray 400ms" }} />
      <text x="17" y="21" textAnchor="middle" fontSize="11" fontWeight="700" fill={t.headText}>{done}</text>
    </svg>
  );
}

export function RailBadge({ kind, n, label }) {
  const { t } = useApp();
  return <span title={label} className="flex items-center justify-center rounded font-bold" style={{ ...mono, color: "#FFFFFF", backgroundColor: t.fill[kind], fontSize: 12, minWidth: 26, height: 26 }}>{n}</span>;
}

export default function Sidecar({ which, shellW, children, rail, railLabel }) {
  const { t, side, dragging, setDragging, resizeSide, expand } = useApp();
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
    <aside aria-label={left ? "Intake Triage" : "Prior Auth Workspace"} className="pointer-events-auto relative h-full shrink-0 overflow-hidden"
      style={{ width: open ? `${pct}%` : RAIL, transition: dragging ? "none" : `width 300ms ${EASE}`, backgroundColor: left ? t.panel : "transparent", borderRight: left ? `1px solid ${t.border}` : 0 }}>
        <div className="absolute top-0 bottom-0" style={{ [left ? "left" : "right"]: 0, width: inner, padding: left ? 0 : INSET, ...fade(open) }}><div className="h-full overflow-hidden" style={left ? undefined : { borderRadius: 12, boxShadow: `0 0 0 1px ${t.border}, 0 2px 10px rgba(27,24,34,.14)` }}>{children(left ? inner : inner - INSET * 2)}</div></div>
        <button type="button" onClick={() => expand(which)} aria-label={`Expand ${railLabel}`} className={`${left ? "ac-soft" : "ac-dark"} absolute flex flex-col items-center gap-3`} style={{ top: left ? 0 : INSET, bottom: left ? 0 : INSET, [left ? "left" : "right"]: left ? 0 : INSET, width: left ? RAIL - 1 : RAIL - INSET, borderRadius: left ? 0 : 12, padding: "16px 0", color: left ? t.text2 : t.headText, backgroundColor: left ? t.panel : t.head, outlineOffset: -3, ...fade(!open) }}>
          {left ? <Inbox size={19} color={t.accent} /> : <ClipboardCheck size={19} color={t.navAccent} />}
          {rail}
          <span className="font-semibold whitespace-nowrap" style={{ writingMode: "vertical-rl", transform: left ? "rotate(180deg)" : "none", fontSize: 13, color: left ? t.text : t.headText }}>{railLabel}</span>
          <span className="mt-auto">{left ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}</span>
        </button>
    </aside>
      {open && <div role="separator" tabIndex={0} aria-orientation="vertical" aria-label={`Resize ${railLabel}`} aria-valuemin={MIN_PCT} aria-valuemax={MAX_PCT} aria-valuenow={Math.round(pct)} data-handle={which}
        className="ac-handle pointer-events-auto absolute top-0 bottom-0 flex items-center justify-center" style={{ [left ? "left" : "right"]: `calc(${pct}% - 8px)`, width: 16, cursor: "col-resize", touchAction: "none", zIndex: 10 }}
        onKeyDown={key} onPointerMove={move} onPointerUp={() => setDragging(false)} onPointerCancel={() => setDragging(false)}
        onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDragging(true); }}>
        <span className="ac-grip flex items-center justify-center rounded" style={{ width: 13, height: 36, backgroundColor: t.panel, color: t.text2, border: `1px solid ${t.strong}`, transition: "background-color 180ms" }}><GripVertical size={11} /></span>
      </div>}
  </>;
}
