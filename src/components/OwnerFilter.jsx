import { useApp } from "../context.js";
import { ME, STAFF } from "../data/fixtures.js";

/* Whose requests to show. The patient list and the worklist share the choice. */
export default function OwnerFilter() {
  const { t, owner, setOwner } = useApp();
  return (
    <select aria-label="Show requests owned by" value={owner} onChange={(e) => setOwner(e.target.value)} className="font-medium" style={{ maxWidth: 170, padding: "4px 6px", fontSize: 13, lineHeight: "18px", color: t.text, backgroundColor: t.raised || t.panel, border: `1px solid ${t.field}`, borderRadius: 6 }}>
      <option value="all">All owners</option>
      <option value={ME}>My requests</option>
      {STAFF.filter((n) => n !== ME).map((n) => <option key={n} value={n}>{n}</option>)}
    </select>
  );
}
