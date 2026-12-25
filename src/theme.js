/* Theme tokens. Light only, built on five brand colors:
     Charcoal #282A2E   headers and text
     Deep blue #154665  main buttons, links, progress
     Green #23967F      done
     Orange #F5853F     urgent when solid, needs work when pale
     Cream #F3F0E3      the guide and avatars
   Orange and green are too light for small white text (2.5:1 and 3.7:1), so orange carries charcoal text,
   green fills icons, and small status text uses a dark shade of the same hue.
   Status is always repeated in words or an icon. */
const BRAND = { blue: "#154665", green: "#23967F", orange: "#F5853F", cream: "#F3F0E3", charcoal: "#282A2E" };
const FILL = {
  edge: { ok: BRAND.green, gap: "#FBCBA8", bad: BRAND.orange, info: BRAND.blue },
  tile: { ok: [BRAND.green, "#FFFFFF"], gap: ["#FDDDC6", "#7A3608"], bad: [BRAND.orange, "#1C1E21"], info: ["#DCE7EE", BRAND.blue], done: ["#EFF1F2", "#5D636B"] },
  badFill: BRAND.orange, badInk: "#1C1E21",
};
/* `bar` holds the tokens for the charcoal headers. */
const BAR = {
  ...FILL,
  panel: BRAND.charcoal, raised: BRAND.charcoal, sub: "#36393E", border: "#565A61", strong: "#858A92", field: "#A6ABB2",
  text: "#FFFFFF", text2: "#DEE0E3", muted: "#C9CCD1", accent: "#FFFFFF", accentHover: BRAND.cream, accentInk: BRAND.charcoal, accentBg: "#555A62",
  ok: "#125A4B", okBg: "#DDF1EC", gap: "#7A3608", gapBg: "#FDDDC6", bad: "#1C1E21", badBg: BRAND.orange, info: BRAND.charcoal, infoBg: BRAND.cream,
  shadow: "0 8px 24px rgba(20,21,23,0.35)",
};
export const THEME = {
  ...FILL,
  canvas: "#FFFFFF", panel: "#FFFFFF", raised: "#FFFFFF", sub: "#F8F7F1", border: "#E0DDCF", strong: "#B5B3A6", field: "#7D7E78",
  text: BRAND.charcoal, text2: "#54585F", muted: "#62666D",
  accent: BRAND.blue, accentHover: "#0E344C", accentInk: "#FFFFFF", accentBg: "#E6EFF4", guide: BRAND.cream,
  ok: "#17695A", okBg: "#DFF2ED", gap: "#8F3F0A", gapBg: "#FEE9DA", gapWash: "#FFF7F1",
  bad: "#A33B0B", info: BRAND.blue, infoBg: "#E6EFF4", infoWash: "#F8F6EC",
  warm: BRAND.cream, warmInk: BRAND.blue,
  desk: "#E4E1D3", paper: "#FFFEFB", ink: "#282A2E", inkSoft: "#5A5E65", paperLine: "#D5D3CC", mark: BRAND.green, markBg: "rgba(35,150,127,0.12)", liveBg: BRAND.cream,
  scrim: "rgba(21,38,50,0.5)", shadow: "0 8px 24px rgba(21,70,101,0.16)", bar: BAR,
};
/* The side panels tint everything inside them: faxes are pale blue and prior authorization is pale green.
   The patient area between them stays white. `raised` is the white used for controls on a tint. */
const onTint = (over) => ({ ...THEME, ...over, tile: { ...THEME.tile, info: ["#FFFFFF", BRAND.blue], done: ["#FFFFFF", "#5D636B"] }, infoBg: "#FFFFFF", accentBg: "#FFFFFF" });
export const SIDE = {
  left: onTint({ panel: "#E3EDF4", head: "#C9DCE8", stripes: ["#BBD1DF", "#AEC7D7"], sub: "#D6E4ED", border: "#BFD2DE", strong: "#8FAABA", text2: "#46525C", muted: "#4F5C66" }),
  right: onTint({ panel: "#E4F2ED", head: "#C6E3D9", stripes: ["#B5D7CB", "#A6CDBF"], sub: "#D6EAE3", border: "#B9D6CB", strong: "#86AC9E", text2: "#46544F", muted: "#4F5E58", ok: "#12594C", okBg: "#FFFFFF", gapWash: "#FFFFFF" }),
};

/* CSS variables the shared classes read. The charcoal headers set their own copy. */
export const cssVars = (t) => ({ "--ac-accent": t.accent, "--ac-hover": t.accentHover, "--ac-ink": t.accentInk, "--ac-sub": t.sub, "--ac-strong": t.strong, "--ac-muted": t.muted });
export const SANS = '"Inter Variable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
/* IDs and dates share the UI typeface. Fixed-width figures widen its hyphens, so only running clocks use them.
   `code` is for JSON and fax headers. */
export const mono = { fontVariantNumeric: "lining-nums" };
/* Section names on the closed side panels only. */
export const stencil = { fontFamily: `"Barlow Semi Condensed", ${SANS}`, fontWeight: 800, letterSpacing: "0.03em" };
export const clock = { fontVariantNumeric: "tabular-nums" };
export const code = { fontFamily: MONO };
export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export const CSS = `
html, body { margin: 0; }
.ac-root { font-family: ${SANS}; -webkit-font-smoothing: antialiased; }
.ac-root *, .ac-root *::before, .ac-root *::after { box-sizing: border-box; }
.ac-root button { cursor: pointer; font-family: inherit; }
.ac-root button:disabled { cursor: not-allowed; opacity: .55; }
.ac-root button, .ac-root input, .ac-root textarea, .ac-root select { outline: none; font-family: inherit; }
.ac-root button:focus-visible, .ac-root input:focus-visible, .ac-root textarea:focus-visible, .ac-root select:focus-visible, .ac-root [tabindex]:focus-visible { outline: 2px solid var(--ac-accent); outline-offset: 2px; }
.ac-root input::placeholder, .ac-root textarea::placeholder { color: var(--ac-muted); opacity: 1; }
.ac-press { transition: transform 140ms ${EASE}, background-color 180ms, border-color 180ms, color 180ms, box-shadow 180ms; }
.ac-press:not(:disabled):active { transform: scale(.98); }
.ac-soft:not(:disabled):hover { background-color: var(--ac-sub) !important; border-color: var(--ac-strong) !important; }
.ac-fill { transition: background-color 180ms, color 180ms; }
.ac-glance { padding: 0 20px 14px; }
.ac-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1px; }
/* Fingers need more room than a mouse, and iPhones zoom into fields under 16px. */
@media (pointer: coarse) {
  .ac-root .ac-press, .ac-root .ac-row { min-height: 40px; }
  .ac-root input:not([type="radio"]), .ac-root select, .ac-root textarea { font-size: 16px !important; }
}
.ac-bar:hover .ac-fill { background-image: none !important; background-color: var(--ac-accent) !important; border-color: var(--ac-accent) !important; color: #FFFFFF !important; }
.ac-solid:not(:disabled):hover { background-color: var(--ac-hover) !important; }
.ac-row { position: relative; transition: background-color 180ms; }
.ac-row:hover { background-color: var(--ac-sub); }
.ac-open::after { content: ""; position: absolute; inset: 0; }
.ac-over { position: relative; z-index: 1; }
.ac-scroll { overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--ac-strong) transparent; }
.ac-tabs { overflow-x: auto; scrollbar-width: none; }
.ac-tabs::-webkit-scrollbar { display: none; }
.ac-find:focus-within { outline: 2px solid var(--ac-accent); outline-offset: 1px; }
.ac-root .ac-find input:focus-visible { outline: none; }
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
/* The doors carry the section names only where the side strips exist. The patients appear once the doors have parted. */
.ac-door-name { display: none; }
@media (min-width: 960px) { .ac-door-name { display: flex; } }
[data-entry="out"] main { opacity: 0; }
[data-entry="opening"] main { animation: acRise 420ms ${EASE} 620ms backwards; }
@media (prefers-reduced-motion: reduce) {
  .ac-root *, .ac-root *::before, .ac-root *::after { animation-duration: 1ms !important; animation-iteration-count: 1 !important; transition-duration: 1ms !important; }
}
`;
