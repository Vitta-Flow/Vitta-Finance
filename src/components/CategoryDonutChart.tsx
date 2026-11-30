import { useState } from 'react';
import { getCategoryLabel } from '../constants/categories';
import { getCopy } from '../constants/i18n';
import type { CategoryBreakdownItem, CurrencyCode, LanguageCode } from '../types/finance';
import { formatCurrency } from '../utils/financeMath';

interface CategoryDonutChartProps {
  items: CategoryBreakdownItem[];
  totalExpense: number;
  currency: CurrencyCode;
  language: LanguageCode;
  hideBalances: boolean;
}

function MoneyBagIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-6 w-6 text-[#00020e]"
      aria-hidden="true"
    >
      <path
        d="M9 4.5C9.5 3.5 10.5 3 12 3C13.5 3 14.5 3.5 15 4.5L13.8 6.5H10.2L9 4.5Z"
        fill="currentColor"
      />
      <path
        d="M10 7.5H14C16.8 9.2 19 12.1 19 15.5C19 18.8 16.3 21 12 21C7.7 21 5 18.8 5 15.5C5 12.1 7.2 9.2 10 7.5Z"
        fill="currentColor"
      />
      <path
        d="M12 10.5V17.5M13.7 12.2C13.7 11.4 12.9 11 12 11C11.1 11 10.3 11.4 10.3 12.2C10.3 13 11.1 13.3 12 13.5C12.9 13.7 13.7 14 13.7 14.9C13.7 15.7 12.9 16.1 12 16.1C11.1 16.1 10.3 15.7 10.3 14.9"
        stroke="#8efe00"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CategoryDonutChart({
  items,
  totalExpense,
  currency,
  language,
  hideBalances,
}: CategoryDonutChartProps) {
  const t = getCopy(language);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  const radius = 64;
  const strokeWidth = 36;
  const circumference = 2 * Math.PI * radius;

  // Build solid contiguous SVG arc segments matching Content/Dashboard.png
  const segments = items.reduce<
    Array<CategoryBreakdownItem & { dashArray: string; dashOffset: number }>
  >((acc, item) => {
    const prevOffset =
      acc.length === 0
        ? 0
        : acc[acc.length - 1].dashOffset -
          (acc[acc.length - 1].sharePct / 100) * circumference;
    const len = (item.sharePct / 100) * circumference;
    acc.push({
      ...item,
      dashArray: `${len} ${circumference}`,
      dashOffset: prevOffset,
    });
    return acc;
  }, []);

  const visibleLegendItems = items.slice(0, 6);

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl bg-[#000830] p-6 sm:p-8">
      <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
        {t.categoryTitle}
      </h2>

      <div className="mt-6 flex flex-col items-center gap-8 sm:flex-row sm:items-center sm:gap-10">
        {/* Thick Solid Donut Chart */}
        <div className="relative flex h-44 w-44 shrink-0 items-center justify-center sm:h-48 sm:w-48">
          <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth={strokeWidth}
            />
            {segments.map((seg) => {
              const isDimmed =
                hoveredCategory !== null && hoveredCategory !== seg.category;
              return (
                <circle
                  key={seg.category}
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                  className="cursor-pointer transition-opacity duration-200"
                  style={{ opacity: isDimmed ? 0.35 : 1 }}
                  onMouseEnter={() => setHoveredCategory(seg.category)}
                  onMouseLeave={() => setHoveredCategory(null)}
                />
              );
            })}
          </svg>
        </div>

        {/* Right Side: Total Utilizado + Divider + Category List */}
        <div className="w-full flex-1">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#8efe00] shadow-[0_0_20px_rgba(142,254,0,0.25)]">
              <MoneyBagIcon />
            </div>
            <div>
              <p className="text-xs font-normal text-white/75">{t.totalUsed}</p>
              <p className="tabular-nums mt-0.5 text-xl font-bold text-[#8efe00] sm:text-2xl">
                {formatCurrency(totalExpense, currency, hideBalances)}
              </p>
            </div>
          </div>

          <div className="my-5 h-px w-full bg-white/45" />

          {visibleLegendItems.length === 0 ? (
            <p className="text-xs text-white/50">{t.noExpensesMonth}</p>
          ) : (
            <ul className="space-y-2.5">
              {visibleLegendItems.map((item) => {
                const isActive = hoveredCategory === item.category;
                return (
                  <li
                    key={item.category}
                    onMouseEnter={() => setHoveredCategory(item.category)}
                    onMouseLeave={() => setHoveredCategory(null)}
                    className={`flex items-center gap-3 text-sm transition-opacity ${
                      hoveredCategory && !isActive ? 'opacity-45' : 'opacity-100'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate text-white/85">
                      {getCategoryLabel(item.category, language)}{' '}
                      <span className="tabular-nums text-white/75">
                        ( {formatCurrency(item.spent, currency, hideBalances)} )
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
