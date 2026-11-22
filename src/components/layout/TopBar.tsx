import { BookOpen, Maximize2, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { usePreferensi } from "@/lib/preferensi";

const tombol = "grid size-9 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/20 transition-colors hover:bg-white/25 active:scale-95";

export function TopBar({ title, subtitle, right }: { title: string; subtitle?: ReactNode; right?: ReactNode }) {
  const { tampilan, atur } = usePreferensi();
  return (
    <header className="hero-bg relative mb-3 overflow-hidden rounded-b-[28px] px-4 pt-3 pb-6 text-white">
      <svg aria-hidden className="anim-spin-slow pointer-events-none absolute -top-20 -right-16 size-64 opacity-[0.16]" viewBox="0 0 200 200" fill="none" stroke="#fff">
        <circle cx="100" cy="100" r="34" fill="#ffd25e" stroke="none" opacity="0.9" />
        {Array.from({ length: 16 }, (_, i) => (
          <line key={i} x1="100" y1="100" x2={100 + 96 * Math.cos((i * Math.PI) / 8)} y2={100 + 96 * Math.sin((i * Math.PI) / 8)} strokeWidth="1.2" />
        ))}
        <circle cx="100" cy="100" r="62" />
        <circle cx="100" cy="100" r="92" />
      </svg>
      <svg aria-hidden className="pointer-events-none absolute right-0 bottom-0 left-0 h-10 w-full opacity-[0.12]" viewBox="0 0 400 40" preserveAspectRatio="none" fill="#fff">
        <path d="M0 40V22Q50 6 100 20T200 18T300 22T400 14V40Z" />
      </svg>
      <div className="relative mx-auto flex max-w-[1248px] items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-[22px] leading-tight font-semibold tracking-[-0.02em]">{title}</h1>
          {subtitle && <div className="mt-0.5 truncate text-[12.5px] text-white/75">{subtitle}</div>}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {right}
          <Link to="/metode" aria-label="Metode dan data" className={tombol}>
            <BookOpen className="size-[17px]" strokeWidth={1.8} />
          </Link>
          <Link to="/akun" aria-label="Peran dan tampilan" className={tombol}>
            <UserRound className="size-[17px]" strokeWidth={1.8} />
          </Link>
          {tampilan === "bingkai" && (
            <button type="button" onClick={() => atur({ tampilan: "penuh" })} aria-label="Buka layar penuh" className={`${tombol} hidden lg:grid`}>
              <Maximize2 className="size-[16px]" strokeWidth={1.8} />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
