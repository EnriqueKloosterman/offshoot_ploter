import React from 'react';
import { useTranslation } from 'react-i18next';
import { fragmentForLine, parseErrorLine } from '../../lib/ink';
import type { InkDiagnostic, InkFragment } from '../../lib/ink';

interface InkDiagnosticsPanelProps {
  diagnostics: InkDiagnostic[];
  compileOk: boolean | null;
  fullMode: boolean;
  fragments: InkFragment[];
  onJumpToFragment: (fragment: InkFragment) => void;
}

const InkDiagnosticsPanel: React.FC<InkDiagnosticsPanelProps> = ({
  diagnostics,
  compileOk,
  fullMode,
  fragments,
  onJumpToFragment,
}) => {
  const { t } = useTranslation();

  return (
    <>
      {(diagnostics.length > 0 || compileOk === false) && (
        <div className="max-h-36 overflow-y-auto border-t border-slate-700/40 bg-red-950/20 shrink-0">
          {diagnostics.length === 0 && (
            <div className="px-4 py-2 text-xs text-red-300">{t('inkStudio.emptySource')}</div>
          )}
          {diagnostics.map((d, i) => {
            const line = parseErrorLine(d.message);
            const fragment = fullMode && line !== null ? fragmentForLine(fragments, line) : null;
            return (
              <div
                key={i}
                className={`px-4 py-1.5 text-xs flex items-start gap-2 ${
                  d.severity === 'error' ? 'text-red-300' : 'text-amber-300'
                }`}
              >
                <span className="shrink-0 font-bold">{d.severity === 'error' ? '✕' : '⚠'}</span>
                <span className="min-w-0 break-all">{d.message}</span>
                {fragment && (
                  <button
                    onClick={() => onJumpToFragment(fragment)}
                    className="shrink-0 px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 text-[10px]"
                    title={t('inkStudio.jumpToNode')}
                  >
                    {fragment.nodeTitle} →
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
      {compileOk === true && diagnostics.length === 0 && (
        <div className="px-4 py-1.5 border-t border-slate-700/40 bg-emerald-950/20 text-xs text-emerald-400 shrink-0">
          ✓ {t('inkStudio.noErrors')}
        </div>
      )}
    </>
  );
};

export default InkDiagnosticsPanel;
