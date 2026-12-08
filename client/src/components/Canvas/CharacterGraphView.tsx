import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ReactFlow, useNodesState, useEdgesState, MarkerType, Background, BackgroundVariant, ConnectionMode } from '@xyflow/react';
import type { Node, Edge, Connection } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useTranslation } from 'react-i18next';
import { Users } from 'lucide-react';
import EmptyState from '../ui/EmptyState';
import { useProject } from '../../context/useProject';
import type { ICharacterRelation } from '../../context/projectTypes';
import CharacterNode from './CharacterNode';
import RelationEditModal from './RelationEditModal';

const nodeTypes = { characterNode: CharacterNode };

const RELATION_COLORS: Record<string, string> = {
  familia: '#f59e0b',
  romance: '#ec4899',
  enemistad: '#ef4444',
  aliado: '#10b981',
  mentor: '#3b82f6',
};

const RELATION_LABELS: Record<string, string> = {
  familia: 'Familia',
  romance: 'Romance',
  enemistad: 'Enemistad',
  aliado: 'Aliado',
  mentor: 'Mentor',
};

type Point = { x: number; y: number };

const defaultPosition = (idx: number, total: number): Point => {
  const cols = Math.ceil(Math.sqrt(total));
  return { x: 120 + (idx % cols) * 180, y: 80 + Math.floor(idx / cols) * 140 };
};

// Elige los polos más cercanos según la posición relativa de ambos nodos.
const autoHandles = (from: Point, to: Point): { sourceHandle: string; targetHandle: string } => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx >= 0 ? { sourceHandle: 'right', targetHandle: 'left' } : { sourceHandle: 'left', targetHandle: 'right' };
  }
  return dy >= 0 ? { sourceHandle: 'bottom', targetHandle: 'top' } : { sourceHandle: 'top', targetHandle: 'bottom' };
};

const CharacterGraphView: React.FC = () => {
  const { t } = useTranslation();
  const { project, addRelation, updateRelation, removeRelation, updateCharacter } = useProject();
  const { characters, characterRelations } = project;
  const [editingRelation, setEditingRelation] = useState<ICharacterRelation | null>(null);
  const [showRelationModal, setShowRelationModal] = useState(false);
  const [modalKey, setModalKey] = useState(0);
  const [pendingConnection, setPendingConnection] = useState<Connection | null>(null);

  // Posición guardada en el personaje; si no hay (personaje nuevo), se usa una cuadrícula.
  const positions = useMemo(() => {
    const map = new Map<string, Point>();
    characters.forEach((ch, idx) => {
      const gp = ch.graphPosition;
      map.set(ch.id, gp && typeof gp.x === 'number' && typeof gp.y === 'number'
        ? { x: gp.x, y: gp.y }
        : defaultPosition(idx, characters.length));
    });
    return map;
  }, [characters]);

  const initialNodes: Node[] = useMemo(() => (
    characters.map((ch) => ({
      id: ch.id,
      type: 'characterNode',
      position: positions.get(ch.id)!,
      deletable: false,
      data: {
        label: ch.name,
        image: ch.image?.url || undefined,
        color: 'slate',
        characterId: ch.id,
      },
    }))
  ), [characters, positions]);

  const initialEdges: Edge[] = useMemo(() => {
    return (characterRelations || [])
      .filter((rel) => positions.has(rel.sourceId) && positions.has(rel.targetId))
      .map((rel) => {
        const handles = rel.sourceHandle && rel.targetHandle
          ? { sourceHandle: rel.sourceHandle, targetHandle: rel.targetHandle }
          : autoHandles(positions.get(rel.sourceId)!, positions.get(rel.targetId)!);
        return {
          id: rel.id,
          source: rel.sourceId,
          target: rel.targetId,
          ...handles,
          animated: rel.type === 'romance',
          style: { stroke: RELATION_COLORS[rel.type] || '#64748b', strokeWidth: 2 },
          label: rel.label || RELATION_LABELS[rel.type] || rel.type,
          labelStyle: { fill: RELATION_COLORS[rel.type] || '#64748b', fontSize: 10, fontWeight: 600 },
          markerEnd: { type: MarkerType.ArrowClosed, color: RELATION_COLORS[rel.type] || '#64748b', width: 15, height: 15 },
          data: { relationId: rel.id },
        };
      });
  }, [characterRelations, positions]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const handleNodeDragStop = useCallback((_: React.MouseEvent, _node: Node, dragged: Node[]) => {
    dragged.forEach((n) => updateCharacter(n.id, { graphPosition: { x: n.position.x, y: n.position.y } }));
  }, [updateCharacter]);

  const handleConnect = useCallback((conn: Connection) => {
    if (!conn.source || !conn.target || conn.source === conn.target) return;
    setEditingRelation(null);
    setPendingConnection(conn);
    setModalKey((k) => k + 1);
    setShowRelationModal(true);
  }, []);

  const handleEdgesDelete = useCallback((deleted: Edge[]) => {
    deleted.forEach((e) => removeRelation(e.id));
  }, [removeRelation]);

  const handleEdgeClick = useCallback((_: React.MouseEvent, edge: Edge) => {
    const rel = (characterRelations || []).find((r) => r.id === edge.id);
    if (rel) {
      setEditingRelation(rel);
      setPendingConnection(null);
      setModalKey((k) => k + 1);
      setShowRelationModal(true);
    }
  }, [characterRelations]);

  const handleSaveRelation = useCallback((data: { sourceId: string; targetId: string; type: ICharacterRelation['type']; label?: string; description?: string }) => {
    if (editingRelation) {
      // Si cambian los personajes, los polos guardados dejan de ser válidos: se recalculan.
      const sameNodes = data.sourceId === editingRelation.sourceId && data.targetId === editingRelation.targetId;
      updateRelation(editingRelation.id, sameNodes
        ? data
        : { ...data, sourceHandle: undefined, targetHandle: undefined });
    } else {
      const handles = pendingConnection
        && pendingConnection.source === data.sourceId
        && pendingConnection.target === data.targetId
        && pendingConnection.sourceHandle
        && pendingConnection.targetHandle
        ? { sourceHandle: pendingConnection.sourceHandle, targetHandle: pendingConnection.targetHandle }
        : {};
      addRelation({
        id: `rel_${Date.now()}`,
        ...data,
        ...handles,
      });
    }
  }, [editingRelation, pendingConnection, addRelation, updateRelation]);

  const handleDeleteRelation = useCallback((relationId: string) => {
    removeRelation(relationId);
  }, [removeRelation]);

  const handleNewRelation = useCallback(() => {
    setEditingRelation(null);
    setPendingConnection(null);
    setModalKey((k) => k + 1);
    setShowRelationModal(true);
  }, []);

  const hasRelations = (characterRelations || []).length > 0;

  return (
    <div className="h-full w-full bg-slate-900 relative">
      {characters.length === 0 ? (
        <div className="flex h-full items-center justify-center">
          <EmptyState icon={Users} message={t('characters.noCharacters')} />
        </div>
      ) : (
        <>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onEdgeClick={handleEdgeClick}
            onConnect={handleConnect}
            onNodeDragStop={handleNodeDragStop}
            onEdgesDelete={handleEdgesDelete}
            connectionMode={ConnectionMode.Loose}
            fitView
            minZoom={0.3}
            maxZoom={2}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#334155" />
          </ReactFlow>

          <div className="absolute top-4 left-12 z-10 flex gap-2">
            <button
              onClick={handleNewRelation}
              disabled={characters.length < 2}
              className="px-3 py-1.5 text-xs bg-accent hover:bg-accent-strong disabled:bg-slate-700 disabled:text-slate-500 disabled:cursor-not-allowed text-white rounded-lg transition-colors font-medium"
            >
              + Relacion
            </button>
            <div className="flex flex-wrap gap-1 items-center bg-slate-800/80 border border-slate-700/50 rounded-lg px-3 py-1.5">
              {Object.entries(RELATION_COLORS).map(([type, color]) => (
                <span key={type} className="text-[10px] px-1.5 py-0.5 rounded-full font-medium" style={{ backgroundColor: `${color}30`, color }}>
                  {RELATION_LABELS[type]}
                </span>
              ))}
            </div>
          </div>

          {!hasRelations && characters.length >= 2 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 bg-slate-800/90 border border-slate-700/60 rounded-lg px-4 py-2 text-xs text-slate-400 shadow-lg whitespace-nowrap">
              Haz clic en "+ Relacion" arriba a la izquierda para conectar personajes
            </div>
          )}
        </>
      )}

      <RelationEditModal
        key={modalKey}
        isOpen={showRelationModal}
        characters={characters}
        editingRelation={editingRelation}
        defaultSourceId={pendingConnection?.source ?? undefined}
        defaultTargetId={pendingConnection?.target ?? undefined}
        onSave={handleSaveRelation}
        onDelete={handleDeleteRelation}
        onClose={() => setShowRelationModal(false)}
      />
    </div>
  );
};

export default CharacterGraphView;
