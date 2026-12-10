// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { useCanvasShortcuts } from '../src/components/Canvas/useCanvasShortcuts';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const handlers = {
  saveProject: vi.fn(),
  undo: vi.fn(),
  redo: vi.fn(),
  onAddNode: vi.fn(),
  onAddChapter: vi.fn(),
};
let options = { canUndo: true, canRedo: true, blocked: false };

const Harness: React.FC = () => {
  useCanvasShortcuts({ ...handlers, ...options });
  return null;
};

let root: Root;
const press = (init: KeyboardEventInit, target: EventTarget = window) => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
};

beforeEach(() => {
  Object.values(handlers).forEach((fn) => fn.mockClear());
  options = { canUndo: true, canRedo: true, blocked: false };
  root = createRoot(document.createElement('div'));
  act(() => root.render(<Harness />));
});

afterEach(() => {
  act(() => root.unmount());
});

describe('useCanvasShortcuts', () => {
  it('Ctrl+S guarda y evita el comportamiento del navegador', () => {
    const event = press({ key: 's', ctrlKey: true });
    expect(handlers.saveProject).toHaveBeenCalledOnce();
    expect(event.defaultPrevented).toBe(true);
  });

  it('Ctrl+Z deshace, Ctrl+Shift+Z y Ctrl+Y rehacen', () => {
    press({ key: 'z', ctrlKey: true });
    press({ key: 'z', ctrlKey: true, shiftKey: true });
    press({ key: 'y', ctrlKey: true });
    expect(handlers.undo).toHaveBeenCalledTimes(1);
    expect(handlers.redo).toHaveBeenCalledTimes(2);
  });

  it('no deshace ni rehace si no hay historial', () => {
    options = { canUndo: false, canRedo: false, blocked: false };
    act(() => root.render(<Harness />));
    press({ key: 'z', ctrlKey: true });
    press({ key: 'y', ctrlKey: true });
    expect(handlers.undo).not.toHaveBeenCalled();
    expect(handlers.redo).not.toHaveBeenCalled();
  });

  it('N añade una tarjeta y C/c añade un capítulo', () => {
    press({ key: 'n' });
    press({ key: 'c' });
    press({ key: 'C' });
    expect(handlers.onAddNode).toHaveBeenCalledOnce();
    expect(handlers.onAddChapter).toHaveBeenCalledTimes(2);
  });

  it('ignora N/C con modificadores o con un modal abierto', () => {
    press({ key: 'n', altKey: true });
    press({ key: 'c', metaKey: true });
    options = { canUndo: true, canRedo: true, blocked: true };
    act(() => root.render(<Harness />));
    press({ key: 'n' });
    press({ key: 'c' });
    expect(handlers.onAddNode).not.toHaveBeenCalled();
    expect(handlers.onAddChapter).not.toHaveBeenCalled();
  });

  it('ignora N/C mientras se escribe en un campo de texto', () => {
    const input = document.createElement('input');
    document.body.appendChild(input);
    press({ key: 'n' }, input);
    press({ key: 'c' }, input);
    input.remove();
    expect(handlers.onAddNode).not.toHaveBeenCalled();
    expect(handlers.onAddChapter).not.toHaveBeenCalled();
  });
});
