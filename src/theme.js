/* Theme tokens. Light only, built on six brand colors:
     Navy #223E5B       headers, main buttons, links, progress
     Mint #E9F4EE       done
     Coral #F69176      urgent
     Tan #EBCBB0        needs work, and the patient avatar
     Cream #F2E7D3      intake, the guide and the access key
     Off-white #FCF8F3  page background
   Navy is the only brand color dark enough for text, so status text uses a dark shade of the same hue.
   Status is always repeated in words or an icon. */
const BRAND = { navy: "#223E5B", mint: "#E9F4EE", coral: "#F69176", tan: "#EBCBB0", cream: "#F2E7D3", offWhite: "#FCF8F3" };
const INK = "#14273B";
const FILL = {
  edge: { ok: "#6FA98A", gap: BRAND.tan, bad: BRAND.coral, info: BRAND.navy },
  tile: { ok: ["#CDE6D8", "#23573D"], gap: [BRAND.tan, "#6B3A12"], bad: [BRAND.coral, INK], info: ["#DFE7EF", BRAND.navy] },
  badFill: BRAND.coral, badInk: INK,
};
/* `bar` holds the tokens for the navy headers. */
const BAR = {
  ...FILL,
  panel: BRAND.navy, sub: "#2C4B6B", border: "#54708C", strong: "#8199B0", field: "#A5B7C8",
  text: "#FFFFFF", text2: "#DDE6EE", muted: "#C9D5E0", accent: "#FFFFFF", accentHover: BRAND.cream, accentInk: BRAND.navy, accentBg: "#466888",
  ok: "#23573D", okBg: BRAND.mint, gap: "#6B3A12", gapBg: BRAND.tan, bad: INK, badBg: BRAND.coral, info: BRAND.navy, infoBg: BRAND.cream,
  shadow: "0 8px 24px rgba(20,39,59,0.35)",
};
export const THEME = {
  ...FILL,
  canvas: BRAND.offWhite, panel: "#FFFFFF", sub: "#FAF6F0", border: "#E6DDD0", strong: "#BDB2A2", field: "#857A6B",
  text: INK, text2: "#4C5B6B", muted: "#5E6975",
  accent: BRAND.navy, accentHover: "#182E45", accentInk: "#FFFFFF", accentBg: "#E9EFF4", guide: BRAND.cream,
  ok: "#286346", okBg: BRAND.mint, gap: "#80440F", gapBg: "#F8E6D6", gapWash: "#FDF5ED",
  bad: "#A8391B", info: BRAND.navy, infoBg: "#E9EFF4", infoWash: "#F8F1E4",
  warm: BRAND.tan, warmInk: "#5C3110",
  desk: "#E9DFCF", paper: "#FFFEFB", ink: "#1E293B", inkSoft: "#526175", paperLine: "#D5D3CC", mark: "#D9704F", markBg: "rgba(246,145,118,0.14)", liveBg: BRAND.cream,
  scrim: "rgba(20,39,59,0.5)", shadow: "0 8px 24px rgba(34,62,91,0.16)", bar: BAR,
};
/* CSS variables the shared classes read. The navy headers set their own copy. */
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
