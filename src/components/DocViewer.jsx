import { useEffect, useRef, useState } from "react";
import { Minus, Plus, RotateCw } from "lucide-react";
import { SANS, mono, code, EASE } from "../theme.js";
import { useApp } from "../context.js";
import { IconBtn } from "./ui.jsx";

/* Inline SVG scanned fax */
function FaxPage({ page, n, total }) {
  const { t } = useApp();
  const hand = page.hand;
  const face = hand ? '"Segoe Script", "Bradley Hand", "Comic Sans MS", cursive' : SANS;
  const top = 104;
  const marked = page.rows.map((x, i) => (x[2] ? i : -1)).filter((i) => i >= 0);
  return (
    <svg viewBox="0 0 320 416" width="100%" height="100%" role="img" aria-label={`Synthetic fax page ${n} of ${total}: ${page.title}. ${page.rows.map((r) => `${r[0]}: ${r[1]}`).join("; ")}`} style={{ display: "block", fontFamily: face }}>
      <rect x="0.5" y="0.5" width="319" height="415" fill={t.paper} stroke={t.paperLine} />
      <text x="14" y="16" fontSize="8" fill={t.inkSoft} style={code}>{`FROM: ${page.from}`}</text>
      <text x="306" y="16" fontSize="8" fill={t.inkSoft} textAnchor="end" style={code}>{`P.${n}/${total}`}</text>
      <line x1="14" x2="306" y1="23" y2="23" stroke={t.paperLine} strokeDasharray="3 2" />
      <text x="20" y="56" fontSize={hand ? 26 : 17} fontWeight="700" fill={t.ink}>{page.title}</text>
      <text x="20" y="73" fontSize="9" fill={t.inkSoft} style={{ fontFamily: SANS }}>SYNTHETIC DOCUMENT • ZERO PHI</text>
      <line x1="20" x2="300" y1="83" y2="83" stroke={t.ink} strokeWidth="1.2" />
      {page.rows.map((_, i) => <line key={i} x1="20" x2="300" y1={top + i * 25 + 8} y2={top + i * 25 + 8} stroke={t.paperLine} strokeWidth="0.6" />)}
      {marked.length > 0 && <rect x="88" y={top + marked[0] * 25 - 13} width="212" height={(marked[marked.length - 1] - marked[0]) * 25 + 19} rx="1" fill={t.markBg} stroke={t.mark} strokeWidth="1.2" />}
      {page.rows.map(([k, v, hl], i) => (
        <g key={i} transform={hand ? `rotate(${i % 2 ? 0.9 : -0.8} 20 ${top + i * 25})` : undefined}>
          <text x="20" y={top + i * 25} fontSize="10" fill={t.inkSoft}>{k}</text>
          <text x="94" y={top + i * 25} fontSize={hand ? 15 : 11.5} fontWeight={hl ? 700 : 500} fill={t.ink}>{v}</text>
        </g>
      ))}
      {Array.from({ length: page.body || 0 }, (_, i) => (
        <rect key={i} x="20" y={top + page.rows.length * 25 + 8 + i * 12} width={[272, 250, 264, 190, 228][i % 5]} height="4" rx="2" fill={t.paperLine} />
      ))}
      {page.text && <foreignObject x="20" y={top + page.rows.length * 25} width="280" height={396 - top - page.rows.length * 25}><p style={{ margin: 0, fontSize: page.letter ? 9.5 : 11, lineHeight: page.letter ? "13px" : "16px", color: t.ink, overflowWrap: "anywhere", whiteSpace: "pre-wrap" }}>{page.text}</p></foreignObject>}
      {hand && <g fill={t.ink} opacity="0.3"><ellipse cx="169" cy="150" rx="13" ry="8" transform="rotate(-18 169 150)" /><ellipse cx="190" cy="101" rx="8" ry="6" /><ellipse cx="230" cy="250" rx="30" ry="11" opacity="0.4" /></g>}
      {page.sign && <g>
        <text x="180" y="366" fontSize="17" fill={t.ink} style={{ fontFamily: '"Segoe Script", "Bradley Hand", cursive', fontStyle: "italic" }}>{page.sign}</text>
        <line x1="172" x2="300" y1="373" y2="373" stroke={t.ink} strokeWidth="0.8" />
        <text x="172" y="385" fontSize="8" fill={t.inkSoft} style={{ fontFamily: SANS }}>Signature (synthetic)</text>
      </g>}
      <g fill={t.inkSoft} opacity="0.35"><circle cx="291" cy="44" r="0.9" /><circle cx="24" cy="396" r="1.1" /><circle cx="140" cy="402" r="0.7" /><circle cx="306" cy="210" r="0.9" /></g>
    </svg>
  );
}

/* `focus` keeps the viewer short enough for the window and scrolls to the marked lines. */
export default function DocViewer({ item, start, focus }) {
  const { t } = useApp();
  const [page, setPage] = useState(start - 1);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const [w, setW] = useState(260);
  const box = useRef(null);
  useEffect(() => setPage(start - 1), [start]);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(160, Math.min(380, e.contentRect.width - 24))));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  const n = item.pages.length;
  const at = Math.min(page, n - 1);
  const pw = w * zoom;
  const ph = pw * 1.3;
  const side = rot % 180 !== 0;
  const marks = item.pages[at].rows.map((x, i) => (x[2] ? i : -1)).filter((i) => i >= 0);
  const mark = focus && marks.length ? (104 + ((marks[0] + marks[marks.length - 1]) / 2) * 25) / 416 : null;
  useEffect(() => { if (mark !== null) box.current.scrollTop = 12 + mark * w * 1.3 - box.current.clientHeight / 2; }, [mark, w]);
  const tool = { width: 28, height: 28 };
  return (
    <div className="rounded-lg overflow-hidden flex flex-col" style={{ border: `1px solid ${t.border}`, backgroundColor: t.desk }}>
      <div className="flex items-center gap-1" style={{ padding: 8, backgroundColor: t.sub, borderBottom: `1px solid ${t.border}` }}>
        <IconBtn icon={Minus} label="Zoom out" style={tool} disabled={zoom <= 0.75} onClick={() => setZoom((z) => z - 0.25)} />
        <span className="text-center" style={{ ...mono, fontSize: 13, width: 42, color: t.text2 }}>{Math.round(zoom * 100)}%</span>
        <IconBtn icon={Plus} label="Zoom in" style={tool} disabled={zoom >= 2} onClick={() => setZoom((z) => z + 0.25)} />
        <IconBtn icon={RotateCw} label="Rotate 90 degrees" style={tool} onClick={() => setRot((r) => r + 90)} />
        <span className="ml-auto" style={{ ...mono, fontSize: 13, color: t.text2, paddingRight: 4 }}>{`p.${at + 1} of ${n}`}</span>
      </div>
      <div ref={box} className="ac-scroll" style={{ maxHeight: focus ? "max(180px, min(380px, 100dvh - 430px))" : 380, padding: 12 }}>
        <div className="relative mx-auto" style={{ width: side ? ph : pw, height: side ? pw : ph, transition: `width 280ms ${EASE}, height 280ms ${EASE}` }}>
          <div className="absolute" style={{ width: pw, height: ph, left: "50%", top: "50%", transform: `translate(-50%, -50%) rotate(${rot}deg)`, transition: `transform 280ms ${EASE}, width 280ms ${EASE}, height 280ms ${EASE}` }}>
            <FaxPage page={item.pages[at]} n={at + 1} total={n} />
          </div>
        </div>
      </div>
      {n > 1 && <div className="flex gap-2" style={{ padding: 8, backgroundColor: t.sub, borderTop: `1px solid ${t.border}` }}>
        {item.pages.map((p, i) => (
          <button type="button" key={p.title} aria-label={`Show page ${i + 1}`} aria-pressed={i === at} onClick={() => setPage(i)} className="ac-press rounded overflow-hidden" style={{ width: 42, height: 55, border: `2px solid ${i === at ? t.accent : t.border}` }}>
            <FaxPage page={p} n={i + 1} total={n} />
          </button>
        ))}
      </div>}
    </div>
  );
}
