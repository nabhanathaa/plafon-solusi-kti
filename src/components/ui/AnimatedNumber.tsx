import { animate, useMotionValue, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import { angka } from "@/lib/format";

export function AnimatedNumber({ value, decimals = 0, className }: { value: number; decimals?: number; className?: string }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const [tampil, setTampil] = useState(value);
  useEffect(() => {
    if (reduce) {
      setTampil(value);
      return;
    }
    const c = animate(mv, value, { duration: 0.6, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setTampil(v) });
    return () => c.stop();
  }, [value, reduce, mv]);
  return <span className={className}>{angka(tampil, decimals)}</span>;
}
