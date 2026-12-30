// app/admin/capital/components/CapitalShareCard.tsx
'use client';

import { useState } from 'react';
import { ShieldCheck, User, ChevronDown, ChevronUp } from 'lucide-react';
import { EXPENSE_GROUP_LABELS } from '@/lib/system-metadata-defaults';
import type { PersonalAdvance, ShareholderContributionSummary } from '@/lib/types/finance';

interface CapitalShareCardProps {
  periodContributions: ShareholderContributionSummary[];
  allTimeContributions: ShareholderContributionSummary[];
  periodLabel: string;
  canPay: boolean;
  onRefund: (advance: PersonalAdvance) => void;
}

const formatMoney = (amount: number) => `${Math.round(amount).toLocaleString('vi-VN')} đ`;

export default function CapitalShareCard({
  periodContributions,
  allTimeContributions,
  periodLabel,
  canPay,
  onRefund,
}: CapitalShareCardProps) {
  const [scope, setScope] = useState<'period' | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const items = scope === 'period' ? periodContributions : allTimeContributions;

  return (
    <section aria-label="Đóng góp của cổ đông" className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-blue-400" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-100">Đóng góp của cổ đông</h2>
        </div>
        <div role="group" aria-label="Phạm vi đóng góp cổ đông" className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
          <button
            type="button"
            aria-pressed={scope === 'period'}
            onClick={() => setScope('period')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${scope === 'period' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'}`}
          >
            {periodLabel}
          </button>
          <button
            type="button"
            aria-pressed={scope === 'all'}
            onClick={() => setScope('all')}
            className={`rounded-md px-3 py-1.5 font-medium transition ${scope === 'all' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'}`}
          >
            Từ đầu tới nay
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="py-2 text-center text-xs text-slate-400">Chưa có dữ liệu đóng góp của cổ đông.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((member) => {
            const key = String(member.shareholderId);
            const isExpanded = expandedId === key;
            const groupRows = (['PAYROLL', 'MATERIAL', 'OTHER', 'UNCLASSIFIED'] as const)
              .map((code) => ({ code, label: EXPENSE_GROUP_LABELS[code], amount: member.byExpenseGroup[code] }))
              .filter((row) => row.amount > 0);
            const refundableAdvances = member.advances.filter((adv) => Number(adv.advanced) - Number(adv.refunded) > 0);

            return (
              <div key={key} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-lg border border-slate-800 bg-slate-900 p-1.5">
                      <User className="h-4 w-4 text-slate-300" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-100">{member.name}</h3>
                      <p className="text-xs text-slate-400">Tổng đã đóng góp</p>
                    </div>
                  </div>
                  <p className="text-lg font-bold tabular-nums text-emerald-300">
                    {formatMoney(member.totalContribution)}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-3">
                    <span className="block text-xs text-slate-400">Góp vào tiền chung</span>
                    <span className="mt-1 block text-sm font-bold tabular-nums text-emerald-400">
                      {formatMoney(member.cashCapital)}
                    </span>
                    {member.pendingCapital > 0 && (
                      <span className="mt-0.5 block text-[11px] text-amber-300">Chờ nhận {formatMoney(member.pendingCapital)}</span>
                    )}
                  </div>
                  <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-3">
                    <span className="block text-xs text-slate-400">Tự chi cho xưởng</span>
                    <span className="mt-1 block text-sm font-bold tabular-nums text-amber-300">
                      {formatMoney(member.selfPaidOutstanding)}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-slate-400">Tách riêng để hoàn sau</span>
                  </div>
                </div>

                {member.refundedTotal > 0 && (
                  <p className="text-xs text-slate-400">
                    Đã hoàn lại từ tiền chung: <strong className="tabular-nums text-slate-200">{formatMoney(member.refundedTotal)}</strong>
                  </p>
                )}

                {(groupRows.length > 0 || refundableAdvances.length > 0) && (
                  <div className="border-t border-slate-800/80 pt-2">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedId(isExpanded ? null : key)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                    >
                      {isExpanded ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
                      {isExpanded ? 'Ẩn chi tiết tự chi' : 'Chi tiết tự chi'}
                    </button>

                    {isExpanded && (
                      <div className="mt-3 space-y-3 text-xs">
                        {groupRows.length > 0 && (
                          <div className="space-y-1 rounded-lg border border-slate-800 bg-slate-900/50 p-3">
                            <p className="font-semibold text-slate-300">Theo nhóm chi</p>
                            {groupRows.map((row) => (
                              <div key={row.code} className="flex justify-between gap-2 text-slate-400">
                                <span>{row.label}</span>
                                <span className="font-medium tabular-nums text-slate-200">{formatMoney(row.amount)}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {refundableAdvances.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="font-semibold text-slate-300">Các khoản tự chi (hoàn lại khi có doanh thu)</p>
                            <ul className="divide-y divide-slate-800 rounded-lg border border-slate-800 bg-slate-900/40">
                              {refundableAdvances.map((adv) => {
                                const remaining = Number(adv.advanced) - Number(adv.refunded);
                                return (
                                  <li key={adv.ledger_id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                                    <span className="text-slate-300">
                                      {adv.category} · <span className="text-slate-400">{adv.month_period}</span> · <strong className="tabular-nums text-amber-300">{formatMoney(remaining)}</strong>
                                    </span>
                                    {canPay && remaining > 0 && (
                                      <button type="button" className="admin-button-secondary" onClick={() => onRefund(adv)}>
                                        Hoàn tiền tự chi
                                      </button>
                                    )}
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
