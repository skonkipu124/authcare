
/* Theme tokens */
/* `fill` holds the solid tag colors. White text passes 4.5:1 on every one of them. */
const FILL = { ok: "#2E7D32", gap: "#B45309", bad: "#C81E4A", info: "#0077B6", accent: "#0077B6", violet: "#8E33D1", slate: "#5B5766" };
const NAV = { nav: "#2D2836", navRaised: "#423E4A", navLine: "#453F50", navText: "#F3F1F6", navMuted: "#B7B2C2", navAccent: "#33B5F5", headText: "#FFFFFF", headMuted: "#C9C5D3" };

export const THEMES = {
  light: {
    ...NAV, fill: FILL, head: "#121016",
    canvas: "#F6F6F8", panel: "#FFFFFF", sub: "#F4F5F7", border: "#E6E6EB", strong: "#C9C7D1", field: "#85828F",
    text: "#1B1822", text2: "#5B5766", muted: "#6B6776",
    accent: "#0077B6", accentHover: "#00639A", accentInk: "#FFFFFF", accentBg: "#E8F5FC",
    ok: "#2E7D32", okBg: "#EDF7ED", gap: "#B45309", gapBg: "#FFF7E8",
    bad: "#C81E4A", badBg: "#FFF0F3", info: "#0077B6", infoBg: "#E8F5FC",
    desk: "#EFEFF2", paper: "#FFFFFF", ink: "#1B1822", inkSoft: "#5B5766", paperLine: "#D9D8DE", mark: "#B08328", markBg: "rgba(176,131,40,0.14)", liveBg: "#FEF3C7",
    scrim: "rgba(27,24,34,0.5)", shadow: "0 10px 30px rgba(27,24,34,0.18)",
  },
  dark: {
    ...NAV, fill: FILL, head: "#0B0910",
    canvas: "#15121C", panel: "#211D2A", sub: "#2B2636", border: "#3A3446", strong: "#5A5368", field: "#827B92",
    text: "#F4F2F7", text2: "#CFCAD8", muted: "#A8A2B5",
    accent: "#4CBEF5", accentHover: "#83D3F9", accentInk: "#06283A", accentBg: "#0E4A6B66",
    ok: "#7CCB80", okBg: "#1F4D2566", gap: "#F5B74E", gapBg: "#6B3F0A66",
    bad: "#FF8FA6", badBg: "#7A163366", info: "#4CBEF5", infoBg: "#0E4A6B66",
    desk: "#15121C", paper: "#ECEBF0", ink: "#1B1822", inkSoft: "#4F4B5A", paperLine: "#C4C2CC", mark: "#A07420", markBg: "rgba(160,116,32,0.16)", liveBg: "#6B3F0A",
    scrim: "rgba(8,6,12,0.7)", shadow: "0 10px 30px rgba(0,0,0,0.5)",
  },
};
export const SANS = '"Montserrat Variable", Montserrat, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Arial, sans-serif';
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
/* Dates, IDs and codes: same typeface with aligned figures. `code` is for JSON and fax headers. */
export const mono = { fontVariantNumeric: "tabular-nums" };
export const code = { fontFamily: MONO, fontVariantNumeric: "tabular-nums" };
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
.ac-nav:hover { background-color: rgba(255,255,255,.07); }
.ac-root .ac-dark button:focus-visible { outline-color: #33B5F5; }
.ac-onhead:not(:disabled):hover { background-color: rgba(255,255,255,.14) !important; }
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
