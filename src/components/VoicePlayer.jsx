import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { clock } from "../theme.js";
import { useApp } from "../context.js";
import { IconBtn } from "./ui.jsx";

const WAVE = Array.from({ length: 44 }, (_, i) => 22 + Math.round(Math.abs(Math.sin(i * 1.7) * 48 + Math.sin(i * 0.6) * 26)));
const VM_LEN = 24;
export default function VoicePlayer({ item, transcript }) {
  const { t } = useApp();
  const [pos, setPos] = useState(0);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return undefined;
    const i = setInterval(() => setPos((p) => Math.min(VM_LEN, p + 0.1)), 100);
    return () => clearInterval(i);
  }, [on]);
  useEffect(() => { if (pos >= VM_LEN) setOn(false); }, [pos]);
  const toggle = () => { if (!on && pos >= VM_LEN) setPos(0); setOn(!on); };
  const sec = Math.floor(pos);
  return (
    <div>
      <div className="flex items-center gap-3">
        <IconBtn icon={on ? Pause : Play} label={on ? "Pause voicemail" : "Play voicemail"} onClick={toggle} style={{ color: t.accent, width: 28, height: 28 }} />
        <div className="flex items-center flex-1 min-w-0" style={{ height: 24, gap: 2 }} aria-hidden="true">
          {WAVE.map((h, i) => <span key={i} className="flex-1 rounded-full" style={{ height: `${h}%`, backgroundColor: i / WAVE.length < pos / VM_LEN ? t.accent : t.strong, transition: "background-color 150ms" }} />)}
        </div>
        <span style={{ ...clock, fontSize: 13, color: t.text2 }}>{`0:${String(sec).padStart(2, "0")} / 0:${VM_LEN}`}</span>
      </div>
      {transcript && <div style={{ marginTop: 12, fontSize: 14, lineHeight: "20px", color: t.text }}>
        <div className="font-semibold" style={{ fontSize: 13, color: t.text2 }}>AI transcript. Select a phrase to jump to it.</div>
        {item.transcript.map(([words, at, key], i) => {
          const next = item.transcript[i + 1];
          const live = pos > 0 && pos >= at && (!next || pos < next[1]);
          return (
            <button type="button" key={words} onClick={() => { setPos(at + 0.01); setOn(true); }} className="rounded text-left"
              style={{ padding: "0 4px", marginRight: 4, fontWeight: key ? 700 : 400, color: key ? t.accent : t.text, backgroundColor: live ? t.liveBg : key ? t.accentBg : "transparent" }}>{words}</button>
          );
        })}
      </div>}
    </div>
  );
}
