/* Theme tokens.
   Color has two jobs. Place: blue is intake, teal is the prior authorization and every main action,
   and the warm avatar is the patient. Meaning: green is done, amber needs work, red is urgent.
   Meaning is always repeated in words or an icon. `bar` holds the tokens for the dark teal headers. */
const BAR = {
  panel: "#0D3B47", sub: "#124A58", border: "#2C6373", strong: "#5E93A2", field: "#7FB0BD",
  text: "#FFFFFF", text2: "#C9E2E8", muted: "#A9CBD4", accent: "#FFFFFF", accentHover: "#E3F4F7", accentInk: "#0D3B47", accentBg: "#1B6476",
  ok: "#A7F0C4", okBg: "#14523F", gap: "#FFD98A", gapBg: "#5A4312", bad: "#FFC2CC", badBg: "#6B1F33", info: "#C4DBFF", infoBg: "#22497F",
  shadow: "0 8px 24px rgba(6,30,37,0.35)",
};
export const THEMES = {
  light: {
    canvas: "#EDF4F7", panel: "#FFFFFF", sub: "#F4F8FA", border: "#D5E0E7", strong: "#A9BBC7", field: "#6F8696",
    text: "#10242E", text2: "#435A67", muted: "#566C79",
    accent: "#0B7285", accentHover: "#095C6B", accentInk: "#FFFFFF", accentBg: "#DDF3F7",
    ok: "#17703A", okBg: "#DCF5E4", gap: "#9A4B00", gapBg: "#FFEFCF", gapWash: "#FFF9EC",
    bad: "#B4173A", badBg: "#FFE3E8", info: "#1F55C4", infoBg: "#E2ECFF", infoWash: "#EDF3FF",
    warm: "#FFD9BF", warmInk: "#7A3410",
    desk: "#D7E2E8", paper: "#FCFBF8", ink: "#1E293B", inkSoft: "#526175", paperLine: "#D5D3CC", mark: "#B08328", markBg: "rgba(176,131,40,0.14)", liveBg: "#FFEFCF",
    scrim: "rgba(10,35,43,0.5)", shadow: "0 8px 24px rgba(13,59,71,0.18)", bar: BAR,
  },
  dark: {
    canvas: "#0A1820", panel: "#10232D", sub: "#172E3A", border: "#264350", strong: "#41626F", field: "#6D909D",
    text: "#EFF7F9", text2: "#C2D5DC", muted: "#97B0BA",
    accent: "#4FD0E3", accentHover: "#83E1EF", accentInk: "#062A33", accentBg: "#134451",
    ok: "#6FDD9A", okBg: "#143F2D", gap: "#FFC861", gapBg: "#48370F", gapWash: "#1D2A29",
    bad: "#FF97A9", badBg: "#51202D", info: "#93BBFF", infoBg: "#1D3A66", infoWash: "#142B44",
    warm: "#7A4526", warmInk: "#FFE3D0",
    desk: "#0C1B23", paper: "#E6EBF0", ink: "#1E293B", inkSoft: "#475569", paperLine: "#BCC6D2", mark: "#A07420", markBg: "rgba(160,116,32,0.16)", liveBg: "#5A4312",
    scrim: "rgba(3,12,16,0.7)", shadow: "0 8px 24px rgba(0,0,0,0.5)", bar: { ...BAR, panel: "#0C3440" },
  },
};
/* CSS variables the shared classes read. The dark headers set their own copy. */
export const cssVars = (t) => ({ "--ac-accent": t.accent, "--ac-hover": t.accentHover, "--ac-ink": t.accentInk, "--ac-sub": t.sub, "--ac-strong": t.strong, "--ac-muted": t.muted });
export const SANS = '"Inter Variable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
/* IDs and dates share the UI typeface. Fixed-width figures widen its hyphens, so only running clocks use them.
   `code` is for JSON and fax headers. */
export const mono = { fontVariantNumeric: "lining-nums" };
export const clock = { fontVariantNumeric: "tabular-nums" };
export const code = { fontFamily: MONO };
export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export const CSS = `
html, body { margin: 0; }
.ac-root { font-family: ${SANS}; -webkit-font-smoothing: antialiased; }
.ac-root *, .ac-root *::before, .ac-root *::after { box-sizing: border-box; }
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
