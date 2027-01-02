'use client';

import type { LedgerPeriodMode, MonthlyLedgerBreakdown } from '@/lib/types/finance';

const formatMoney = (amount: number) => `${Math.round(amount).toLocaleString('vi-VN')} đ`;

function shortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts[parts.length - 1] || fullName;
}

function formatMonthLabel(period: string): string {
  const [month, year] = period.split('/');
  return `Tháng ${Number(month)}/${year}`;
}

export default function MonthlyBreakdownSection({
  mode,
  periodLabel,
  breakdowns,
  activeMonthPeriod,
  onSelectMonth,
  onBackToQuarter,
}: {
  mode: LedgerPeriodMode;
  periodLabel: string;
  breakdowns: MonthlyLedgerBreakdown[];
  activeMonthPeriod?: string;
  onSelectMonth: (monthPeriod: string) => void;
  onBackToQuarter?: () => void;
}) {
  if (breakdowns.length === 0) return null;

  if (mode === 'month') {
    const current = breakdowns.find((item) => item.monthPeriod === activeMonthPeriod) ?? breakdowns[breakdowns.length - 1];
    const previous = breakdowns.length > 1 && breakdowns[0].monthPeriod !== current.monthPeriod ? breakdowns[0] : null;
    const expenseDiff = previous ? current.totalExpense - previous.totalExpense : null;

    return (
      <section aria-label="Tổng kết tháng đang xem" className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Tổng kết {formatMonthLabel(current.monthPeriod)}</h2>
            {previous && expenseDiff !== null && (
              <p className="mt-1 text-xs text-slate-400">
                So với {formatMonthLabel(previous.monthPeriod)}:{' '}
                {expenseDiff === 0
                  ? 'tổng chi không đổi.'
                  : expenseDiff > 0
                    ? `chi tăng ${formatMoney(expenseDiff)}.`
                    : `chi giảm ${formatMoney(Math.abs(expenseDiff))}.`}
              </p>
            )}
          </div>
          {onBackToQuarter && (
            <button type="button" onClick={onBackToQuarter} className="admin-button-secondary">
              Xem lại cả quý
            </button>
          )}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <span className="block text-xs text-slate-400">Tiền vào</span>
            <span className="mt-1 block text-base font-bold tabular-nums text-emerald-400">+{formatMoney(current.income)}</span>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <span className="block text-xs text-slate-400">Chi từ tiền chung</span>
            <span className="mt-1 block text-base font-bold tabular-nums text-rose-400">-{formatMoney(current.fundExpense)}</span>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <span className="block text-xs text-slate-400">Cổ đông tự chi</span>
            <span className="mt-1 block text-base font-bold tabular-nums text-amber-300">{formatMoney(current.selfPaidTotal)}</span>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <span className="block text-xs text-slate-400">Chênh lệch tiền chung</span>
            <span className={`mt-1 block text-base font-bold tabular-nums ${current.netCashChange >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
              {current.netCashChange >= 0 ? '+' : ''}{formatMoney(current.netCashChange)}
            </span>
          </div>
        </div>
      </section>
    );
  }

  if (mode === 'all') {
    return (
      <section aria-label="Tổng kết theo từng tháng" className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-100">Tổng kết theo từng tháng</h2>
          <span className="text-xs text-slate-400">Bấm vào tháng để xem chi tiết</span>
        </div>
        <div className="max-h-72 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-slate-900 text-slate-400">
              <tr className="border-b border-slate-800">
                <th className="py-2 pr-3 font-medium">Tháng</th>
                <th className="py-2 px-3 text-right font-medium">Tiền vào</th>
                <th className="py-2 px-3 text-right font-medium">Chi tiền chung</th>
                <th className="py-2 px-3 text-right font-medium">Cổ đông tự chi</th>
                <th className="py-2 pl-3 text-right font-medium">Chênh lệch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {breakdowns.map((item) => (
                <tr key={item.monthPeriod} className="hover:bg-slate-800/40">
                  <td className="py-2.5 pr-3">
                    <button type="button" onClick={() => onSelectMonth(item.monthPeriod)} className="font-semibold text-cyan-300 hover:underline">
                      {formatMonthLabel(item.monthPeriod)}
                    </button>
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-emerald-400">+{formatMoney(item.income)}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-rose-400">-{formatMoney(item.fundExpense)}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-amber-300">{formatMoney(item.selfPaidTotal)}</td>
                  <td className={`py-2.5 pl-3 text-right font-semibold tabular-nums ${item.netCashChange >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {item.netCashChange >= 0 ? '+' : ''}{formatMoney(item.netCashChange)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  return (
    <section aria-label={`Tổng kết từng tháng trong ${periodLabel}`} className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-100">Tổng kết từng tháng trong {periodLabel}</h2>
        <span className="text-xs text-slate-400">Bấm vào tháng để lọc chi tiết</span>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {breakdowns.map((item) => {
          const totalVolume = item.income + item.totalExpense;
          const incomePct = totalVolume > 0 ? Math.round((item.income / totalVolume) * 100) : 0;
          const expensePct = totalVolume > 0 ? 100 - incomePct : 0;

          return (
            <button
              key={item.monthPeriod}
              type="button"
              onClick={() => onSelectMonth(item.monthPeriod)}
              className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-left transition hover:border-cyan-500/50 hover:bg-slate-900/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-100">{formatMonthLabel(item.monthPeriod)}</span>
                  {item.pending > 0 && (
                    <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                      Chưa trả {formatMoney(item.pending)}
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Tiền vào</span>
                    <span className="text-sm font-bold tabular-nums text-emerald-400">+{formatMoney(item.income)}</span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Tổng chi</span>
                      <span className="text-sm font-bold tabular-nums text-rose-400">-{formatMoney(item.totalExpense)}</span>
                    </div>
                    {(item.fundExpense > 0 || item.selfPaidByPerson.length > 0) && (
                      <div className="mt-1 space-y-0.5 border-l-2 border-slate-800 pl-2.5 text-[11px] text-slate-400">
                        {item.fundExpense > 0 && (
                          <div className="flex justify-between gap-2">
                            <span>Tiền chung</span>
                            <span className="tabular-nums text-slate-300">{formatMoney(item.fundExpense)}</span>
                          </div>
                        )}
                        {item.selfPaidByPerson.map((entry) => (
                          <div key={entry.person} className="flex justify-between gap-2">
                            <span>{shortName(entry.person)} tự chi</span>
                            <span className="tabular-nums text-amber-300">{formatMoney(entry.amount)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2">
                {totalVolume > 0 && (
                  <div className="mb-2 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-800" aria-hidden="true">
                    {incomePct > 0 && <div className="bg-emerald-500" style={{ width: `${incomePct}%` }} />}
                    {expensePct > 0 && <div className="bg-rose-500" style={{ width: `${expensePct}%` }} />}
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-slate-800/80 pt-2 text-xs">
                  <span className="text-slate-400">{item.netCashChange >= 0 ? 'Dư tiền chung' : 'Hụt tiền chung'}</span>
                  <span className={`font-bold tabular-nums ${item.netCashChange >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {item.netCashChange >= 0 ? '+' : ''}{formatMoney(item.netCashChange)}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
