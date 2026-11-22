import { BookOpen, Monitor, UserRound } from "lucide-react";
import { NavLink } from "react-router-dom";
import { usePreferensi, LABEL_PERAN } from "@/lib/preferensi";
import { cn } from "../ui/cn";
import { Wordmark } from "./Wordmark";
import { NAV } from "./nav";

export function SideNav() {
  const { peran, atur } = usePreferensi();
  const kelas = ({ isActive }: { isActive: boolean }) =>
    cn("flex h-10 items-center gap-3 rounded-xl px-3 text-[13.5px] font-medium transition-colors", isActive ? "bg-sunken text-ink shadow-[inset_2px_0_0_var(--c-accent)]" : "text-ink-2 hover:bg-sunken/70 hover:text-ink");
  return (
    <aside className="sticky top-0 flex h-dvh w-[248px] shrink-0 flex-col border-r border-line bg-surface px-3 py-5">
      <div className="px-3">
        <Wordmark />
      </div>
      <nav aria-label="Navigasi utama" className="mt-8 flex-1">
        <ul className="space-y-0.5">
          {NAV.map((it) => (
            <li key={it.to}>
              <NavLink to={it.to} end={it.to === "/"} className={kelas}>
                <it.icon className="size-[18px]" strokeWidth={1.8} />
                {it.pusat ? "Simulator plafon" : it.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <p className="mt-7 mb-2 px-3 text-[11px] font-medium tracking-[0.08em] text-ink-3 uppercase">Rujukan</p>
        <ul className="space-y-0.5">
          <li>
            <NavLink to="/metode" className={kelas}>
              <BookOpen className="size-[18px]" strokeWidth={1.8} /> Metode dan data
            </NavLink>
          </li>
          <li>
            <NavLink to="/akun" className={kelas}>
              <UserRound className="size-[18px]" strokeWidth={1.8} /> Peran dan tampilan
            </NavLink>
          </li>
        </ul>
      </nav>
      <div className="rounded-2xl border border-line p-3">
        <p className="text-[11px] text-ink-3">Masuk sebagai</p>
        <p className="mt-0.5 text-[13px] font-medium text-ink">{LABEL_PERAN[peran].judul}</p>
        <button
          type="button"
          onClick={() => atur({ tampilan: "bingkai" })}
          className="mt-3 flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-line-strong text-[12px] font-medium text-ink-2 transition-colors hover:bg-sunken hover:text-ink"
        >
          <Monitor className="size-3.5" /> Mode presentasi
        </button>
      </div>
    </aside>
  );
}
