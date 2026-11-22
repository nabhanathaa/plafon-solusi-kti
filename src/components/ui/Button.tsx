import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

type Varian = "primary" | "secondary" | "ghost";

export function Button({ variant = "secondary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Varian }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-3.5 text-[12.5px] font-medium transition-[background-color,transform,border-color] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45",
        variant === "primary" && "bg-brand text-brand-ink hover:opacity-90",
        variant === "secondary" && "border border-line-strong bg-raised text-ink hover:bg-sunken",
        variant === "ghost" && "text-ink-2 hover:bg-sunken hover:text-ink",
        className,
      )}
      {...p}
    />
  );
}
