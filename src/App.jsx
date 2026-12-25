import { useState } from "react";
import { clearDemo } from "./lib/storage.js";
import Workspace from "./Workspace.jsx";

/* Root: a reset remounts the workspace */
export default function AuthCareApp() {
  const [run, setRun] = useState(0);
  return <Workspace key={run} wasReset={run > 0} onReset={() => { clearDemo(); setRun((n) => n + 1); }} />;
}
