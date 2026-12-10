import type { Edge, Node } from '@xyflow/react';
import type { IEdge, INode, INodeData } from '../../context/projectTypes';

export type PlotFlowNode = Node<INodeData>;

export const toProjectNodes = (flowNodes: PlotFlowNode[]): INode[] =>
  flowNodes.map(({ id, type, position, data }) => ({ id, type: type ?? 'plot_card', position, data }));

export const toProjectEdges = (flowEdges: Edge[]): IEdge[] =>
  flowEdges.map(({ id, source, target, sourceHandle, targetHandle, label, data }) => ({
    id, source, target,
    sourceHandle: sourceHandle ?? undefined,
    targetHandle: targetHandle ?? undefined,
    label: typeof label === 'string' ? label : undefined,
    type: (data as { type?: 'normal' | 'causa' | 'conflicto' })?.type ?? undefined,
  }));

export const toFlowNodes = (projectNodes: INode[]): PlotFlowNode[] =>
  projectNodes.map(({ id, type, position, data }) => ({ id, type, position, data }));

export const toFlowEdges = (projectEdges: IEdge[]): Edge[] =>
  projectEdges.map(({ id, source, target, sourceHandle, targetHandle, label, type }) => ({
    id, source, target, sourceHandle, targetHandle, label,
    data: type ? { type } : undefined,
  }));

export const getMiniMapColor = (node: Node): string => {
  switch ((node.data?.color as string)?.toLowerCase()) {
    case 'red': return '#ef4444';
    case 'orange': return '#f97316';
    case 'yellow': return '#eab308';
    case 'green': return '#10b981';
    case 'blue': return '#3b82f6';
    case 'purple': return '#a855f7';
    default: return '#64748b';
  }
};
