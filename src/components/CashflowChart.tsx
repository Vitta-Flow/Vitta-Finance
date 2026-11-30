import { useState } from 'react';
import { getCopy } from '../constants/i18n';
import type { CurrencyCode, LanguageCode, MonthlySeriesPoint } from '../types/finance';
import { formatCurrency } from '../utils/financeMath';

interface CashflowChartProps {
  data: MonthlySeriesPoint[];
  currency: CurrencyCode;
  language: LanguageCode;
  hideBalances: boolean;
}

export function CashflowChart({
  data,
  currency,
  language,
  hideBalances,
}: CashflowChartProps) {
  const t = getCopy(language);
  const [activeIndex, setActiveIndex] = useState<number>(Math.max(0, data.length - 1));

  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.income, d.expense])
  );

  const activePoint = data[activeIndex] ?? data[data.length - 1];

  return (
    <div className="rounded-2xl bg-[#000830] p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-white">{t.cashflowTitle}</h3>
          <p className="text-xs text-white/55">{t.cashflowSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5 text-white/75">
            <span className="h-2.5 w-2.5 rounded-full bg-[#8efe00]" />
            {t.incomeLegend}
          </span>
          <span className="inline-flex items-center gap-1.5 text-white/75">
            <span className="h-2.5 w-2.5 rounded-full bg-[#f0fcd3]" />
            {t.expenseLegend}
          </span>
        </div>
      </div>

      {activePoint && (
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-white/10 bg-[#00020e]/75 px-3 py-2.5 text-xs">
          <div>
            <span className="block text-white/55">{activePoint.label} · {t.incomeLegend}</span>
            <span className="tabular-nums font-semibold text-[#8efe00]">
              {formatCurrency(activePoint.income, currency, hideBalances)}
            </span>
          </div>
          <div>
            <span className="block text-white/55">{t.expenseLegend}</span>
            <span className="tabular-nums font-semibold text-white">
              {formatCurrency(activePoint.expense, currency, hideBalances)}
            </span>
          </div>
          <div>
            <span className="block text-white/55">{t.netLegend}</span>
            <span
              className={`tabular-nums font-semibold ${
                activePoint.net >= 0 ? 'text-[#8efe00]' : 'text-rose-400'
              }`}
            >
              {formatCurrency(activePoint.net, currency, hideBalances)}
            </span>
          </div>
        </div>
      )}

      <div className="mt-5">
        <div className="relative flex h-44 items-end justify-between gap-2 sm:gap-4">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            {[0, 1, 2, 3].map((line) => (
              <div key={line} className="w-full border-t border-dashed border-white/10" />
            ))}
          </div>

          {data.map((point, index) => {
            const incomePct = Math.max(4, Math.round((point.income / maxVal) * 100));
            const expensePct = Math.max(4, Math.round((point.expense / maxVal) * 100));
            const isActive = index === activeIndex;

            return (
              <button
                key={point.month}
                type="button"
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
                className={`group relative z-10 flex h-full flex-1 flex-col items-center justify-end rounded-xl px-1 pt-2 transition-colors ${
                  isActive ? 'bg-white/[0.05]' : 'hover:bg-white/[0.02]'
                }`}
                aria-label={`${point.label}: ${formatCurrency(point.income, currency)} / ${formatCurrency(point.expense, currency)}`}
              >
                <div className="flex h-36 w-full items-end justify-center gap-1 sm:gap-1.5">
                  <div
                    className={`w-3 rounded-t-md transition-all duration-300 sm:w-4 ${
                      isActive
                        ? 'bg-[#8efe00] shadow-[0_0_14px_rgba(142,254,0,0.4)]'
                        : 'bg-[#8efe00]/65 group-hover:bg-[#8efe00]'
                    }`}
                    style={{ height: `${point.income === 0 ? 2 : incomePct}%` }}
                  />
                  <div
                    className={`w-3 rounded-t-md transition-all duration-300 sm:w-4 ${
                      isActive
                        ? 'bg-[#f0fcd3]'
                        : 'bg-white/40 group-hover:bg-white/70'
                    }`}
                    style={{ height: `${point.expense === 0 ? 2 : expensePct}%` }}
                  />
                </div>
                <span
                  className={`mt-2 text-[11px] font-medium ${
                    isActive ? 'text-white' : 'text-white/50'
                  }`}
                >
                  {point.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
