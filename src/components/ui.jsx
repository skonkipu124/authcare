import { useEffect, useState } from "react";
import { CheckCircle2, ChevronRight, Clock, Loader2, Search, X } from "lucide-react";
import { mono, clock, EASE, SIDE, cssVars } from "../theme.js";
import { Ctx, useApp } from "../context.js";
import { tone } from "../lib/labels.js";

/* Charcoal header. Everything inside reads the header tokens, so shared controls keep their contrast. */
export function BarTheme({ children }) {
  const app = useApp();
  return <Ctx.Provider value={{ ...app, t: app.t.bar }}><div style={cssVars(app.t.bar)}>{children}</div></Ctx.Provider>;
}

/* Everything inside a side panel reads that panel's tint. */
export function SideTheme({ side, children }) {
  const app = useApp();
  return <Ctx.Provider value={{ ...app, t: SIDE[side] }}><div className="h-full" style={cssVars(SIDE[side])}>{children}</div></Ctx.Provider>;
}

/* Side panel header. Opening and closing belongs to the arrow bar in Sidecar. */
export function PanelHead({ icon: Icon, title, detail, children }) {
  const { t } = useApp();
  return (
    <header className="shrink-0 flex items-center gap-3" style={{ height: 44, padding: "0 16px", backgroundColor: t.head, color: t.text }}>
      <Icon size={16} color={t.accent} aria-hidden="true" className="shrink-0" />
      <h2 className="font-semibold flex-1 truncate" style={{ fontSize: 14 }}>{title}{detail && <span className="font-medium" style={{ marginLeft: 10, fontSize: 12, color: t.text2 }}>{detail}</span>}</h2>
      {children}
    </header>
  );
}

/* Dot plus words: a quieter status than a filled label. */
export function Status({ kind, children }) {
  const { t } = useApp();
  return <span className="inline-flex items-center gap-2 font-medium" style={{ fontSize: 11, lineHeight: "16px", color: kind === "plain" ? t.text2 : t[kind] }}><span aria-hidden="true" className="rounded-full shrink-0" style={{ width: 7, height: 7, backgroundColor: t.edge[kind] }} />{children}</span>;
}

/* The bar at the start of a row, in the color of its status. The words beside it say the same. */
export function LevelBar({ kind }) {
  const { t } = useApp();
  return <span aria-hidden="true" data-level={kind} className="absolute" style={{ left: 7, top: 8, bottom: 8, width: 5, borderRadius: 3, backgroundColor: t.edge[kind] }} />;
}

/* Icon on a solid square, colored by meaning. */
export function Tile({ kind, icon: Icon, size = 28, label }) {
  const { t } = useApp();
  const [backgroundColor, color] = t.tile[kind];
  return <span className="inline-flex items-center justify-center shrink-0" style={{ color, backgroundColor, width: size, height: size, borderRadius: 7 }}><Icon size={Math.round(size * 0.57)} aria-label={label} aria-hidden={label ? undefined : "true"} /></span>;
}

export function Chip({ kind = "plain", icon: Icon, children, onClick, title, code }) {
  const { t } = useApp();
  const c = tone(t, kind);
  const style = { ...c, border: `1px solid ${kind === "plain" ? t.border : `${c.color}45`}`, fontSize: 11, lineHeight: "16px", padding: "0 8px", ...(code ? mono : null) };
  const cls = "inline-flex items-center gap-1 rounded font-medium text-left";
  const body = <>{Icon && <Icon size={12} className="shrink-0" aria-hidden="true" />}<span>{children}</span></>;
  return onClick
    ? <button type="button" className={`${cls} ac-press ac-tap`} style={style} onClick={onClick} title={title}>{body}<ChevronRight size={11} className="shrink-0" aria-hidden="true" /></button>
    : <span className={cls} style={style} title={title}>{body}</span>;
}

/* Text does the work. Only main, demo and destructive buttons carry an icon. */
export function Btn({ kind = "secondary", icon: Icon, spin, small, full, children, style, ...rest }) {
  const { t } = useApp();
  const looks = {
    primary: { backgroundColor: t.accent, color: t.accentInk, border: `1px solid ${t.accent}` },
    secondary: { backgroundColor: t.raised, color: t.text, border: `1px solid ${t.strong}` },
    demo: { backgroundColor: t.raised, color: t.info, border: `1px dashed ${t.info}` },
    danger: { backgroundColor: t.raised, color: t.bad, border: `1px solid ${t.bad}66` },
  }[kind];
  return (
    <button type="button" {...rest}
      className={`ac-press ${kind === "primary" ? "ac-solid" : "ac-soft"} inline-flex items-center justify-center gap-2 rounded-md font-semibold ${full ? "w-full" : ""}`}
      style={{ ...looks, fontSize: small ? 11 : 12, lineHeight: "18px", whiteSpace: "nowrap", padding: small ? "3px 10px" : "6px 12px", ...style }}>
      {Icon && (kind !== "secondary" || spin) && <Icon size={small ? 12 : 14} className={`shrink-0 ${spin ? "ac-spin" : ""}`} aria-hidden="true" />}{children}
    </button>
  );
}

export function IconBtn({ icon: Icon, label, badge, style, ...rest }) {
  const { t } = useApp();
  return (
    <button type="button" aria-label={label} title={label} {...rest} className="ac-press ac-soft relative inline-flex items-center justify-center rounded-md shrink-0"
      style={{ width: 32, height: 32, color: t.text2, backgroundColor: t.raised, border: `1px solid ${t.border}`, ...style }}>
      <Icon size={16} aria-hidden="true" />
      {badge != null && <span className="absolute rounded font-bold" style={{ ...mono, top: -8, right: -8, minWidth: 18, padding: "0 4px", fontSize: 11, lineHeight: "16px", textAlign: "center", backgroundColor: t.panel, color: t.accent, border: `1px solid ${t.strong}` }}>{badge}</span>}
    </button>
  );
}

/* Segmented control with a sliding thumb. Options: [value, line1, line2] */
export function Segmented({ label, options, value, onChange, full }) {
  const { t } = useApp();
  const i = Math.max(0, options.findIndex((o) => o[0] === value));
  return (
    <div role="group" aria-label={label} className={`relative grid rounded-md ${full ? "w-full" : ""}`} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`, backgroundColor: t.sub, border: `1px solid ${t.border}` }}>
      <span aria-hidden="true" className="absolute rounded-md" style={{ top: 0, bottom: 0, left: 0, width: `${100 / options.length}%`, transform: `translateX(${i * 100}%)`, transition: `transform 300ms ${EASE}`, backgroundColor: t.raised, border: `1px solid ${t.accent}` }} />
      {options.map(([v, a, b]) => (
        <button type="button" key={v} aria-pressed={v === value} aria-label={b ? `${a}: ${b}` : a} onClick={() => onChange(v)} className="relative rounded-md whitespace-nowrap overflow-hidden"
          style={{ padding: "5px 10px", color: v === value ? t.accent : t.text2, transition: "color 200ms" }}>
          <span className="block font-semibold truncate" style={{ fontSize: 11, lineHeight: "16px" }}>{a}</span>
          {b && <span className="block truncate" style={{ fontSize: 11, lineHeight: "16px" }}>{b}</span>}
        </button>
      ))}
    </div>
  );
}

export function AiStrip({ ai }) {
  const { t } = useApp();
  if (!ai) return null;
  const c = ai.done ? t.ok : t.accent;
  return (
    <div role="status" className="ac-fade rounded-lg overflow-hidden" style={{ border: `1px solid ${c}55`, backgroundColor: ai.done ? t.okBg : t.accentBg }}>
      <div className="flex items-center gap-2 font-semibold" style={{ padding: "8px 12px", fontSize: 11, color: c }}>
        {ai.done ? <CheckCircle2 size={14} /> : <Loader2 size={14} className="ac-spin" />}{ai.label}
      </div>
      {!ai.done && <div style={{ height: 3, backgroundImage: `linear-gradient(90deg, transparent, ${t.accent}, transparent)`, backgroundSize: "200% 100%", animation: "acShimmer 1100ms linear infinite" }} />}
    </div>
  );
}

export function SlaTimer({ deadline }) {
  const { t, now } = useApp();
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(i); }, []);
  const left = Math.max(0, Math.floor((deadline - now()) / 1000));
  return (
    <span className="inline-flex items-center gap-1 rounded-md font-bold" style={{ ...clock, ...tone(t, "bad"), border: `1px solid ${t.bad}66`, fontSize: 11, lineHeight: "18px", padding: "0 8px" }}>
      <Clock size={12} aria-hidden="true" />{left ? `${Math.floor(left / 3600)} h ${Math.floor(left / 60) % 60} min to respond` : "Response overdue"}
    </span>
  );
}

export function SearchBox({ id, label, value, onChange, onFocus }) {
  const { t } = useApp();
  return (
    <div className="ac-find flex items-center gap-2 w-full min-w-0 shrink-0" style={{ borderRadius: 6, padding: "0 10px", height: 32, backgroundColor: t.raised, border: `1px solid ${t.field}` }}>
      <Search size={15} color={t.muted} aria-hidden="true" className="shrink-0" />
      <input id={id} aria-label={label} placeholder={label} value={value} onFocus={onFocus} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") onChange(""); }} className="flex-1 min-w-0" style={{ fontSize: 13, border: 0, backgroundColor: "transparent", color: t.text }} />
      {value && <button type="button" aria-label="Clear search" onClick={() => onChange("")} className="flex items-center justify-center shrink-0" style={{ width: 24, height: 24, color: t.text2 }}><X size={14} /></button>}
    </div>
  );
}
