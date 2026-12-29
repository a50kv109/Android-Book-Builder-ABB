import React from 'react';
import { Monitor, Smartphone, Sparkles } from 'lucide-react';
import { LayoutMode, LayoutOverride } from '../prototype/types';

interface LayoutModeSwitcherProps {
  layoutOverride: LayoutOverride;
  resolvedLayoutMode: LayoutMode;
  onChange: (next: LayoutOverride) => void;
  compact?: boolean;
}

const OPTIONS: Array<{
  id: LayoutOverride;
  label: string;
  title: string;
}> = [
  { id: 'auto', label: 'Авто', title: 'Автоматический выбор по ширине окна' },
  { id: 'smartphone', label: 'Смартфон', title: 'Принудительный компактный режим смартфона' },
  { id: 'tablet', label: 'Планшет', title: 'Принудительный расширенный режим планшета' },
];

export const LayoutModeSwitcher: React.FC<LayoutModeSwitcherProps> = ({
  layoutOverride,
  resolvedLayoutMode,
  onChange,
  compact = false,
}) => {
  const activeModeLabel =
    resolvedLayoutMode === 'smartphone'
      ? 'Смартфон'
      : resolvedLayoutMode === 'intermediate'
      ? 'Средний'
      : 'Планшет';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div
        role="group"
        aria-label="Переключатель компоновки"
        className={`inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 ${
          compact ? '' : 'border border-slate-200/80'
        }`}
      >
        {OPTIONS.map((opt) => {
          const isSelected = layoutOverride === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              aria-pressed={isSelected}
              title={opt.title}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-md font-medium transition-colors ${
                compact ? 'min-h-[32px] px-2 text-[11px]' : 'min-h-[36px] px-2.5 text-xs'
              } ${
                isSelected
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.id === 'auto' && <Sparkles className="h-3 w-3 text-teal-700" aria-hidden="true" />}
              {opt.id === 'smartphone' && <Smartphone className="h-3 w-3" aria-hidden="true" />}
              {opt.id === 'tablet' && <Monitor className="h-3 w-3" aria-hidden="true" />}
              <span>{opt.label}</span>
            </button>
          );
        })}
      </div>

      {!compact && (
        <span className="text-[11px] text-slate-500 whitespace-nowrap">
          Активно: <strong className="font-medium text-slate-700">{activeModeLabel}</strong>
        </span>
      )}
    </div>
  );
};
