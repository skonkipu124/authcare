import { useEffect, useState } from "react";
import { CheckCircle2, ChevronRight, Clock, Loader2 } from "lucide-react";
import { mono, EASE } from "../theme.js";
import { useApp } from "../context.js";
import { tone } from "../lib/labels.js";

/* Solid tag, or an outlined chip with a blue icon when it links to something. */
export function Chip({ kind = "plain", icon: Icon, children, onClick, title }) {
  const { t } = useApp();
  const look = onClick ? { color: t.text, backgroundColor: t.panel, border: `1px solid ${t.strong}` }
    : kind === "plain" ? { color: t.text2, backgroundColor: t.sub, border: `1px solid ${t.border}` }
    : { color: "#FFFFFF", backgroundColor: t.fill[kind], border: `1px solid ${t.fill[kind]}` };
  const style = { ...look, ...mono, fontSize: 11, lineHeight: "18px", padding: "0 8px", borderRadius: 4 };
  const cls = "inline-flex items-center gap-1 font-medium text-left";
  const body = <>{Icon && <Icon size={12} color={onClick ? t.accent : "currentColor"} className="shrink-0" aria-hidden="true" />}<span>{children}</span></>;
  return onClick
    ? <button type="button" className={`${cls} ac-press ac-soft ac-tap`} style={style} onClick={onClick} title={title}>{body}<ChevronRight size={12} color={t.muted} className="shrink-0" aria-hidden="true" /></button>
    : <span className={cls} style={style} title={title}>{body}</span>;
}

/* Quiet status: a colored dot and plain text. */
export function Status({ kind = "plain", children, title }) {
  const { t } = useApp();
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap" title={title} style={{ ...mono, fontSize: 12, lineHeight: "20px", color: t.text2 }}>
      <span aria-hidden="true" className="rounded-full shrink-0" style={{ width: 7, height: 7, backgroundColor: kind === "plain" ? t.strong : tone(t, kind).color }} />{children}
    </span>
  );
}

/* Near-black panel header with a centered title. */
export function PanelHead({ title, sub, left, right, as: Tag = "h2" }) {
  const { t } = useApp();
  return (
    <header className="ac-dark shrink-0 flex items-center gap-2" style={{ minHeight: 60, padding: "8px 12px", backgroundColor: t.head, color: t.headText }}>
      <span className="shrink-0 flex" style={{ minWidth: 32 }}>{left}</span>
      <div className="flex-1 min-w-0 text-center">
        <Tag className="font-semibold truncate" style={{ fontSize: 15, lineHeight: "20px" }}>{title}</Tag>
        {sub && <div className="truncate" style={{ ...mono, fontSize: 12, lineHeight: "18px", color: t.headMuted }}>{sub}</div>}
      </div>
      <span className="shrink-0 flex justify-end" style={{ minWidth: 32 }}>{right}</span>
    </header>
  );
}

export function HeadBtn({ icon: Icon, label, ...rest }) {
  const { t } = useApp();
  return <button type="button" aria-label={label} title={label} {...rest} className="ac-press ac-onhead inline-flex items-center justify-center rounded-md" style={{ width: 32, height: 32, color: t.headText, backgroundColor: "transparent" }}><Icon size={18} aria-hidden="true" /></button>;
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
export function Segmented({ label, options, value, onChange, full, oneLine }) {
  const { t } = useApp();
  const i = Math.max(0, options.findIndex((o) => o[0] === value));
  return (
    <div role="group" aria-label={label} className={`relative grid rounded-md ${full ? "w-full" : ""}`} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`, backgroundColor: t.sub, border: `1px solid ${t.border}` }}>
      <span aria-hidden="true" className="absolute rounded-md" style={{ top: 0, bottom: 0, left: 0, width: `${100 / options.length}%`, transform: `translateX(${i * 100}%)`, transition: `transform 300ms ${EASE}`, backgroundColor: t.accentBg, border: `1px solid ${t.accent}` }} />
      {options.map(([v, a, b]) => (
        <button type="button" key={v} aria-pressed={v === value} aria-label={b ? `${a}: ${b}` : a} onClick={() => onChange(v)} className="relative rounded-md whitespace-nowrap overflow-hidden"
          style={{ padding: "4px 12px", color: v === value ? t.accent : t.text2, transition: "color 200ms" }}>
          <span className="block font-semibold truncate" style={{ fontSize: 12, lineHeight: "16px" }}>{a}</span>
          {b && !oneLine && <span className="block truncate" style={{ fontSize: 11, lineHeight: "16px" }}>{b}</span>}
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
    <span className="inline-flex items-center gap-1 font-semibold" style={{ ...mono, color: "#FFFFFF", backgroundColor: t.fill.bad, border: `1px solid ${t.fill.bad}`, borderRadius: 4, fontSize: 11, lineHeight: "18px", padding: "0 8px" }}>
      <Clock size={12} aria-hidden="true" />{left ? `${p(Math.floor(left / 3600))}:${p(Math.floor(left / 60) % 60)}:${p(left % 60)} remaining` : "SLA window passed"}
    </span>
  );
}
