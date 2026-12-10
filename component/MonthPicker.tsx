// component/MonthPicker.tsx
'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

interface MonthPickerProps {
  value: string;
  onChange: (newValue: string) => void;
  accent?: 'default' | 'purple';
  triggerId?: string;
  label?: string;
  describedBy?: string;
}

const MONTH_LABELS = [
  'Tháng 1',
  'Tháng 2',
  'Tháng 3',
  'Tháng 4',
  'Tháng 5',
  'Tháng 6',
  'Tháng 7',
  'Tháng 8',
  'Tháng 9',
  'Tháng 10',
  'Tháng 11',
  'Tháng 12',
];

export default function MonthPicker({ value, onChange, accent = 'default', triggerId, label, describedBy }: MonthPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'MONTH' | 'YEAR'>('MONTH');

  const selectedYear = value ? parseInt(value.split('-')[0], 10) : new Date().getFullYear();
  const selectedMonth = value ? parseInt(value.split('-')[1], 10) : new Date().getMonth() + 1;
  const [navYear, setNavYear] = useState(selectedYear);
  const pickerContainerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popupId = useId();
  const selectedLabel = `Tháng ${String(selectedMonth).padStart(2, '0')} / ${selectedYear}`;

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (pickerContainerRef.current && !pickerContainerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }

    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  useEffect(() => {
    if (value) {
      setNavYear(parseInt(value.split('-')[0], 10));
    }
  }, [value]);

  const handleStepPrev = () => {
    let year = selectedYear;
    let month = selectedMonth - 1;

    if (month === 0) {
      month = 12;
      year -= 1;
    }

    onChange(`${year}-${String(month).padStart(2, '0')}`);
  };

  const handleStepNext = () => {
    let year = selectedYear;
    let month = selectedMonth + 1;

    if (month === 13) {
      month = 1;
      year += 1;
    }

    onChange(`${year}-${String(month).padStart(2, '0')}`);
  };

  const handleMonthClick = (monthIndex: number) => {
    const formattedMonth = String(monthIndex + 1).padStart(2, '0');
    onChange(`${navYear}-${formattedMonth}`);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleYearClick = (year: number) => {
    setNavYear(year);
    setViewMode('MONTH');
  };

  const startYearRange = Math.floor(navYear / 12) * 12;
  const yearsGridArray = Array.from({ length: 12 }, (_, index) => startYearRange + index);

  const textColor = accent === 'purple' ? 'text-purple-400' : 'text-emerald-400';
  const bgColor = accent === 'purple' ? 'bg-purple-700' : 'bg-emerald-700';
  const hoverColor =
    accent === 'purple'
      ? 'hover:bg-purple-500/20 hover:text-purple-300'
      : 'hover:bg-emerald-500/20 hover:text-emerald-300';
  const borderTheme = accent === 'purple' ? 'border-purple-500/30' : 'border-emerald-500/30';

  return (
    <div
      className="relative flex items-center gap-1 bg-slate-950 p-1 rounded-[var(--radius-control)] border border-slate-700 select-none"
      ref={pickerContainerRef}
      role={label ? 'group' : undefined}
      aria-label={label}
    >
      <button
        type="button"
        aria-label="Tháng trước"
        onClick={handleStepPrev}
        className="p-1.5 text-slate-400 hover:text-white transition rounded-lg hover:bg-slate-900"
      >
        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
      </button>

      <button
        type="button"
        id={triggerId}
        ref={triggerRef}
        aria-label={label ? `${label}: ${selectedLabel}` : undefined}
        aria-describedby={describedBy}
        aria-expanded={isOpen}
        aria-controls={isOpen ? popupId : undefined}
        onClick={() => {
          setIsOpen(!isOpen);
          setViewMode('MONTH');
          setNavYear(selectedYear);
        }}
        className={`flex items-center justify-center gap-2 py-1.5 rounded-lg transition group hover:bg-slate-900 ${label ? 'min-w-0 flex-1 px-2' : 'min-w-[145px] px-3'} ${textColor}`}
      >
        <CalendarDays className="w-3.5 h-3.5 shrink-0 opacity-70 group-hover:opacity-100 transition" aria-hidden="true" />
        <span className="text-xs font-black font-mono tracking-wide mt-0.5">
          {selectedLabel}
        </span>
        <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-50" aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-label="Tháng sau"
        onClick={handleStepNext}
        className="p-1.5 text-slate-400 hover:text-white transition rounded-lg hover:bg-slate-900"
      >
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          id={popupId}
          className={`absolute top-full right-0 mt-2 z-[100] w-64 max-w-[calc(100vw-3rem)] bg-slate-900 border ${borderTheme} rounded-[var(--radius-surface)] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150`}
        >
          <div className="flex justify-between items-center px-4 py-2.5 border-b border-slate-800 bg-slate-950/60">
            <button
              type="button"
              aria-label={viewMode === 'MONTH' ? 'Năm trước' : 'Nhóm năm trước'}
              onClick={() => setNavYear((prev) => prev - (viewMode === 'MONTH' ? 1 : 12))}
              className="p-1 text-slate-400 hover:text-white rounded bg-slate-950 border border-slate-800 transition"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'MONTH' ? 'YEAR' : 'MONTH')}
              className={`text-xs font-black font-mono tracking-wider hover:underline uppercase ${textColor}`}
            >
              {viewMode === 'MONTH' ? `Năm ${navYear}` : `${yearsGridArray[0]} - ${yearsGridArray[11]}`}
            </button>

            <button
              type="button"
              onClick={() => setNavYear((prev) => prev + (viewMode === 'MONTH' ? 1 : 12))}
              aria-label={viewMode === 'MONTH' ? 'Năm sau' : 'Nhóm năm sau'}
              className="p-1 text-slate-400 hover:text-white rounded bg-slate-950 border border-slate-800 transition"
            >
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="p-3 bg-slate-900">
            {viewMode === 'MONTH' ? (
              <div className="grid grid-cols-3 gap-2">
                {MONTH_LABELS.map((label, index) => {
                  const isCurrentActive = selectedYear === navYear && selectedMonth === index + 1;

                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => handleMonthClick(index)}
                      className={`py-2.5 rounded-xl text-[10px] font-bold tracking-tight transition text-center ${
                        isCurrentActive
                          ? `${bgColor} text-white shadow-md font-black`
                          : `text-slate-300 bg-slate-950 border border-slate-800/60 ${hoverColor}`
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {yearsGridArray.map((year) => {
                  const isCurrentActive = selectedYear === year;

                  return (
                    <button
                      key={year}
                      type="button"
                      onClick={() => handleYearClick(year)}
                      className={`py-2.5 rounded-xl text-xs font-mono font-bold transition text-center ${
                        isCurrentActive
                          ? `${bgColor} text-white shadow-md font-black`
                          : `text-slate-300 bg-slate-950 border border-slate-800/60 ${hoverColor}`
                      }`}
                    >
                      {year}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
