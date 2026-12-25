import { useState } from "react";
import Workspace from "./Workspace.jsx";

/* Root: a reset remounts the workspace, theme survives */
export default function AuthCareApp() {
  const [isDark, setDark] = useState(false);
  const [run, setRun] = useState(0);
  return <Workspace key={run} isDark={isDark} setDark={setDark} wasReset={run > 0} onReset={() => setRun((n) => n + 1)} />;
}
