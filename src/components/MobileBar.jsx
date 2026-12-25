import { Menu } from "lucide-react";
import { useApp } from "../context.js";
import TrustChips from "./TrustChips.jsx";
import { HeadBtn } from "./ui.jsx";

/* Header for phones and narrow embeds. The menu opens the sidebar as a drawer. */
export default function MobileBar() {
  const { t, menu, setMenu } = useApp();
  return (
    <header className="ac-dark shrink-0 relative flex items-center gap-2" style={{ height: 52, padding: "0 12px 0 8px", backgroundColor: t.nav, color: t.navText, zIndex: 30 }}>
      <HeadBtn icon={Menu} label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)} />
      <span className="font-bold flex-1" style={{ fontSize: 16 }}>AuthCare</span>
      <TrustChips dark />
    </header>
  );
}
