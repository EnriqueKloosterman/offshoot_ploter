import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PlayerChoice, PlayerItem, VarRow } from './useInkPlayer';

interface InkPlayerPanelProps {
  items: PlayerItem[];
  choices: PlayerChoice[];
  fadeFrom: number;
  hasStory: boolean;
  canGoBack: boolean;
  showVars: boolean;
  varRows: VarRow[];
  onBack: () => void;
  onRestart: () => void;
  onToggleVars: () => void;
  onChoose: (index: number) => void;
}

const InkPlayerPanel: React.FC<InkPlayerPanelProps> = ({
  items,
  choices,
  fadeFrom,
  hasStory,
  canGoBack,
  showVars,
  varRows,
  onBack,
  onRestart,
  onToggleVars,
  onChoose,
}) => {
  const { t } = useTranslation();

  return (
    <aside className="w-80 shrink-0 border-l border-slate-700/40 bg-stone-900/70 flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-700/30 shrink-0">
        <span className="text-[10px] uppercase tracking-wider text-stone-500 font-semibold">
          {t('inkStudio.player')}
        </span>
        <div className="flex gap-1">
          <button
            onClick={onBack}
            disabled={!hasStory || !canGoBack}
            title={t('inkStudio.back')}
            className="px-2 py-0.5 text-[11px] bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-300 rounded-md transition-colors"
          >
            ← {t('inkStudio.back')}
          </button>
          <button
            onClick={onRestart}
            disabled={!hasStory}
            title={t('inkStudio.restart')}
            className="px-2 py-0.5 text-[11px] bg-stone-800 hover:bg-stone-700 disabled:opacity-40 text-stone-300 rounded-md transition-colors"
          >
            ↺
          </button>
          <button
            onClick={onToggleVars}
            title={t('inkStudio.varsTitle')}
            disabled={!hasStory}
            className={`px-2 py-0.5 text-[11px] font-mono disabled:opacity-40 rounded-md transition-colors ${
              showVars
                ? 'bg-purple-900/60 text-purple-200'
                : 'bg-stone-800 hover:bg-stone-700 text-stone-300'
            }`}
          >
            {'{ }'}
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar">
        {items.length === 0 && (
          <p className="text-xs text-slate-600 italic">{t('inkStudio.playerEmpty')}</p>
        )}
        {items.map((item, i) => {
          const prev = i > 0 ? items[i - 1] : null;
          const fade = i >= fadeFrom ? 'ink-fade-in' : '';
          if (item.type === 'choice') {
            return (
              <div key={i} className={`text-[11px] italic text-emerald-500/80 flex items-start gap-1 ${fade}`}>
                <span className="not-italic">✓</span> {item.value}
              </div>
            );
          }
          if (item.type === 'end') {
            return (
              <div key={i} className={`text-center text-[10px] uppercase tracking-widest text-slate-600 pt-2 ${fade}`}>
                — {t('inkStudio.end')} —
              </div>
            );
          }
          return (
            <React.Fragment key={i}>
              {prev?.type === 'choice' && (
                <div className="text-center text-[10px] text-stone-700 tracking-[0.5em] select-none pt-1">
                  ⁂
                </div>
              )}
              <p
                className={`font-serif text-[15px] leading-relaxed text-stone-200 whitespace-pre-wrap ${fade}`}
              >
                {item.value}
              </p>
            </React.Fragment>
          );
        })}
      </div>
      {showVars && (
        <div className="border-t border-slate-700/30 max-h-36 overflow-y-auto px-3 py-2 space-y-1 bg-stone-950/60 shrink-0 custom-scrollbar">
          {varRows.length === 0 ? (
            <p className="text-[11px] italic text-stone-600">{t('inkStudio.noVars')}</p>
          ) : (
            varRows.map((v) => (
              <div key={v.name} className="flex justify-between gap-3 text-[11px]">
                <span className="font-mono text-purple-300 shrink-0">{v.name}</span>
                <span className="font-mono text-stone-300 truncate text-right">{v.value}</span>
              </div>
            ))
          )}
        </div>
      )}
      {choices.length > 0 && (
        <div className="border-t border-slate-700/30 p-3 space-y-2 shrink-0">
          {choices.map((c, i) => (
            <button
              key={c.index}
              onClick={() => onChoose(c.index)}
              title={`${t('inkStudio.choiceKey')} ${i + 1}`}
              className="group w-full text-left px-3 py-2.5 text-xs bg-stone-800 hover:bg-emerald-900/30 border border-stone-700 hover:border-emerald-600/50 text-stone-200 rounded-lg transition-colors flex items-center gap-2"
            >
              <span className="shrink-0 w-5 h-5 rounded border border-stone-600 group-hover:border-emerald-500 text-[10px] font-bold text-stone-400 group-hover:text-emerald-300 flex items-center justify-center">
                {i + 1}
              </span>
              <span className="flex-1">{c.text}</span>
              <span className="opacity-0 group-hover:opacity-100 transition-opacity text-emerald-400">→</span>
            </button>
          ))}
        </div>
      )}
    </aside>
  );
};

export default InkPlayerPanel;
