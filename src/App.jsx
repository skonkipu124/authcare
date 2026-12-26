import { useEffect, useRef, useState } from "react";
import { clearDemo, isDemoOld, isSignedIn, setSignedIn } from "./lib/storage.js";
import SignIn from "./components/SignIn.jsx";
import Workspace from "./Workspace.jsx";

/* Root: the sign-in page covers the workspace until its doors have opened. A reset remounts the workspace. */
export default function AuthCareApp() {
  const [run, setRun] = useState(0);
  const [stage, setStage] = useState(() => (isSignedIn() ? "in" : "out"));
  const app = useRef(null);
  const entered = useRef(false);
  useEffect(() => { if (stage === "in" && entered.current) app.current.focus({ preventScroll: true }); }, [stage]);
  const reset = () => { clearDemo(); setRun((n) => n + 1); };
  /* A tab left open, as phones do, starts over when the visitor comes back to it. */
  useEffect(() => {
    const back = () => { if (document.visibilityState === "visible" && isDemoOld()) reset(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);
  const open = () => { setSignedIn(true); entered.current = true; setStage("opening"); };
  const signOut = () => { setSignedIn(false); setStage("out"); };
  return <>
    <div ref={app} tabIndex={-1} inert={stage !== "in"} data-entry={stage} style={{ outline: "none" }}>
      <Workspace key={run} wasReset={run > 0} onSignOut={signOut} onReset={reset} />
    </div>
    {stage !== "in" && <SignIn onOpen={open} onDone={() => setStage("in")} />}
  </>;
}
