import React from 'react';
import AIPanel from './AIPanel';
import CharacterGraphView from './CharacterGraphView';
import ManuscriptEditor from './ManuscriptEditor';
import OutlineView from './OutlineView';
import StoryBibleView from './StoryBibleView';
import StoryFlowView from './StoryFlowView';
import TimelineView from './TimelineView';
import type { CanvasView } from './canvasViews';
import type { InkNodeStatus } from './inkStatusContext';

const InkStudioView = React.lazy(() => import('./InkStudioView'));

interface CanvasActiveViewProps {
  view: Exclude<CanvasView, 'graph'>;
  inkStudioNodeId: string | null;
  onInkStatusMap: (status: Record<string, InkNodeStatus>) => void;
  onCloseInk: () => void;
}

// Vistas que sustituyen al lienzo de tarjetas.
const CanvasActiveView: React.FC<CanvasActiveViewProps> = ({
  view,
  inkStudioNodeId,
  onInkStatusMap,
  onCloseInk,
}) => {
  switch (view) {
    case 'ai':
      return <AIPanel />;
    case 'charGraph':
      return <CharacterGraphView />;
    case 'manuscript':
      return <ManuscriptEditor />;
    case 'timeline':
      return <TimelineView />;
    case 'outline':
      return <OutlineView />;
    case 'storyBible':
      return <StoryBibleView />;
    case 'storyFlow':
      return <StoryFlowView />;
    case 'ink':
      return (
        <React.Suspense
          fallback={
            <div className="h-full w-full bg-slate-900 flex items-center justify-center">
              <span className="text-slate-500 text-sm">Cargando Ink Studio...</span>
            </div>
          }
        >
          <InkStudioView
            initialNodeId={inkStudioNodeId}
            onStatusMap={onInkStatusMap}
            onClose={onCloseInk}
          />
        </React.Suspense>
      );
  }
};

export default CanvasActiveView;
