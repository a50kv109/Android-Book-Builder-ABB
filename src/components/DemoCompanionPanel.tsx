import React from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { ScreenId } from '../prototype/types';

interface DemoCompanionPanelProps {
  activeScreen: ScreenId;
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
  onSelectScreen,
  onRunScenarioSearch,
  onRunScenarioReconstruction,
  onResetDemo,
}) => {
  return (
    <aside className="space-y-4">
      {/* Prototype Context Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-teal-800">ABB Reader UI Concept</p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">
              Визуальный прототип книги-приложения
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
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          Одна книга — одно самостоятельное Android-приложение. Демонстрируется работа с
          вымышленным учебником «Основы электротехники» (1962) без импорта реального BPKG и без
          генерации производственного Android-кода.
        </p>
      </div>

      {/* Key Scenarios (Part III) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-slate-900">Демонстрационные сценарии</h3>
        <p className="mt-1 text-xs text-slate-600">
          Быстрый запуск основных пользовательских переходов для проверки концепта.
        </p>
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
                Откроет поиск по запросу «Кирхгоф» с результатами из оглавления, заголовков и
                основного текста для перехода к разделу и PDF.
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
                Откроет стр. 14 и карточку обоснования восстановления индекса «R₂» с вырезкой скана
                и переходом к оригиналу.
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Direct 7-Screen Selector */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="mb-3 text-sm font-semibold text-slate-900">7 экранов концепта</h3>
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
          {SCREEN_LIST.map((scr) => {
            const active = activeScreen === scr.id;
            return (
              <button
                key={scr.id}
                type="button"
                onClick={() => onSelectScreen(scr.id)}
                className={`flex min-h-[44px] items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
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

      {/* Honest Boundaries Note */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600">
        <p className="font-semibold text-slate-800">Границы прототипа</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px]">
          <li>Данные книги демонстрационные; импорт реальных `.bpkg` и сборка APK не выполняются.</li>
          <li>Поиск v1 охватывает карточку, оглавление, заголовки и текст; формулы, таблицы и семантический поиск обозначены как будущие расширения.</li>
          <li>Оценка 74% (≤ 80% по решению G0-03) показана с обязательным согласием заказчика и честным указанием некалиброванности метода.</li>
        </ul>
      </div>
    </aside>
  );
};
