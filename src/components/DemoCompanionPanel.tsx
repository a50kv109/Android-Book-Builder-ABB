import React from 'react';
import { Monitor, Play, PlusCircle, RotateCcw, Smartphone } from 'lucide-react';
import { LayoutMode, LayoutOverride, ScreenId } from '../prototype/types';

interface DemoCompanionPanelProps {
  activeScreen: ScreenId;
  bookOpenCount: number;
  isWarningExpanded: boolean;
  layoutOverride: LayoutOverride;
  resolvedLayoutMode: LayoutMode;
  onChangeLayoutOverride: (next: LayoutOverride) => void;
  onSimulateNextBookOpen: () => void;
  onSelectScreen: (screen: ScreenId) => void;
  onRunScenarioSearch: () => void;
  onRunScenarioReconstruction: () => void;
  onResetDemo: () => void;
}

const SCREEN_LIST: Array<{ id: ScreenId; num: string; title: string; subtitle: string }> = [
  { id: 'card', num: '1', title: 'Карточка книги', subtitle: 'Обложка, паспорт, полнота 74%' },
  { id: 'reader', num: '2', title: 'Чтение', subtitle: 'Текст, маркеры ↺, темы, лакуны' },
  { id: 'toc', num: '3', title: 'Оглавление', subtitle: 'Главы, разделы, разрывы' },
  { id: 'search', num: '4', title: 'Поиск по книге v1', subtitle: 'Карточка, оглавление, текст' },
  { id: 'pdf', num: '5', title: 'Оригинал PDF', subtitle: 'Скан 1962 г., зум, bbox' },
  { id: 'bookmarks', num: '6', title: 'Закладки и история', subtitle: 'Позиция, закладки, переходы' },
  { id: 'status', num: '7', title: 'Состояние книги', subtitle: 'Отчёт G0-02/G0-03 и согласие' },
];

export const DemoCompanionPanel: React.FC<DemoCompanionPanelProps> = ({
  activeScreen,
  bookOpenCount,
  isWarningExpanded,
  layoutOverride,
  resolvedLayoutMode,
  onChangeLayoutOverride,
  onSimulateNextBookOpen,
  onSelectScreen,
  onRunScenarioSearch,
  onRunScenarioReconstruction,
  onResetDemo,
}) => {
  return (
    <aside className="space-y-4">
      {/* Prototype Context + Adaptive Mode + Opening Policy Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-teal-800">ABB Adaptive Reader 2.0</p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">
              Режим смартфона и проверки
            </h2>
          </div>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Сброс</span>
          </button>
        </div>

        {/* Adaptive Layout Override Switcher */}
        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">Макет экрана</span>
            <span className="text-[11px] text-slate-500">
              Активен: <strong>{resolvedLayoutMode === 'smartphone' ? 'Смартфон' : 'Планшет'}</strong>
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="Выбор макета">
            {(
              [
                { id: 'auto', label: 'Авто' },
                { id: 'smartphone', label: 'Смартфон', icon: Smartphone },
                { id: 'tablet', label: 'Планшет', icon: Monitor },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeLayoutOverride(opt.id)}
                className={`flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors ${
                  layoutOverride === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Opening Policy Tester (1..3 expanded -> 4+ collapsed bar) */}
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-slate-900">
              Открытие книги № <span className="font-mono-num">{bookOpenCount}</span>
            </span>
            <span className="text-[11px] font-medium text-amber-900">
              {isWarningExpanded ? 'Предупреждение раскрыто' : 'Компактная полоса'}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
            1–3 открытия — предупреждение раскрыто автоматически; с 4-го сворачивается. Внутренние
            переходы по книге счётчик не увеличивают.
          </p>
          <button
            type="button"
            onClick={onSimulateNextBookOpen}
            className="mt-2 inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 text-xs font-semibold text-amber-950 hover:bg-amber-50"
          >
            <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Следующее открытие книги (+1)</span>
          </button>
        </div>
      </div>

      {/* Key Scenarios */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-slate-900">Демонстрационные сценарии</h3>
        <div className="mt-3 space-y-2.5">
          <button
            type="button"
            onClick={onRunScenarioSearch}
            className="flex min-h-[48px] w-full items-start gap-3 rounded-xl border border-teal-700/30 bg-teal-50/70 p-3 text-left transition-colors hover:bg-teal-100/70"
          >
            <Play className="mt-0.5 h-4 w-4 shrink-0 text-teal-800" aria-hidden="true" />
            <div>
              <div className="text-xs font-semibold text-teal-950">
                Сценарий 1: Поиск по теме → Текст → Оригинал PDF
              </div>
              <div className="mt-0.5 text-[11px] leading-snug text-slate-600">
                Поиск по запросу «Кирхгоф» с переходом к разделу и скану PDF.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onRunScenarioReconstruction}
            className="flex min-h-[48px] w-full items-start gap-3 rounded-xl border border-lime-400/70 bg-[#F4FCE8] p-3 text-left transition-colors hover:bg-[#EAF8D3]"
          >
            <Play className="mt-0.5 h-4 w-4 shrink-0 text-lime-800" aria-hidden="true" />
            <div>
              <div className="text-xs font-semibold text-lime-950">
                Сценарий 2: Проверка восстановленного фрагмента (G0-01)
              </div>
              <div className="mt-0.5 text-[11px] leading-snug text-slate-600">
                Стр. 14, объяснение индекса «R₂» и вырезка оригинального скана.
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Direct 7-Screen Selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">7 экранов концепта</h3>
        <div className="grid grid-cols-1 gap-1.5">
          {SCREEN_LIST.map((scr) => {
            const active = activeScreen === scr.id;
            return (
              <button
                key={scr.id}
                type="button"
                onClick={() => onSelectScreen(scr.id)}
                className={`flex min-h-[42px] items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                  active
                    ? 'border-teal-800 bg-teal-800 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold">
                    {scr.num}. {scr.title}
                  </div>
                  <div className={`truncate text-[11px] ${active ? 'text-teal-100' : 'text-slate-500'}`}>
                    {scr.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};
