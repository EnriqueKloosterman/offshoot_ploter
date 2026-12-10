import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
  addEdge,
  useReactFlow,
  reconnectEdge
} from '@xyflow/react';
import type { Connection, Edge, Node, OnConnectEnd } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useProject } from '../../context/useProject';
import type { INodeData } from '../../context/projectTypes';
import PlotCardNode from './PlotCardNode';
import PlotNodeModal from './PlotNodeModal';
import ShortcutsModal from '../ui/ShortcutsModal';
import CanvasBgModal from '../ui/CanvasBgModal';
import EdgeModal from './EdgeModal';
import ExportModal from './ExportModal';
import CanvasToolbar from './CanvasToolbar';
import CanvasActiveView from './CanvasActiveView';
import { useCanvasShortcuts } from './useCanvasShortcuts';
import { getMiniMapColor, toFlowEdges, toFlowNodes, toProjectEdges, toProjectNodes } from './canvasFlow';
import type { PlotFlowNode } from './canvasFlow';
import type { CanvasView } from './canvasViews';
import { InkStatusContext } from './inkStatusContext';
import type { InkNodeStatus } from './inkStatusContext';

const nodeTypes = {
  plot_card: PlotCardNode
};

const CanvasAreaInner: React.FC = () => {
  const { project, updateNodes, updateEdges, isSaving, hasUnsavedChanges, saveProject, undo, redo, canUndo, canRedo, addChapter } = useProject();
  const canvasBackground = project.canvas.background;
  const [selectedNode, setSelectedNode] = useState<PlotFlowNode | null>(null);
  const [isModalOpen, setModalOpen] = useState(false);
  const [isShortcutsOpen, setShortcutsOpen] = useState(false);
  const [isBgModalOpen, setBgModalOpen] = useState(false);
  const [editingEdge, setEditingEdge] = useState<Edge | null>(null);
  const [edgeEditKey, setEdgeEditKey] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeView, setActiveView] = useState<CanvasView>('graph');
  const [showExportModal, setShowExportModal] = useState(false);
  const [inkStudioNodeId, setInkStudioNodeId] = useState<string | null>(null);
  const [inkNodeStatus, setInkNodeStatus] = useState<Record<string, InkNodeStatus>>({});
  const { screenToFlowPosition, setCenter } = useReactFlow();

  const flowContainerRef = useRef<HTMLDivElement>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState(toFlowNodes(project.canvas.nodes));
  const displayNodes = useMemo(() => {
    if (!searchQuery.trim()) return nodes;
    const q = searchQuery.toLowerCase();
    const matching = new Set(
      nodes.filter((n) => {
        const title = (n.data?.title || '').toLowerCase();
        const content = (n.data?.content || '').toLowerCase();
        return title.includes(q) || content.includes(q);
      }).map((n) => n.id)
    );
    return nodes.map((n) => ({
      ...n,
      data: { ...n.data, dimmed: !matching.has(n.id) },
    }));
  }, [nodes, searchQuery]);
  const [edges, setEdges, onEdgesChange] = useEdgesState(toFlowEdges(project.canvas.edges));
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  const lastProjectRef = useRef('');

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    edgesRef.current = edges;
  }, [edges]);

  useEffect(() => {
    const projectSnapshot = JSON.stringify(project.canvas);
    if (projectSnapshot === lastProjectRef.current) return;

    const flowAsProject = JSON.stringify({ nodes: toProjectNodes(nodes), edges: toProjectEdges(edges) });
    if (projectSnapshot !== flowAsProject) {
      setNodes(toFlowNodes(project.canvas.nodes));
      setEdges(toFlowEdges(project.canvas.edges));
    }
    lastProjectRef.current = projectSnapshot;
  }, [project.canvas, nodes, edges, setNodes, setEdges]);

  const onConnect = useCallback((connection: Connection) => {
    setEdges((currentEdges) => {
      const newEdges = addEdge(connection, currentEdges);
      updateEdges(toProjectEdges(newEdges));
      return newEdges;
    });
  }, [setEdges, updateEdges]);

  const onReconnect = useCallback((oldEdge: Edge, newConnection: Connection) => {
    setEdges((currentEdges) => {
      const reconnectedEdges = reconnectEdge(oldEdge, newConnection, currentEdges);
      updateEdges(toProjectEdges(reconnectedEdges));
      return reconnectedEdges;
    });
  }, [setEdges, updateEdges]);

  const handleNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    setSelectedNode(node as PlotFlowNode);
    setModalOpen(true);
  }, []);

  const handleSaveNode = useCallback((nodeId: string, newData: INodeData) => {
    const freshNodes = nodes.map((node) => (
      node.id === nodeId ? { ...node, data: newData } : node
    ));

    setNodes(freshNodes);
    updateNodes(toProjectNodes(freshNodes));
  }, [nodes, setNodes, updateNodes]);

  const handleEdgeClick = useCallback((_: React.MouseEvent, edge: Edge) => {
    setEditingEdge(edge);
    setEdgeEditKey(k => k + 1);
  }, []);

  const handleSaveEdge = useCallback((updatedEdge: Edge) => {
    setEdges((currentEdges) => {
      const newEdges = currentEdges.map((edge) => edge.id === updatedEdge.id ? updatedEdge : edge);
      updateEdges(toProjectEdges(newEdges));
      return newEdges;
    });
    setEditingEdge(null);
  }, [setEdges, updateEdges]);

  const handleDeleteEdge = useCallback((edgeId: string) => {
    setEdges((currentEdges) => {
      const newEdges = currentEdges.filter((edge) => edge.id !== edgeId);
      updateEdges(toProjectEdges(newEdges));
      return newEdges;
    });
    setEditingEdge(null);
  }, [setEdges, updateEdges]);

  const onNodeDragStop = useCallback(() => {
    updateNodes(toProjectNodes(nodesRef.current));
  }, [updateNodes]);

  const handleAddNode = useCallback(() => {
    setSearchQuery('');
    const newNodeId = `node_${Date.now()}`;
    const newNodeData: INodeData = {
      title: '',
      content: '',
      color: 'slate',
      characterTags: [],
      chapterId: ''
    };

    const centerPos = screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2
    });

    const newNode: PlotFlowNode = {
      id: newNodeId,
      type: 'plot_card',
      position: { x: centerPos.x - 120, y: centerPos.y - 120 },
      data: newNodeData
    };

    const newNodesList = [...nodes, newNode];
    setNodes(newNodesList);
    updateNodes(toProjectNodes(newNodesList));
    setSelectedNode(newNode);
    setModalOpen(true);
  }, [nodes, screenToFlowPosition, setNodes, updateNodes]);

  const handleAddChapter = useCallback(() => {
    const newChapterId = `Capitulo ${project.chapterManager.chapters.length + 1}`;
    addChapter({ chapterId: newChapterId, beats: [] });
  }, [addChapter, project.chapterManager.chapters.length]);

  const handleDuplicateNode = useCallback((sourceNode: PlotFlowNode) => {
    const newNodeId = `node_${Date.now()}`;
    const newNode: PlotFlowNode = {
      id: newNodeId,
      type: sourceNode.type,
      position: { x: sourceNode.position.x + 30, y: sourceNode.position.y + 30 },
      data: { ...sourceNode.data }
    };
    const newNodesList = [...nodes, newNode];
    setNodes(newNodesList);
    updateNodes(toProjectNodes(newNodesList));
    setSelectedNode(newNode);
    setModalOpen(true);
  }, [nodes, setNodes, updateNodes]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen();
    }
  }, []);

  const toggleView = useCallback((view: Exclude<CanvasView, 'graph'>) => {
    setActiveView((current) => (current === view ? 'graph' : view));
  }, []);

  useCanvasShortcuts({
    saveProject,
    undo,
    redo,
    canUndo,
    canRedo,
    onAddNode: handleAddNode,
    onAddChapter: handleAddChapter,
    blocked: isModalOpen || editingEdge !== null,
  });

  const onNodesDelete = useCallback((deleted: Node[]) => {
    const deletedIds = new Set(deleted.map((node) => node.id));
    const remainingNodes = nodesRef.current.filter((node) => !deletedIds.has(node.id));
    updateNodes(toProjectNodes(remainingNodes));

    const remainingEdges = edgesRef.current.filter(
      (edge) => !deletedIds.has(edge.source) && !deletedIds.has(edge.target)
    );
    if (remainingEdges.length !== edgesRef.current.length) {
      updateEdges(toProjectEdges(remainingEdges));
    }
  }, [updateNodes, updateEdges]);

  const onEdgesDelete = useCallback((deleted: Edge[]) => {
    const deletedIds = new Set(deleted.map((edge) => edge.id));
    const currentEdges = edgesRef.current;
    const remaining = currentEdges.filter((edge) => !deletedIds.has(edge.id));
    if (remaining.length !== currentEdges.length) {
      updateEdges(toProjectEdges(remaining));
    }
  }, [updateEdges]);

  const onConnectEnd: OnConnectEnd = useCallback(() => {
    // no-op: card creation from handles is disabled
  }, []);

  return (
    <InkStatusContext.Provider value={inkNodeStatus}>
    <div className="flex-1 relative bg-slate-900 border-l border-white/5 h-full w-full min-h-screen overflow-hidden" ref={flowContainerRef}>
      <CanvasToolbar
        zoomLevel={zoomLevel}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeView={activeView}
        onToggleView={toggleView}
        isSaving={isSaving}
        hasUnsavedChanges={hasUnsavedChanges}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
        onOpenBackground={() => setBgModalOpen(true)}
        onOpenExport={() => setShowExportModal(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onToggleFullscreen={toggleFullscreen}
        onAddNode={handleAddNode}
      />

      {activeView !== 'graph' ? (
        <div className="h-full w-full pt-[52px]">
          <CanvasActiveView
            view={activeView}
            inkStudioNodeId={inkStudioNodeId}
            onInkStatusMap={setInkNodeStatus}
            onCloseInk={() => setActiveView('graph')}
          />
        </div>
      ) : (
        <>
          {canvasBackground?.imageUrl && (
            <div
              className="absolute inset-0 pointer-events-none bg-cover bg-center"
              style={{
                backgroundImage: `url(${canvasBackground.imageUrl})`,
                opacity: canvasBackground.imageOpacity ?? 0.4,
              }}
              aria-hidden="true"
            />
          )}
          <ReactFlow
            nodes={displayNodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodesDelete={onNodesDelete}
            onEdgesDelete={onEdgesDelete}
            onNodeDragStop={onNodeDragStop}
            onConnect={onConnect}
            onReconnect={onReconnect}
            onConnectEnd={onConnectEnd}
            onNodeClick={handleNodeClick}
            onEdgeClick={handleEdgeClick}
            onMoveEnd={(_, v) => setZoomLevel(v.zoom)}
            fitView
          >
            <Controls />
            <MiniMap
              nodeColor={getMiniMapColor}
              nodeStrokeWidth={3}
              zoomable
              pannable
              maskColor="rgba(15, 23, 42, 0.7)"
              style={{ backgroundColor: 'var(--color-surface-raised)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}
              onNodeClick={(_, node) => setCenter(node.position.x + 125, node.position.y + 125, { duration: 800, zoom: 1.2 })}
            />
            {!canvasBackground?.imageUrl && <Background variant={(canvasBackground?.variant ?? 'dots') as BackgroundVariant} gap={12} size={1} />}
          </ReactFlow>

          <EdgeModal
            key={editingEdge !== null ? `${editingEdge.id}-${edgeEditKey}` : 'edge-modal'}
            isOpen={editingEdge !== null}
            edge={editingEdge}
            onClose={() => setEditingEdge(null)}
            onSave={handleSaveEdge}
            onDelete={handleDeleteEdge}
          />

          {isModalOpen && selectedNode && (
            <PlotNodeModal
              key={selectedNode.id}
              node={selectedNode}
              isOpen={isModalOpen}
              onClose={() => setModalOpen(false)}
              onSave={handleSaveNode}
              onDuplicate={handleDuplicateNode}
              onOpenInkStudio={(nodeId) => { setInkStudioNodeId(nodeId); setActiveView('ink'); }}
            />
          )}

          <ShortcutsModal
            isOpen={isShortcutsOpen}
            onClose={() => setShortcutsOpen(false)}
          />

          <ExportModal
            isOpen={showExportModal}
            onClose={() => setShowExportModal(false)}
          />
        </>
      )}

      <CanvasBgModal
        isOpen={isBgModalOpen}
        onClose={() => setBgModalOpen(false)}
      />
    </div>
    </InkStatusContext.Provider>
  );
};

export default CanvasAreaInner;
