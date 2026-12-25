import { useEffect, useRef, useState } from "react";
import { ClipboardCheck, Printer } from "lucide-react";
import { CSS, SIDE, THEME, cssVars, stencil } from "../theme.js";
import { HOSPITAL } from "../data/fixtures.js";
import { Ctx } from "../context.js";
import { RAIL } from "./Sidecar.jsx";
import { Btn } from "./ui.jsx";

const HEADER = 48;
const SLIDE = 900;
const FADE = 220;
const DOOR_EASE = "cubic-bezier(0.65, 0, 0.2, 1)";

/* One door. It is drawn like the closed side strip it settles into: the name at the outer edge, stripes for the rest. */
function Door({ which, to }) {
  const t = SIDE[which];
  const left = which === "left";
  const Icon = left ? Printer : ClipboardCheck;
  const move = `${SLIDE}ms ${DOOR_EASE}`;
  return (
    <div data-door={which} aria-hidden="true" className="absolute bottom-0 overflow-hidden" style={{
      [which]: 0, top: to ? to.top : HEADER, width: to ? to.width : "50%", opacity: to && to.settled ? 0 : 1, backgroundColor: t.head, transition: `top ${move}, width ${move}, opacity ${FADE}ms ease`,
      backgroundImage: `repeating-linear-gradient(${left ? 135 : 45}deg, ${t.stripes[0]} 0 7px, ${t.stripes[1]} 7px 14px)`, [left ? "borderRight" : "borderLeft"]: `1px solid ${t.strong}`,
    }}>
      <div className="ac-door-name absolute top-0 flex-col items-center" style={{ [which]: 0, width: RAIL, paddingTop: 16, backgroundColor: t.head, color: t.text }}>
        <Icon size={20} color={t.accent} />
        <span className="uppercase whitespace-nowrap" style={{ ...stencil, writingMode: "vertical-rl", transform: left ? "rotate(180deg)" : "none", margin: "16px 0", opacity: 0.6, fontSize: 27, lineHeight: "32px" }}>{left ? "Faxes" : "Prior authorization"}</span>
      </div>
    </div>
  );
}

/* The details are filled in and cannot be changed, so nobody types a real password into a demo.
   For the same reason the password is not a password field, which browsers would offer to save. */
function Detail({ label, id, value }) {
  const t = THEME;
  return (
    <div style={{ marginTop: 12 }}>
      <label htmlFor={id} className="font-medium" style={{ fontSize: 12, color: t.text }}>{label}</label>
      <input id={id} readOnly tabIndex={-1} value={value} autoComplete="off" className="block w-full" style={{ marginTop: 4, padding: "7px 10px", fontSize: 13, lineHeight: "20px", borderRadius: 6, color: t.text2, backgroundColor: t.sub, border: `1px solid ${t.border}` }} />
    </div>
  );
}

/* The demo's front door. Signing in opens the two doors, which settle as the Faxes and Prior authorization strips. */
export default function SignIn({ onOpen, onDone }) {
  const t = THEME;
  const [to, setTo] = useState(null);
  const box = useRef(null);
  const timers = useRef([]);
  useEffect(() => {
    box.current.querySelector("button").focus({ preventScroll: true });
    return () => timers.current.forEach(clearTimeout);
  }, []);
  const enter = (e) => {
    e.preventDefault();
    if (to) return;
    onOpen();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { onDone(); return; }
    /* The strips only exist on wide screens. On a phone the doors slide away. */
    const shell = document.querySelector("[data-shell]");
    const end = shell ? { top: shell.getBoundingClientRect().top, width: RAIL } : { top: HEADER, width: 0 };
    setTo(end);
    timers.current = [setTimeout(() => setTo({ ...end, settled: true }), SLIDE), setTimeout(onDone, SLIDE + FADE)];
  };
  return (
    <Ctx.Provider value={{ t }}>
      <div ref={box} className="ac-root fixed inset-0 overflow-hidden" style={{ ...cssVars(t), zIndex: 100, color: t.text, colorScheme: "light", pointerEvents: to ? "none" : "auto" }}>
        <style>{CSS}</style>
        <Door which="left" to={to} />
        <Door which="right" to={to} />
        <header className="absolute top-0 left-0 right-0 flex items-center" style={{ height: HEADER, padding: "0 16px", gap: 12, color: t.bar.text, backgroundColor: t.bar.panel, opacity: to ? 0 : 1, transition: `opacity ${FADE}ms ease` }}>
          <span className="font-bold" style={{ fontSize: 15, letterSpacing: "-.01em" }}>AuthCare</span>
          <span className="truncate" style={{ fontSize: 12, color: t.bar.text2 }}>{HOSPITAL}</span>
        </header>
        <main className="ac-scroll absolute left-0 right-0 bottom-0 flex" style={{ top: HEADER, padding: 16, opacity: to ? 0 : 1, transition: "opacity 160ms ease" }}>
          <form onSubmit={enter} aria-label="Sign in" className="w-full" style={{ maxWidth: 340, margin: "auto", padding: 24, borderRadius: 10, backgroundColor: t.panel, border: `1px solid ${t.border}`, boxShadow: t.shadow }}>
            <h1 className="font-bold" style={{ fontSize: 18, lineHeight: "24px", letterSpacing: "-.015em" }}>Sign in to AuthCare</h1>
            <p style={{ margin: "4px 0 0", fontSize: 12, lineHeight: "18px", color: t.text2 }}>Prior Authorization Team</p>
            <Detail id="signin-email" label="Work email" value="specialist@fairhaven.example" />
            <Detail id="signin-password" label="Password" value="••••••••••" />
            <div style={{ marginTop: 20 }}><Btn full kind="primary" type="submit" style={{ padding: "9px 12px", fontSize: 13 }}>Sign in</Btn></div>
            <p style={{ margin: "12px 0 0", fontSize: 11, lineHeight: "16px", color: t.text2 }}>Demo sign-in, already filled in. No account needed, and all patients are synthetic.</p>
          </form>
        </main>
      </div>
    </Ctx.Provider>
  );
}
