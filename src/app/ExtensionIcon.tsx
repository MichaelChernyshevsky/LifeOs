import { Activity, CarFront, CheckSquare, CircleDot, FileText, Heart, Leaf, Timer, Wallet, type LucideIcon } from "lucide-react";
const icons: Record<string, LucideIcon> = {
  blyadki: Heart, economy: Wallet, notion: FileText, sport: Activity, tasks: CheckSquare,
  template: CircleDot, timer: Timer, transport: CarFront, wellbeing: Leaf,
};
export function ExtensionIcon({ id, size = 20 }: { id: string; size?: number }) {
  const Icon = icons[id] || CircleDot;
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true"/>;
}
