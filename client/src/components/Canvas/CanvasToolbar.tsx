import React from 'react';
import {
  BookOpen,
  ChevronRight,
  Clock,
  Download,
  FileText,
  HelpCircle,
  LayoutGrid,
  List,
  Maximize2,
  MessageSquare,
  Plus,
  Redo2,
  Sparkles,
  Undo2,
  Users,
  X
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { CanvasView } from './canvasViews';

interface ViewButtonProps {
  icon: LucideIcon;
  title: string;
  activeClass: string;
  active: boolean;
  onClick: () => void;
}

const ViewButton: React.FC<ViewButtonProps> = ({ icon: Icon, title, activeClass, active, onClick }) => {
  const label = active ? 'Volver al grafo' : title;
  return (
    <button
      onClick={onClick}
      className={`w-9 h-9 flex items-center justify-center rounded-lg border shadow-lg backdrop-blur-sm transition-all hover:scale-105 text-xs ${
        active
          ? activeClass
          : 'bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white border-slate-700/50'
      }`}
      title={label}
      aria-label={label}
    >
      <Icon className="w-4 h-4" />
    </button>
  );
};

const ICON_BUTTON =
  'w-9 h-9 flex items-center justify-center bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white rounded-lg border border-slate-700/50 shadow-lg backdrop-blur-sm transition-all hover:scale-105 text-xs';
const HISTORY_BUTTON =
  'w-9 h-9 flex items-center justify-center bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-amber-300 disabled:text-slate-700 disabled:opacity-40 disabled:hover:bg-slate-800/80 rounded-lg border border-slate-700/50 shadow-lg backdrop-blur-sm transition-all hover:scale-105';

interface CanvasToolbarProps {
  zoomLevel: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeView: CanvasView;
  onToggleView: (view: Exclude<CanvasView, 'graph'>) => void;
  isSaving: boolean;
  hasUnsavedChanges: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onOpenBackground: () => void;
  onOpenExport: () => void;
  onOpenShortcuts: () => void;
  onToggleFullscreen: () => void;
  onAddNode: () => void;
}

const CanvasToolbar: React.FC<CanvasToolbarProps> = ({
  zoomLevel,
  searchQuery,
  onSearchChange,
  activeView,
  onToggleView,
  isSaving,
  hasUnsavedChanges,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenBackground,
  onOpenExport,
  onOpenShortcuts,
  onToggleFullscreen,
  onAddNode,
}) => (
  <div className="absolute top-4 right-4 z-10 flex gap-2 items-center">
    <span className="text-xs font-mono text-slate-500 bg-slate-800/60 px-2 py-1 rounded border border-slate-700/50">
      {Math.round(zoomLevel * 100)}%
    </span>

    <div className="relative">
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Buscar nodos..."
        className="w-36 bg-slate-800/80 border border-slate-700/50 rounded-lg px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-accent transition-all"
      />
      {searchQuery && (
        <button
          onClick={() => onSearchChange('')}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
          aria-label="Limpiar busqueda"
        >
          <X size={12} />
        </button>
      )}
    </div>

    <ViewButton icon={List} title="Vista esquema" active={activeView === 'outline'} onClick={() => onToggleView('outline')}
      activeClass="bg-blue-600/80 text-white border-blue-500/50" />
    <ViewButton icon={Clock} title="Linea de tiempo" active={activeView === 'timeline'} onClick={() => onToggleView('timeline')}
      activeClass="bg-emerald-600/80 text-white border-emerald-500/50" />
    <ViewButton icon={FileText} title="Manuscrito" active={activeView === 'manuscript'} onClick={() => onToggleView('manuscript')}
      activeClass="bg-purple-600/80 text-white border-purple-500/50" />
    <ViewButton icon={BookOpen} title="Story Bible" active={activeView === 'storyBible'} onClick={() => onToggleView('storyBible')}
      activeClass="bg-amber-600/80 text-white border-amber-500/50" />
    <ViewButton icon={ChevronRight} title="Story Flow" active={activeView === 'storyFlow'} onClick={() => onToggleView('storyFlow')}
      activeClass="bg-indigo-600/80 text-white border-indigo-500/50" />
    <ViewButton icon={MessageSquare} title="Ink Studio (narrativa ramificada)" active={activeView === 'ink'} onClick={() => onToggleView('ink')}
      activeClass="bg-teal-600/80 text-white border-teal-500/50" />
    <button onClick={onOpenBackground} className={ICON_BUTTON} title="Cambiar fondo del canvas" aria-label="Cambiar fondo del canvas">
      <LayoutGrid className="w-4 h-4" />
    </button>

    {isSaving && (
      <span className="text-xs font-medium text-emerald-400 bg-slate-800/80 px-3 py-1.5 rounded-full border border-emerald-500/30 animate-pulse backdrop-blur-sm">
        Guardando...
      </span>
    )}
    {!isSaving && hasUnsavedChanges && (
      <span className="text-xs font-medium text-amber-300 bg-slate-800/80 px-3 py-1.5 rounded-full border border-amber-500/30 backdrop-blur-sm">
        Cambios pendientes
      </span>
    )}

    <button onClick={onUndo} disabled={!canUndo} className={HISTORY_BUTTON} title="Deshacer (Ctrl+Z)" aria-label="Deshacer (Ctrl+Z)">
      <Undo2 className="w-4 h-4" />
    </button>
    <button onClick={onRedo} disabled={!canRedo} className={HISTORY_BUTTON} title="Rehacer (Ctrl+Shift+Z)" aria-label="Rehacer (Ctrl+Shift+Z)">
      <Redo2 className="w-4 h-4" />
    </button>

    <ViewButton icon={Users} title="Grafo de personajes" active={activeView === 'charGraph'} onClick={() => onToggleView('charGraph')}
      activeClass="bg-rose-600/80 text-white border-rose-500/50" />
    <ViewButton icon={Sparkles} title="Asistente IA" active={activeView === 'ai'} onClick={() => onToggleView('ai')}
      activeClass="bg-purple-600/80 text-white border-purple-500/50" />
    <button
      onClick={onOpenExport}
      className={ICON_BUTTON}
      title="Exportar manuscrito (PDF, DOCX, EPUB, HTML, Fountain)"
      aria-label="Exportar manuscrito (PDF, DOCX, EPUB, HTML, Fountain)"
    >
      <Download className="w-4 h-4" />
    </button>
    <button
      onClick={onOpenShortcuts}
      className="w-9 h-9 flex items-center justify-center bg-slate-800/80 hover:bg-slate-700 text-accent rounded-lg border border-slate-700/50 shadow-lg backdrop-blur-sm transition-all hover:scale-105"
      title="Ver atajos de teclado"
      aria-label="Ver atajos de teclado"
    >
      <HelpCircle className="w-4 h-4" />
    </button>
    <button onClick={onToggleFullscreen} className={ICON_BUTTON} title="Pantalla completa" aria-label="Pantalla completa">
      <Maximize2 className="w-4 h-4" />
    </button>
    <button
      onClick={onAddNode}
      className="px-4 py-2 bg-accent hover:bg-accent-strong text-white text-sm font-semibold rounded-lg shadow-[0_0_15px_rgba(16,185,129,0.3)] backdrop-blur-sm transition-all hover:scale-105 flex items-center gap-1.5"
    >
      <Plus className="w-3.5 h-3.5" /> Anadir tarjeta
    </button>
  </div>
);

export default CanvasToolbar;
