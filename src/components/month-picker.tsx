'use client';

import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';

const MONTHS_SHORT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function formatPeriodLabel(ym: string): string {
  const date = new Date(`${ym}-01T12:00:00`);
  const raw = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : ym;
}

type MonthPickerProps = {
  value: string;
  onChange: (next: string) => void;
  currentMonth: string;
};

export function MonthPicker({ value, onChange, currentMonth }: MonthPickerProps) {
  const [open, setOpen] = useState(false);
  const selectedYear = Number(value.slice(0, 4)) || new Date().getFullYear();
  const [year, setYear] = useState(selectedYear);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setYear(Number(value.slice(0, 4)) || new Date().getFullYear());

    function onPointerDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    }

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open, value]);

  function selectMonth(next: string) {
    onChange(next);
    setOpen(false);
  }

  return (
    <div className="mp-wrap" ref={rootRef}>
      <button
        type="button"
        className="period"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Selecionar mês (${formatPeriodLabel(value)})`}
        onClick={() => setOpen((prev) => !prev)}
      >
        <CalendarDays size={16} aria-hidden="true" />
        <span>{formatPeriodLabel(value)}</span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={open ? 'mp-chev open' : 'mp-chev'}
        />
      </button>

      {open && (
        <div className="mp-pop" role="dialog" aria-label="Selecionar mês">
          <div className="mp-head">
            <button
              type="button"
              className="mp-nav"
              aria-label="Ano anterior"
              onClick={() => setYear((y) => y - 1)}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <strong>{year}</strong>
            <button
              type="button"
              className="mp-nav"
              aria-label="Próximo ano"
              onClick={() => setYear((y) => y + 1)}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="mp-grid">
            {MONTHS_SHORT.map((label, index) => {
              const ym = `${year}-${String(index + 1).padStart(2, '0')}`;
              const isSelected = ym === value;
              const isCurrent = ym === currentMonth;
              return (
                <button
                  key={ym}
                  type="button"
                  className="mp-month"
                  aria-pressed={isSelected}
                  data-current={isCurrent ? 'true' : undefined}
                  onClick={() => selectMonth(ym)}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="mp-foot">
            <button
              type="button"
              className="link"
              disabled={value === currentMonth}
              onClick={() => selectMonth(currentMonth)}
            >
              Mês atual
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
