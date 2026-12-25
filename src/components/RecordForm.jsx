import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { useApp } from "../context.js";
import { TYPES, blankRecord, problems, recordsOf } from "../lib/records.js";
import { Btn } from "./ui.jsx";

/* One labeled control. The problem text is tied to it for screen readers. */
export function Field({ f, id, value, error, options, onChange }) {
  const { t } = useApp();
  const look = { marginTop: 4, padding: "5px 8px", minHeight: 32, fontSize: 13, lineHeight: "18px", borderRadius: 8, color: t.text, backgroundColor: t.raised, border: `1px solid ${error ? t.gap : t.field}` };
  const common = { id, value, "aria-invalid": error ? true : undefined, "aria-describedby": error || f.hint ? `${id}-help` : undefined, onChange: (e) => onChange(e.target.value), className: "block w-full", style: look };
  return (
    <div style={{ gridColumn: f.kind === "long" ? "1 / -1" : undefined }}>
      <label htmlFor={id} className="font-medium" style={{ fontSize: 12, color: t.text }}>{f.label}{f.required ? "" : " (optional)"}</label>
      {options ? <select {...common}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        : f.kind === "long" ? <textarea {...common} rows={5} style={{ ...look, resize: "vertical" }} />
        : <input {...common} type={f.kind === "date" ? "date" : "text"} autoComplete="off" />}
      {(error || f.hint) && <p id={`${id}-help`} style={{ margin: "4px 0 0", fontSize: 11, lineHeight: "16px", color: error ? t.gap : t.text2 }}>{error || f.hint}</p>}
    </div>
  );
}

/* Adds or edits any record. The fields come from the record model. */
export default function RecordForm({ page }) {
  const { t, s, now, patientId, back, saveRecord } = useApp();
  const { form: type, id, preset } = page;
  const old = id && s.records[id];
  const def = TYPES[type];
  const [draft, setDraft] = useState(() => old || { ...blankRecord(type, now()), ...(type === "test" && { source: "Entered manually" }), ...(type === "visit" && { who: "Dr. Okafor" }), ...preset });
  const [tried, setTried] = useState(false);
  const box = useRef(null);
  useEffect(() => { box.current.querySelector("input, select, textarea").focus({ preventScroll: true }); }, []);
  const wrong = problems(type, draft, now());
  const submit = (e) => {
    e.preventDefault();
    if (Object.keys(wrong).length) {
      setTried(true);
      const first = def.fields.find((f) => wrong[f.k]);
      box.current.querySelector(`#rec-${first.k}`).focus();
      return;
    }
    const clean = Object.fromEntries(def.fields.map((f) => [f.k, String(draft[f.k] || "").trim()]));
    if (type === "condition") clean.code = clean.code.toUpperCase();
    saveRecord({ ...(old || {}), ...clean, type, id });
  };
  const choices = (f) => {
    if (f.options) return f.options.map((o) => [o, o]);
    if (f.kind === "condition") return [["", "Not specified"], ...recordsOf(s.records, patientId, "condition").map((c) => [c.id, c.name])];
    return null;
  };
  return (
    <form ref={box} noValidate onSubmit={submit} aria-label={`${old ? "Edit" : "Add"} ${def.one.toLowerCase()}`} className="ac-scroll ac-fade flex-1">
      <div style={{ maxWidth: 860, margin: "0 auto", padding: "20px 20px 24px" }}>
        <h1 className="font-bold" style={{ margin: "0 0 4px", fontSize: 18, lineHeight: "24px", letterSpacing: "-.015em" }}>{old ? `Edit ${old.name}` : type === "patient" ? "New patient" : `Add ${def.one.toLowerCase()}`}</h1>
        <p style={{ margin: "0 0 20px", fontSize: 12, lineHeight: "18px", color: t.text2 }}>{type === "patient" && !old ? "Demo only. Do not enter real patient information." : `For ${s.records[patientId].name}`}</p>
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
          {def.fields.map((f) => <Field key={f.k} f={f} id={`rec-${f.k}`} value={draft[f.k] || ""} error={tried && wrong[f.k]} options={choices(f)} onChange={(v) => setDraft({ ...draft, [f.k]: v })} />)}
        </div>
        <div className="flex gap-2" style={{ marginTop: 20 }}>
          <Btn kind="primary" type="submit" icon={Check}>Save</Btn>
          <Btn onClick={back}>Cancel</Btn>
        </div>
      </div>
    </form>
  );
}
