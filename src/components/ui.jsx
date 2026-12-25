import { useEffect, useState } from "react";
import { CheckCircle2, ChevronRight, Clock, Loader2 } from "lucide-react";
import { mono, clock, EASE, cssVars } from "../theme.js";
import { Ctx, useApp } from "../context.js";
import { tone } from "../lib/labels.js";

/* Deep blue header. Everything inside reads the header tokens, so shared controls keep their contrast. */
export function BarTheme({ children }) {
  const app = useApp();
  return <Ctx.Provider value={{ ...app, t: app.t.bar }}><div style={cssVars(app.t.bar)}>{children}</div></Ctx.Provider>;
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

export function Btn({ kind = "secondary", icon: Icon, spin, small, full, children, style, ...rest }) {
  const { t } = useApp();
  const looks = {
    primary: { backgroundColor: t.accent, color: t.accentInk, border: `1px solid ${t.accent}` },
    secondary: { backgroundColor: t.panel, color: t.text, border: `1px solid ${t.strong}` },
    demo: { backgroundColor: t.panel, color: t.info, border: `1px dashed ${t.info}` },
    danger: { backgroundColor: t.panel, color: t.bad, border: `1px solid ${t.bad}66` },
  }[kind];
  return (
    <button type="button" {...rest}
      className={`ac-press ${kind === "primary" ? "ac-solid" : "ac-soft"} inline-flex items-center justify-center gap-2 rounded-md font-semibold ${full ? "w-full" : ""}`}
      style={{ ...looks, fontSize: small ? 12 : 13, lineHeight: "20px", whiteSpace: "nowrap", padding: small ? "4px 12px" : "8px 16px", ...style }}>
      {Icon && <Icon size={small ? 13 : 15} className={`shrink-0 ${spin ? "ac-spin" : ""}`} aria-hidden="true" />}{children}
    </button>
  );
}

export function IconBtn({ icon: Icon, label, badge, style, ...rest }) {
  const { t } = useApp();
  return (
    <button type="button" aria-label={label} title={label} {...rest} className="ac-press ac-soft relative inline-flex items-center justify-center rounded-md shrink-0"
      style={{ width: 32, height: 32, color: t.text2, backgroundColor: t.panel, border: `1px solid ${t.border}`, ...style }}>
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
      <span aria-hidden="true" className="absolute rounded-md" style={{ top: 0, bottom: 0, left: 0, width: `${100 / options.length}%`, transform: `translateX(${i * 100}%)`, transition: `transform 300ms ${EASE}`, backgroundColor: t.accentBg, border: `1px solid ${t.accent}` }} />
      {options.map(([v, a, b]) => (
        <button type="button" key={v} aria-pressed={v === value} aria-label={b ? `${a}: ${b}` : a} onClick={() => onChange(v)} className="relative rounded-md whitespace-nowrap overflow-hidden"
          style={{ padding: "4px 12px", color: v === value ? t.accent : t.text2, transition: "color 200ms" }}>
          <span className="block font-semibold truncate" style={{ fontSize: 12, lineHeight: "16px" }}>{a}</span>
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
      <div className="flex items-center gap-2 font-semibold" style={{ padding: "8px 12px", fontSize: 12, color: c }}>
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
  const p = (n) => String(n).padStart(2, "0");
  return (
    <span className="inline-flex items-center gap-1 rounded-md font-bold" style={{ ...clock, ...tone(t, "bad"), border: `1px solid ${t.bad}66`, fontSize: 11, lineHeight: "16px", padding: "0 8px" }}>
      <Clock size={12} aria-hidden="true" />{left ? `${p(Math.floor(left / 3600))}:${p(Math.floor(left / 60) % 60)}:${p(left % 60)} remaining` : "SLA window passed"}
    </span>
  );
}
