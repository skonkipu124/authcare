/* Theme tokens. Light only, built on five brand colors:
     Pacific #2E6987    headers, main buttons, links, progress
     Treehouse #4D978C  done
     Sunkissed #FA5C60  urgent
     Bubblegum #FFCCC4  needs work, and the patient avatar
     Daydream #AAD8DB   intake and information
   Treehouse and Sunkissed are too light for small white text (3.4:1 and 3.1:1), so they fill shapes
   and small text uses a darker shade of the same hue. Status is always repeated in words or an icon. */
const BRAND = { pacific: "#2E6987", treehouse: "#4D978C", sunkissed: "#FA5C60", bubblegum: "#FFCCC4", daydream: "#AAD8DB" };
const INK = "#0F2530";
const FILL = {
  edge: { ok: BRAND.treehouse, gap: BRAND.bubblegum, bad: BRAND.sunkissed, info: BRAND.pacific },
  tile: { ok: [BRAND.treehouse, "#FFFFFF"], gap: [BRAND.bubblegum, "#8A2027"], bad: [BRAND.sunkissed, INK], info: [BRAND.daydream, "#1D4C65"] },
  badFill: BRAND.sunkissed, badInk: INK,
};
/* `bar` holds the tokens for the Pacific headers. */
const BAR = {
  ...FILL,
  panel: BRAND.pacific, sub: "#275B76", border: "#5F8EA6", strong: "#8FB3C5", field: "#A9C6D3",
  text: "#FFFFFF", text2: "#E3F1F4", muted: "#D2E5EA", accent: "#FFFFFF", accentHover: "#E3F1F4", accentInk: BRAND.pacific, accentBg: "#1D4C65",
  ok: "#1F574E", okBg: "#D6ECE8", gap: "#8A2027", gapBg: BRAND.bubblegum, bad: INK, badBg: BRAND.sunkissed, info: "#1D4C65", infoBg: BRAND.daydream,
  shadow: "0 8px 24px rgba(15,37,48,0.35)",
};
export const THEME = {
  ...FILL,
  canvas: "#F1F7F8", panel: "#FFFFFF", sub: "#F5F9FA", border: "#D3E2E6", strong: "#A5BFC8", field: "#6A8794",
  text: INK, text2: "#435B67", muted: "#546C78",
  accent: BRAND.pacific, accentHover: "#24556E", accentInk: "#FFFFFF", accentBg: "#E1F1F3", guide: "#D5EBED",
  ok: "#28665C", okBg: "#DDF0EC", gap: "#9E2A2F", gapBg: "#FFE6E1", gapWash: "#FFF5F3",
  bad: "#B0282F", info: "#24566F", infoBg: "#DDF0F2", infoWash: "#E8F5F6",
  warm: BRAND.bubblegum, warmInk: "#7A1F26",
  desk: "#D3E2E6", paper: "#FCFBF8", ink: "#1E293B", inkSoft: "#526175", paperLine: "#D5D3CC", mark: BRAND.treehouse, markBg: "rgba(77,151,140,0.14)", liveBg: "#D5EBED",
  scrim: "rgba(15,37,48,0.5)", shadow: "0 8px 24px rgba(29,76,101,0.18)", bar: BAR,
};
/* CSS variables the shared classes read. The Pacific headers set their own copy. */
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
