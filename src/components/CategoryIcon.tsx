import {
  Briefcase,
  Car,
  CreditCard,
  HeartPulse,
  Home,
  Laptop,
  MoreHorizontal,
  PiggyBank,
  Sparkles,
  TrendingUp,
  Utensils,
  Zap,
} from 'lucide-react';
import { getCategoryColor } from '../constants/categories';

interface CategoryIconProps {
  category: string;
  size?: 'sm' | 'md';
}

const ICON_MAP = {
  salary: Briefcase,
  freelance: Laptop,
  investments: TrendingUp,
  other_income: PiggyBank,
  housing: Home,
  food: Utensils,
  transport: Car,
  utilities: Zap,
  health: HeartPulse,
  leisure: Sparkles,
  subscriptions: CreditCard,
  other_expense: MoreHorizontal,
} as const;

export function CategoryIcon({ category, size = 'md' }: CategoryIconProps) {
  const Icon = ICON_MAP[category as keyof typeof ICON_MAP] ?? MoreHorizontal;
  const color = getCategoryColor(category);
  const boxClass = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-10 w-10 rounded-xl';
  const iconClass = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <div
      className={`${boxClass} flex shrink-0 items-center justify-center border border-white/10 bg-[#00020e]`}
      style={{ color }}
    >
      <Icon className={iconClass} />
    </div>
  );
}
