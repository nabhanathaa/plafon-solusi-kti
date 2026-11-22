import { motion } from "framer-motion";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "../ui/cn";
import { NAV } from "./nav";

/** Menu bawah melayang: kapsul kaca, penanda aktif bergeser mulus, tombol tengah menonjol. */
export function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Navigasi utama" className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-3 pb-[max(env(safe-area-inset-bottom),12px)]">
      <ul className="pointer-events-auto relative mx-auto flex max-w-[460px] items-center justify-between rounded-[28px] border border-line bg-surface/90 px-2 py-2 shadow-[0_18px_40px_-14px_rgb(8_60_40/0.35)] backdrop-blur-xl">
        {NAV.map((it) => {
          const aktif = it.to === "/" ? pathname === "/" : pathname.startsWith(it.to);
          const Icon = it.icon;
          if (it.pusat)
            return (
              <li key={it.to} className="relative -mt-9 px-1">
                <NavLink to={it.to} aria-label={`${it.label}: simulator batas kapasitas`} className="group flex flex-col items-center">
                  <motion.span
                    whileTap={{ scale: 0.92 }}
                    className="relative grid size-[62px] place-items-center rounded-full border-[5px] border-canvas bg-gradient-to-br from-[#7ee787] via-[#2fbf71] to-[#0f8a5a] text-[#06281a] shadow-[0_12px_24px_-6px_rgb(31_191_113/0.65)]"
                  >
                    {aktif && <span className="absolute inset-0 animate-ping rounded-full bg-[#2fbf71]/30 [animation-iteration-count:2]" />}
                    <Icon className="relative size-6" strokeWidth={2.2} />
                  </motion.span>
                  <span className={cn("mt-0.5 text-[10.5px] font-semibold", aktif ? "text-accent" : "text-ink-3")}>{it.label}</span>
                </NavLink>
              </li>
            );
          return (
            <li key={it.to} className="flex-1">
              <NavLink to={it.to} end={it.to === "/"} className="relative flex flex-col items-center gap-0.5 rounded-2xl py-2">
                {aktif && <motion.span layoutId="nav-pil" className="absolute inset-x-1.5 inset-y-0 rounded-2xl bg-accent-soft" transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                <motion.span animate={{ y: aktif ? -1 : 0, scale: aktif ? 1.08 : 1 }} className="relative">
                  <Icon className={cn("size-[21px] transition-colors", aktif ? "text-accent" : "text-ink-3")} strokeWidth={aktif ? 2.3 : 1.8} />
                </motion.span>
                <span className={cn("relative text-[10.5px] font-semibold transition-colors", aktif ? "text-accent" : "text-ink-3")}>{it.label}</span>
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
