import { BarChart3, CloudSun, Gauge, House, Map as MapIcon, type LucideIcon } from "lucide-react";

export interface ItemNav {
  to: string;
  label: string;
  icon: LucideIcon;
  pusat?: boolean;
}

export const NAV: ItemNav[] = [
  { to: "/", label: "Beranda", icon: House },
  { to: "/ramalan", label: "Ramalan", icon: CloudSun },
  { to: "/plafon", label: "Plafon", icon: Gauge, pusat: true },
  { to: "/peta", label: "Peta", icon: MapIcon },
  { to: "/analitik", label: "Analitik", icon: BarChart3 },
];
