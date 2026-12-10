import { describe, it, expect } from 'vitest';
import type { Edge, Node } from '@xyflow/react';
import {
  getMiniMapColor,
  toFlowEdges,
  toFlowNodes,
  toProjectEdges,
  toProjectNodes,
} from '../src/components/Canvas/canvasFlow';
import type { IEdge, INode } from '../src/context/projectTypes';

const node: INode = {
  id: 'n1',
  type: 'plot_card',
  position: { x: 10, y: 20 },
  data: { title: 'Escena', content: 'x', color: 'red', characterTags: [], chapterId: 'Capitulo 1' },
};

describe('conversores de nodos', () => {
  it('proyecto → flow → proyecto conserva el nodo', () => {
    expect(toProjectNodes(toFlowNodes([node]))).toEqual([node]);
  });

  it('usa plot_card si el nodo de flow no tiene tipo', () => {
    const flow = [{ id: 'n2', position: { x: 0, y: 0 }, data: node.data }] as Node[];
    expect(toProjectNodes(flow as never)[0]!.type).toBe('plot_card');
  });

  it('descarta propiedades propias de React Flow (selected, dimmed fuera de data)', () => {
    const flow = [{ ...toFlowNodes([node])[0]!, selected: true, measured: { width: 1, height: 1 } }];
    expect(Object.keys(toProjectNodes(flow)[0]!).sort()).toEqual(['data', 'id', 'position', 'type']);
  });
});

describe('conversores de aristas', () => {
  const edge: IEdge = {
    id: 'e1',
    source: 'a',
    target: 'b',
    sourceHandle: 'right',
    targetHandle: 'left',
    label: 'causa',
    type: 'causa',
  };

  it('proyecto → flow → proyecto conserva la arista y su tipo', () => {
    expect(toProjectEdges(toFlowEdges([edge]))).toEqual([edge]);
  });

  it('sin tipo no crea data en flow', () => {
    const { type: _omit, ...plain } = edge;
    void _omit;
    expect(toFlowEdges([plain])[0]!.data).toBeUndefined();
  });

  it('convierte handles null y labels que no son texto en undefined', () => {
    const flow: Edge[] = [{ id: 'e2', source: 'a', target: 'b', sourceHandle: null, targetHandle: null, label: 5 as never }];
    const [converted] = toProjectEdges(flow);
    expect(converted).toMatchObject({ sourceHandle: undefined, targetHandle: undefined, label: undefined });
  });
});

describe('getMiniMapColor', () => {
  const colorOf = (color?: string) => getMiniMapColor({ id: 'x', position: { x: 0, y: 0 }, data: { color } } as Node);

  it('mapea los colores conocidos sin distinguir mayúsculas', () => {
    expect(colorOf('red')).toBe('#ef4444');
    expect(colorOf('GREEN')).toBe('#10b981');
    expect(colorOf('Purple')).toBe('#a855f7');
  });

  it('usa gris para colores desconocidos o ausentes', () => {
    expect(colorOf('slate')).toBe('#64748b');
    expect(colorOf(undefined)).toBe('#64748b');
  });
});
