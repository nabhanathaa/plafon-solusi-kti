import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Lembar bawah (bottom sheet) di dalam wadah aplikasi, dengan fokus terkunci dan Escape untuk menutup. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [akar, setAkar] = useState<HTMLElement | null>(null);
  useEffect(() => setAkar(document.getElementById("lapisan-atas")), []);
  useEffect(() => {
    if (!open) return;
    const sebelum = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      sebelum?.focus?.();
    };
  }, [open, onClose]);
  if (!akar) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-40 flex items-end">
          <motion.button
            type="button"
            aria-label="Tutup"
            className="absolute inset-0 bg-black/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative z-10 max-h-[82%] w-full overflow-y-auto rounded-t-[22px] border-t border-line bg-surface px-4 pt-2 pb-6 outline-none scroll-area"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.34 }}
          >
            <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-line-strong" aria-hidden />
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
              <button type="button" onClick={onClose} aria-label="Tutup lembar" className="grid size-8 place-items-center rounded-full text-ink-2 hover:bg-sunken">
                <X className="size-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    akar,
  );
}
