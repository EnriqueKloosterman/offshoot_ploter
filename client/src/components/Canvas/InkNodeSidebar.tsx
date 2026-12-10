import React from 'react';
import { useTranslation } from 'react-i18next';
import type { INode } from '../../context/projectTypes';
import { countWords, hasInkContent } from '../../lib/ink';
import type { InkNodeStatus } from './inkStatusContext';

interface InkNodeSidebarProps {
  groupedByChapter: { map: Map<string, INode[]>; unassigned: INode[] };
  selectedNodeId: string | null;
  nodeStatus: Record<string, InkNodeStatus>;
  onSelectNode: (nodeId: string) => void;
}

const InkNodeSidebar: React.FC<InkNodeSidebarProps> = ({
  groupedByChapter,
  selectedNodeId,
  nodeStatus,
  onSelectNode,
}) => {
  const { t } = useTranslation();

  const renderNodeButton = (node: INode) => {
    const active = node.id === selectedNodeId;
    const hasScript = hasInkContent(node);
    const st = nodeStatus[node.id];
    const dotClass = !hasScript
      ? 'border border-slate-600'
      : st === 'error'
        ? 'bg-red-400'
        : st === 'warning'
          ? 'bg-amber-400'
          : 'bg-emerald-400';
    return (
      <button
        key={node.id}
        onClick={() => onSelectNode(node.id)}
        className={`w-full text-left px-3 py-1.5 rounded-md text-xs transition-colors flex items-center gap-2 border-l-2 ${
          active
            ? 'bg-emerald-700/30 text-emerald-100 border-l-emerald-400'
            : 'hover:bg-slate-700/50 text-slate-300 border-l-transparent'
        }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} />
        <span className="truncate flex-1">{node.data.title || node.id}</span>
        {hasScript && (
          <span className="ml-auto shrink-0 text-[10px] text-slate-500 tabular-nums">
            {countWords(node.data.inkContent)}
          </span>
        )}
      </button>
    );
  };

  return (
    <aside className="w-56 shrink-0 border-r border-slate-700/40 bg-slate-900/60 overflow-y-auto p-2 space-y-3">
      {[...groupedByChapter.map.entries()].map(([chapterId, chNodes]) => (
        <div key={chapterId}>
          <div className="px-3 pb-1 text-[10px] uppercase tracking-wider text-slate-500 font-semibold truncate">
            {chapterId}
          </div>
          <div className="space-y-0.5">{chNodes.map(renderNodeButton)}</div>
        </div>
      ))}
      {groupedByChapter.unassigned.length > 0 && (
        <div>
          <div className="px-3 pb-1 text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
            {t('inkStudio.unassigned')}
          </div>
          <div className="space-y-0.5">{groupedByChapter.unassigned.map(renderNodeButton)}</div>
        </div>
      )}
    </aside>
  );
};

export default InkNodeSidebar;
