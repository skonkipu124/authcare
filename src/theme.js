
/* Theme tokens */
export const THEMES = {
  light: {
    canvas: "#F3F6FA", panel: "#FFFFFF", sub: "#F8FAFC", border: "#DCE3EC", strong: "#B6C2D1", field: "#7486A0",
    text: "#0F172A", text2: "#475569", muted: "#5B6B81",
    accent: "#0E7490", accentHover: "#155E75", accentInk: "#FFFFFF", accentBg: "#ECFEFF",
    ok: "#047857", okBg: "#ECFDF5", gap: "#B45309", gapBg: "#FFFBEB",
    bad: "#BE123C", badBg: "#FFF1F2", info: "#1D4ED8", infoBg: "#EFF6FF",
    desk: "#DDE3EA", paper: "#FCFBF8", ink: "#1E293B", inkSoft: "#526175", paperLine: "#D5D3CC", mark: "#B08328", markBg: "rgba(176,131,40,0.14)", liveBg: "#FEF3C7",
    scrim: "rgba(15,23,42,0.45)", shadow: "0 8px 24px rgba(15,23,42,0.16)",
  },
  dark: {
    canvas: "#090E1A", panel: "#111827", sub: "#182235", border: "#243047", strong: "#3B4B68", field: "#6B7F9E",
    text: "#F1F5F9", text2: "#CBD5E1", muted: "#94A3B8",
    accent: "#22D3EE", accentHover: "#67E8F9", accentInk: "#083344", accentBg: "#164E6340",
    ok: "#34D399", okBg: "#064E3B40", gap: "#FBBF24", gapBg: "#78350F40",
    bad: "#FB7185", badBg: "#88133740", info: "#60A5FA", infoBg: "#1E3A8A40",
    desk: "#0C1220", paper: "#E6EBF0", ink: "#1E293B", inkSoft: "#475569", paperLine: "#BCC6D2", mark: "#A07420", markBg: "rgba(160,116,32,0.16)", liveBg: "#78350F66",
    scrim: "rgba(2,6,16,0.68)", shadow: "0 8px 24px rgba(0,0,0,0.5)",
  },
};
export const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
export const mono = { fontFamily: MONO, fontVariantNumeric: "tabular-nums" };
export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export const CSS = `
html, body { margin: 0; }
.ac-root { font-family: ${SANS}; -webkit-font-smoothing: antialiased; }
.ac-root *, .ac-root *::before, .ac-root *::after { box-sizing: border-box; font-variant-numeric: tabular-nums; }
.ac-root button { cursor: pointer; font-family: inherit; }
.ac-root button:disabled { cursor: not-allowed; opacity: .55; }
.ac-root button, .ac-root input, .ac-root textarea { outline: none; }
.ac-root button:focus-visible, .ac-root input:focus-visible, .ac-root textarea:focus-visible, .ac-root [tabindex]:focus-visible { outline: 2px solid var(--ac-accent); outline-offset: 2px; }
.ac-root input::placeholder, .ac-root textarea::placeholder { color: var(--ac-muted); opacity: 1; }
.ac-press { transition: transform 140ms ${EASE}, background-color 180ms, border-color 180ms, color 180ms, box-shadow 180ms; }
.ac-press:not(:disabled):active { transform: scale(.98); }
.ac-soft:not(:disabled):hover { background-color: var(--ac-sub) !important; border-color: var(--ac-strong) !important; }
.ac-solid:not(:disabled):hover { background-color: var(--ac-hover) !important; }
.ac-row { position: relative; transition: background-color 180ms; }
.ac-row:hover { background-color: var(--ac-sub); }
.ac-open::after { content: ""; position: absolute; inset: 0; }
.ac-over { position: relative; z-index: 1; }
.ac-scroll { overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--ac-strong) transparent; }
.ac-tabs { overflow-x: auto; scrollbar-width: none; }
.ac-tabs::-webkit-scrollbar { display: none; }
.ac-handle:hover .ac-grip, .ac-handle:focus-visible .ac-grip { background-color: var(--ac-accent) !important; color: var(--ac-ink) !important; }
@keyframes acShimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
@keyframes acSpin { to { transform: rotate(360deg); } }
@keyframes acFade { from { opacity: 0; } }
@keyframes acDrawer { from { transform: translateX(100%); } }
@keyframes acBench { from { transform: translateX(-24px); opacity: 0; } }
@keyframes acRise { from { transform: translateY(12px); opacity: 0; } }
@keyframes glowPulse { 0%, 100% { box-shadow: inset 0 0 0 2px transparent; } 20%, 65% { box-shadow: inset 0 0 0 2px var(--ac-accent); } }
@keyframes glowPulseB { 0%, 100% { box-shadow: inset 0 0 0 2px transparent; } 20%, 65% { box-shadow: inset 0 0 0 2px var(--ac-accent); } }
.ac-glow0 { animation: glowPulse 1700ms ease-in-out; }
.ac-glow1 { animation: glowPulseB 1700ms ease-in-out; }
.ac-spin { animation: acSpin 900ms linear infinite; }
.ac-tap { position: relative; min-height: 28px; }
.ac-tap::after { content: ""; position: absolute; inset: -4px 0; }
.ac-fade { animation: acFade 200ms ease-out; }
.ac-drawer { animation: acDrawer 320ms ${EASE}; }
.ac-bench { animation: acBench 280ms ${EASE}; }
.ac-rise { animation: acRise 260ms ${EASE}; }
@media (prefers-reduced-motion: reduce) {
  .ac-root *, .ac-root *::before, .ac-root *::after { animation-duration: 1ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; }
}
`;
