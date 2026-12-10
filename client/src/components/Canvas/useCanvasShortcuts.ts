import { useEffect } from 'react';

interface CanvasShortcuts {
  saveProject: () => void | Promise<unknown>;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onAddNode: () => void;
  onAddChapter: () => void;
  /** Con un modal abierto no se disparan las teclas sueltas (N, C). */
  blocked: boolean;
}

const isTypingTarget = (target: EventTarget | null): boolean => {
  const el = target as HTMLElement | null;
  return !!el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable);
};

export const useCanvasShortcuts = ({
  saveProject,
  undo,
  redo,
  canUndo,
  canRedo,
  onAddNode,
  onAddChapter,
  blocked,
}: CanvasShortcuts) => {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveProject();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey && canUndo) {
        e.preventDefault();
        undo();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey)) && canRedo) {
        e.preventDefault();
        redo();
      }
      const plain = !e.ctrlKey && !e.metaKey && !e.altKey && !blocked;
      if (e.key === 'n' && plain) {
        if (isTypingTarget(e.target)) return;
        e.preventDefault();
        onAddNode();
      }
      if ((e.key === 'c' || e.key === 'C') && plain) {
        if (isTypingTarget(e.target)) return;
        e.preventDefault();
        onAddChapter();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [saveProject, undo, redo, canUndo, canRedo, onAddNode, onAddChapter, blocked]);
};
