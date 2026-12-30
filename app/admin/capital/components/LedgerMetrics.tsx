'use client';
import { Wallet, ArrowDownLeft, ArrowUpRight, Clock } from 'lucide-react';

interface LedgerMetricsProps {
  commonFundBalance: number;
  periodLabel: string;
  cashCapital: number;
  revenue: number;
  fundExpense: number;
  selfPaidExpense: number;
  pending: number;
}

const formatMoney = (amount: number) => `${Math.round(amount).toLocaleString('vi-VN')} đ`;

export default function LedgerMetrics({
  commonFundBalance,
  periodLabel,
  cashCapital,
  revenue,
  fundExpense,
  selfPaidExpense,
  pending,
}: LedgerMetricsProps) {
  const totalIncome = cashCapital + revenue;
  const totalExpense = fundExpense + selfPaidExpense;

  return (
    <section aria-label="Tổng quan số tiền" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex flex-col justify-between rounded-2xl border-2 border-emerald-500/35 bg-slate-900 p-4 shadow-sm">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
            <Wallet className="h-4 w-4 shrink-0" aria-hidden="true" />
            Tiền chung hiện có
          </p>
          <p className={`mt-2 text-xl font-bold tabular-nums sm:text-2xl ${commonFundBalance >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
            {formatMoney(commonFundBalance)}
          </p>
        </div>
        <p className="mt-3 border-t border-slate-800 pt-2 text-xs text-slate-400">
          Tổng tiền thực tế còn trong tài khoản / két chung (từ đầu tới nay).
        </p>
      </div>

      <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <ArrowDownLeft className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            Tiền vào · {periodLabel}
          </p>
          <p className="mt-2 text-xl font-bold tabular-nums text-emerald-400 sm:text-2xl">
            +{formatMoney(totalIncome)}
          </p>
        </div>
        <div className="mt-3 space-y-1 border-t border-slate-800 pt-2 text-xs text-slate-400">
          <div className="flex justify-between gap-2">
            <span>Góp vào tiền chung</span>
            <span className="font-medium tabular-nums text-slate-200">{formatMoney(cashCapital)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Doanh thu</span>
            <span className="font-medium tabular-nums text-slate-200">{formatMoney(revenue)}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <ArrowUpRight className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            Tổng chi xưởng · {periodLabel}
          </p>
          <p className="mt-2 text-xl font-bold tabular-nums text-rose-400 sm:text-2xl">
            -{formatMoney(totalExpense)}
          </p>
        </div>
        <div className="mt-3 space-y-1 border-t border-slate-800 pt-2 text-xs text-slate-400">
          <div className="flex justify-between gap-2">
            <span>Từ tiền chung</span>
            <span className="font-medium tabular-nums text-slate-200">{formatMoney(fundExpense)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span>Cổ đông tự chi</span>
            <span className="font-medium tabular-nums text-amber-300">{formatMoney(selfPaidExpense)}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900 p-4">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <Clock className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            Còn chưa trả · {periodLabel}
          </p>
          <p className="mt-2 text-xl font-bold tabular-nums text-amber-300 sm:text-2xl">
            {formatMoney(pending)}
          </p>
        </div>
        <p className="mt-3 border-t border-slate-800 pt-2 text-xs text-slate-400">
          {pending > 0 ? 'Các khoản lương / hóa đơn đang chờ thanh toán.' : 'Không có khoản chờ thanh toán trong kỳ này.'}
        </p>
      </div>
    </section>
  );
}
