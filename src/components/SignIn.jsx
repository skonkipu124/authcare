import { useEffect, useRef, useState } from "react";
import { CSS, SIDE, THEME, cssVars, stencil } from "../theme.js";
import { HOSPITAL } from "../data/fixtures.js";
import { Ctx } from "../context.js";
import { RAIL, STRIP_NAME } from "./Sidecar.jsx";
import { Btn } from "./ui.jsx";

const HEADER = 48;
const SLIDE = 900;
const FADE = 220;
const DOOR_EASE = "cubic-bezier(0.65, 0, 0.2, 1)";

const MOVE = `${SLIDE}ms ${DOOR_EASE}`;

/* One door, in the colors of the side strip it settles into. */
function Door({ which, to }) {
  const t = SIDE[which];
  const left = which === "left";
  return (
    <div data-door={which} aria-hidden="true" className="absolute bottom-0" style={{
      [which]: 0, top: to ? to.top : HEADER, width: to ? to.width : "50%", opacity: to && to.settled ? 0 : 1, transition: `top ${MOVE}, width ${MOVE}, opacity ${FADE}ms ease`,
      backgroundImage: `repeating-linear-gradient(${left ? 135 : 45}deg, ${t.stripes[0]} 0 7px, ${t.stripes[1]} 7px 14px)`, [left ? "borderRight" : "borderLeft"]: `1px solid ${t.strong}`,
    }} />
  );
}

/* A section name, about half hidden behind the edge of the sign-in box. The top of the letters shows, which is the part people read by.
   It travels with its door and lands on the name already printed on the strip. */
const PHONE = 480;
const NAMES = { left: ["Faxes", 60], right: ["Prior authorization", 38] };
function Name({ which, to }) {
  const [text, full] = NAMES[which];
  /* Phones have little room beside the box, so both names take the smaller size. */
  const [size] = useState(() => (window.innerWidth < PHONE ? NAMES.right[1] : full));
  const end = to && to[which];
  return (
    <span data-name={which} aria-hidden="true" className="absolute uppercase whitespace-nowrap" style={{
      ...stencil, [which]: 0, top: "50%", writingMode: "vertical-rl", fontSize: size, lineHeight: 1, color: SIDE[which].text, opacity: !to ? 0.45 : to.settled ? 0 : STRIP_NAME.opacity,
      transform: `translate(${which === "left" ? "-60%" : "60%"}, -50%) ${end ? `translate(${end.x}px, ${end.y}px) scale(${STRIP_NAME.fontSize / size})` : "translate(0px, 0px) scale(1)"} rotate(${which === "left" ? 180 : 0}deg)`,
      transition: `transform ${MOVE}, opacity ${to && to.settled ? FADE : SLIDE}ms ease`,
    }}>{text}</span>
  );
}

/* The details are filled in and cannot be changed, so nobody types a real password into a demo.
   For the same reason the password is not a password field, which browsers would offer to save. */
function Detail({ label, id, value }) {
  const t = THEME;
  return (
    <div style={{ marginTop: 16 }}>
      <label htmlFor={id} className="font-medium" style={{ fontSize: 12, color: t.text }}>{label}</label>
      <input id={id} readOnly tabIndex={-1} value={value} autoComplete="off" className="block w-full" style={{ marginTop: 4, padding: "9px 12px", fontSize: 13, lineHeight: "20px", borderRadius: 6, color: t.text2, backgroundColor: t.sub, border: `1px solid ${t.border}` }} />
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
    /* The strips only exist on wide screens. On a phone the doors and their names slide away. */
    const shell = document.querySelector("[data-shell]");
    const center = (el) => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; };
    const travel = (which) => {
      const from = center(box.current.querySelector(`[data-name="${which}"]`));
      const goal = shell ? center(shell.querySelector(`[data-strip-name="${which}"]`)) : { x: which === "left" ? -60 : window.innerWidth + 60, y: from.y };
      return { x: goal.x - from.x, y: goal.y - from.y };
    };
    const end = { left: travel("left"), right: travel("right"), ...(shell ? { top: shell.getBoundingClientRect().top, width: RAIL } : { top: HEADER, width: 0 }) };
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
        <main className={`${to ? "overflow-hidden" : "ac-scroll"} absolute left-0 right-0 bottom-0 flex`} style={{ top: HEADER, padding: 20 }}>
          <div className="relative w-full" style={{ maxWidth: 360, margin: "auto" }}>
          <Name which="left" to={to} />
          <Name which="right" to={to} />
          <form onSubmit={enter} aria-label="Sign in" className="relative" style={{ padding: "32px 28px", borderRadius: 10, opacity: to ? 0 : 1, transition: "opacity 200ms ease", backgroundColor: t.panel, border: `1px solid ${t.border}`, boxShadow: t.shadow }}>
            <h1 className="font-bold" style={{ fontSize: 20, lineHeight: "26px", letterSpacing: "-.015em" }}>Sign in to AuthCare</h1>
            <p style={{ margin: "4px 0 0", fontSize: 12, lineHeight: "18px", color: t.text2 }}>Prior Authorization Team</p>
            <Detail id="signin-email" label="Work email" value="specialist@fairhaven.example" />
            <Detail id="signin-password" label="Password" value="••••••••••" />
            <div style={{ marginTop: 24 }}><Btn full kind="primary" type="submit" style={{ padding: "10px 12px", fontSize: 13 }}>Sign in</Btn></div>
            <p style={{ margin: "12px 0 0", fontSize: 11, lineHeight: "16px", color: t.text2 }}>Demo sign-in, already filled in. No account needed, and all patients are synthetic.</p>
          </form>
          </div>
        </main>
      </div>
    </Ctx.Provider>
  );
}
