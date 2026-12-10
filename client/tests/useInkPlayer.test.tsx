// @vitest-environment jsdom
import React, { act, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { compileInk } from '../src/lib/ink';
import { useInkPlayer } from '../src/components/Canvas/useInkPlayer';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SOURCE = `VAR oro = 5
Hola.
* [A] Elegiste A.
  -> END
* [B] Elegiste B.
  -> END
`;

const getVarNames = () => ['oro', 'noExiste'];

let root: Root;
let container: HTMLDivElement;
let player: ReturnType<typeof useInkPlayer>;

const Harness: React.FC = () => {
  const current = useInkPlayer(getVarNames);
  useEffect(() => {
    player = current;
  });
  return null;
};

const story = () => {
  const result = compileInk(SOURCE);
  expect(result.ok).toBe(true);
  return result.story!;
};

beforeEach(() => {
  container = document.createElement('div');
  root = createRoot(container);
  act(() => root.render(<Harness />));
});

afterEach(() => {
  act(() => root.unmount());
});

describe('useInkPlayer', () => {
  it('play muestra el texto inicial, las opciones y las variables', () => {
    act(() => player.play(story(), []));
    expect(player.hasStory).toBe(true);
    expect(player.items).toEqual([{ type: 'text', value: 'Hola.' }]);
    expect(player.choices.map((c) => c.text)).toEqual(['A', 'B']);
    expect(player.chosenPath).toEqual([]);
    expect(player.varRows).toEqual([
      { name: 'oro', value: '5' },
      { name: 'noExiste', value: '?' },
    ]);
  });

  it('choose añade la elección y el resultado, y marca el final', () => {
    act(() => player.play(story(), []));
    act(() => player.choose(0));
    expect(player.items).toEqual([
      { type: 'text', value: 'Hola.' },
      { type: 'choice', value: 'A' },
      { type: 'text', value: 'Elegiste A.' },
      { type: 'end' },
    ]);
    expect(player.chosenPath).toEqual([0]);
    expect(player.choices).toEqual([]);
    expect(player.fadeFrom).toBe(2);
  });

  it('back reproduce de nuevo la ruta sin la última elección', () => {
    act(() => player.play(story(), []));
    act(() => player.choose(1));
    act(() => player.back());
    expect(player.chosenPath).toEqual([]);
    expect(player.items).toEqual([{ type: 'text', value: 'Hola.' }]);
    expect(player.choices.map((c) => c.text)).toEqual(['A', 'B']);
  });

  it('back no hace nada sin elecciones previas', () => {
    act(() => player.play(story(), []));
    const before = player.items;
    act(() => player.back());
    expect(player.items).toBe(before);
  });

  it('restart vuelve al principio', () => {
    act(() => player.play(story(), []));
    act(() => player.choose(0));
    act(() => player.restart());
    expect(player.chosenPath).toEqual([]);
    expect(player.items).toEqual([{ type: 'text', value: 'Hola.' }]);
  });

  it('play con una ruta reproduce las elecciones indicadas', () => {
    act(() => player.play(story(), [1]));
    expect(player.chosenPath).toEqual([1]);
    expect(player.items.map((i) => i.value)).toContain('Elegiste B.');
  });

  it('reset descarta la historia y bloquea choose/restart', () => {
    act(() => player.play(story(), []));
    act(() => player.reset());
    expect(player.hasStory).toBe(false);
    expect(player.items).toEqual([]);
    expect(player.choices).toEqual([]);
    expect(player.varRows).toEqual([]);
    act(() => player.choose(0));
    act(() => player.restart());
    expect(player.items).toEqual([]);
  });
});
