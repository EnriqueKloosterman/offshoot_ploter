import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { basicSetup } from 'codemirror';
import { EditorView } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { autocompletion } from '@codemirror/autocomplete';
import { useProject } from '../../context/useProject';
import type { INode } from '../../context/projectTypes';
import { MessageSquare } from 'lucide-react';
import EmptyState from '../ui/EmptyState';
import {
  assembleInkStory,
  compileInk,
  extractVarNames,
  findBrokenDiverts,
  fragmentForLine,
  hasInkContent,
  inkTemplateForNode,
  orderNodesForStory,
  parseErrorLine,
} from '../../lib/ink';
import type { InkDiagnostic, InkFragment } from '../../lib/ink';
import type { InkNodeStatus } from './inkStatusContext';
import {
  createInkCompletions,
  createInkLinter,
  inkCurrentKnotExtension,
  inkEditorTheme,
  inkLanguage,
  inkSyntaxHighlighting,
  setInkCurrentKnot,
} from './inkCodeMirror';
import type { InkEditorContext } from './inkCodeMirror';
import InkDiagnosticsPanel from './InkDiagnosticsPanel';
import InkNodeSidebar from './InkNodeSidebar';
import InkPlayerPanel from './InkPlayerPanel';
import { useInkPlayer } from './useInkPlayer';

interface InkStudioViewProps {
  initialNodeId?: string | null;
  onStatusMap?: (status: Record<string, InkNodeStatus>) => void;
  onClose?: () => void;
}

const InkStudioView: React.FC<InkStudioViewProps> = ({ initialNodeId, onStatusMap, onClose }) => {
  const { t } = useTranslation();
  const { project, updateNodes } = useProject();
  const nodes = project.canvas.nodes;
  const chapters = project.chapterManager.chapters;

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(initialNodeId ?? null);
  const [mode, setMode] = useState<'full' | 'node'>('full');
  const [diagnostics, setDiagnostics] = useState<InkDiagnostic[]>([]);
  const [compileOk, setCompileOk] = useState<boolean | null>(null);
  const [fragments, setFragments] = useState<InkFragment[]>([]);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [compileDirty, setCompileDirty] = useState(false);
  const [nodeStatus, setNodeStatus] = useState<Record<string, InkNodeStatus>>({});
  const [showVars, setShowVars] = useState(false);
  const projectRef = useRef(project);
  const nodesRef = useRef(nodes);
  const selectedNodeRef = useRef<INode | null>(null);
  const editorRef = useRef<EditorView | null>(null);
  const editorHostRef = useRef<HTMLDivElement | null>(null);
  const pendingSaveRef = useRef<{ nodeId: string; text: string } | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const savedTimerRef = useRef<number | null>(null);
  const compileAndPlayRef = useRef<() => void>(() => {});

  useEffect(() => {
    projectRef.current = project;
    nodesRef.current = nodes;
  });

  const effectiveSelectedId = useMemo(() => {
    if (selectedNodeId && nodes.some((n) => n.id === selectedNodeId)) return selectedNodeId;
    return nodes[0]?.id ?? null;
  }, [nodes, selectedNodeId]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === effectiveSelectedId) ?? null,
    [nodes, effectiveSelectedId]
  );

  useEffect(() => {
    selectedNodeRef.current = selectedNode;
  }, [selectedNode]);

  const modeRef = useRef(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const getEditorContext = useCallback((): InkEditorContext => {
    const assembled = assembleInkStory(
      projectRef.current.canvas.nodes,
      projectRef.current.chapterManager.chapters
    );
    return {
      fullMode: modeRef.current === 'full',
      fullSource: assembled.source,
      fragments: assembled.fragments,
      selectedNodeId: selectedNodeRef.current?.id ?? null,
    };
  }, []);

  const dispatchKnotHighlight = useCallback(() => {
    const view = editorRef.current;
    if (!view) return;
    const doc = view.state.doc;
    let lineIdx: number | null = null;
    for (let i = 1; i <= doc.lines; i++) {
      if (/^\s*={2,}/.test(doc.line(i).text)) {
        lineIdx = i - 1;
        break;
      }
    }
    view.dispatch({ effects: setInkCurrentKnot.of(lineIdx) });
  }, []);

  const orderedNodes = useMemo(() => orderNodesForStory(nodes, chapters), [nodes, chapters]);

  const groupedByChapter = useMemo(() => {
    const map = new Map<string, INode[]>();
    const unassigned: INode[] = [];
    for (const node of orderedNodes) {
      const cid = node.data.chapterId;
      if (cid) {
        const list = map.get(cid);
        if (list) list.push(node);
        else map.set(cid, [node]);
      } else {
        unassigned.push(node);
      }
    }
    return { map, unassigned };
  }, [orderedNodes]);

  const saveInkContent = useCallback(
    (nodeId: string, text: string) => {
      const current = projectRef.current;
      const updated = current.canvas.nodes.map((n) =>
        n.id === nodeId ? { ...n, data: { ...n.data, inkContent: text } } : n
      );
      updateNodes(updated);
    },
    [updateNodes]
  );

  const markSaved = useCallback(() => {
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    setSaveState('saved');
    savedTimerRef.current = window.setTimeout(() => {
      savedTimerRef.current = null;
      setSaveState('idle');
    }, 2000);
  }, []);

  const flushPendingSave = useCallback(() => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pending = pendingSaveRef.current;
    if (pending) {
      pendingSaveRef.current = null;
      saveInkContent(pending.nodeId, pending.text);
      markSaved();
    }
  }, [saveInkContent, markSaved]);

  const collectVarNames = useCallback((): string[] => {
    const source =
      modeRef.current === 'full'
        ? assembleInkStory(projectRef.current.canvas.nodes, projectRef.current.chapterManager.chapters).source
        : selectedNodeRef.current?.data.inkContent ?? '';
    return extractVarNames(source);
  }, []);

  const { items, choices, chosenPath, fadeFrom, hasStory, varRows, play, reset, choose, restart, back } =
    useInkPlayer(collectVarNames);

  const compileAndPlay = useCallback(() => {
    let source = '';
    let nextFragments: InkFragment[] = [];
    if (mode === 'full') {
      const assembled = assembleInkStory(
        projectRef.current.canvas.nodes,
        projectRef.current.chapterManager.chapters
      );
      source = assembled.source;
      nextFragments = assembled.fragments;
    } else if (selectedNodeRef.current) {
      source = selectedNodeRef.current.data.inkContent ?? '';
    }
    const result = compileInk(source);
    const divertWarnings: InkDiagnostic[] = findBrokenDiverts(source).map((b) => ({
      severity: 'warning' as const,
      message: `Posible divert roto: '${b.name}' (line ${b.line})`,
    }));
    const allDiagnostics = [...result.diagnostics, ...divertWarnings];
    setFragments(nextFragments);
    setDiagnostics(allDiagnostics);
    setCompileOk(result.ok);
    setCompileDirty(false);
    if (mode === 'full') {
      const status: Record<string, InkNodeStatus> = {};
      for (const n of projectRef.current.canvas.nodes) {
        if (hasInkContent(n)) status[n.id] = 'ok';
      }
      for (const d of allDiagnostics) {
        const line = parseErrorLine(d.message);
        const frag = line === null ? null : fragmentForLine(nextFragments, line);
        if (!frag) continue;
        if (d.severity === 'error') status[frag.nodeId] = 'error';
        else if (status[frag.nodeId] !== 'error') status[frag.nodeId] = 'warning';
      }
      setNodeStatus(status);
      onStatusMap?.(status);
    }
    if (result.ok && result.story) {
      play(result.story, []);
    } else {
      reset();
    }
  }, [mode, play, reset, onStatusMap]);

  useEffect(() => {
    compileAndPlayRef.current = compileAndPlay;
  }, [compileAndPlay]);

  useEffect(() => {
    const id = window.setTimeout(() => compileAndPlay(), 0);
    return () => window.clearTimeout(id);
  }, [mode, compileAndPlay]);

  useEffect(() => {
    if (!editorHostRef.current) return;
    const view = new EditorView({
      parent: editorHostRef.current,
      state: EditorState.create({
        doc: '',
        extensions: [
          basicSetup,
          inkLanguage,
          inkSyntaxHighlighting,
          inkEditorTheme,
          inkCurrentKnotExtension,
          createInkLinter(getEditorContext),
          autocompletion({ override: [createInkCompletions(getEditorContext)] }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged && selectedNodeRef.current) {
              dispatchKnotHighlight();
              const nodeId = selectedNodeRef.current.id;
              const text = update.state.doc.toString();
              pendingSaveRef.current = { nodeId, text };
              setSaveState('saving');
              setCompileDirty(true);
              if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
              saveTimerRef.current = window.setTimeout(() => {
                saveTimerRef.current = null;
                flushPendingSave();
                compileAndPlayRef.current();
              }, 900);
            }
          }),
        ],
      }),
    });
    editorRef.current = view;
    return () => {
      view.destroy();
      editorRef.current = null;
    };
  }, [flushPendingSave, getEditorContext, dispatchKnotHighlight]);

  useEffect(() => {
    const view = editorRef.current;
    if (!view) return;
    if (!effectiveSelectedId) {
      if (view.state.doc.length > 0) {
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: '' } });
      }
      return;
    }
    const node = nodesRef.current.find((n) => n.id === effectiveSelectedId);
    const incoming = node?.data.inkContent ?? '';
    const pending = pendingSaveRef.current;
    if (pending && pending.nodeId === effectiveSelectedId) {
      if (pending.text === incoming) return;
      pendingSaveRef.current = null;
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    }
    if (view.state.doc.toString() !== incoming) {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: incoming } });
    }
  }, [effectiveSelectedId, nodes]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
      const pending = pendingSaveRef.current;
      if (pending) {
        const current = projectRef.current;
        const exists = current.canvas.nodes.some((n) => n.id === pending.nodeId);
        if (exists) saveInkContent(pending.nodeId, pending.text);
      }
    };
  }, [saveInkContent]);

  const handleSelectNode = useCallback(
    (nodeId: string) => {
      if (nodeId === effectiveSelectedId) return;
      flushPendingSave();
      setSelectedNodeId(nodeId);
    },
    [effectiveSelectedId, flushPendingSave]
  );

  const handleInsertTemplate = useCallback(() => {
    const view = editorRef.current;
    const node = selectedNodeRef.current;
    if (!view || !node) return;
    const template = inkTemplateForNode(node.id, node.data.title);
    view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: template } });
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing =
        !!el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        flushPendingSave();
        compileAndPlayRef.current();
        return;
      }
      if (e.key === 'Escape') {
        onClose?.();
        return;
      }
      if (!typing && /^[1-9]$/.test(e.key)) {
        const choice = choices[parseInt(e.key, 10) - 1];
        if (choice) choose(choice.index);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [choices, choose, onClose, flushPendingSave]);

  const jumpToFragmentNode = useCallback(
    (fragment: InkFragment) => {
      flushPendingSave();
      setSelectedNodeId(fragment.nodeId);
    },
    [flushPendingSave]
  );

  const wordCount = useMemo(() => {
    if (!selectedNode) return 0;
    const text = selectedNode.data.inkContent || '';
    const trimmed = text.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).filter(Boolean).length;
  }, [selectedNode]);

  const nodesWithInk = useMemo(() => nodes.filter(hasInkContent).length, [nodes]);

  return (
    <div className="h-full w-full bg-slate-900 flex flex-col overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-2 bg-slate-800/50 border-b border-slate-700/50 shrink-0">
        <span className="text-xs font-medium text-emerald-300">Ink Studio</span>
        <span className="text-xs text-slate-600">|</span>
        <span className="text-xs text-slate-500">
          {nodesWithInk}/{nodes.length} {t('inkStudio.withScript')}
        </span>
        <div className="ml-auto flex gap-1 bg-slate-900/60 rounded-lg p-0.5 border border-slate-700/40">
          <button
            onClick={() => setMode('full')}
            className={`px-3 py-1 text-xs rounded-md transition-colors ${
              mode === 'full' ? 'bg-emerald-700/60 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t('inkStudio.playFull')}
          </button>
          <button
            onClick={() => setMode('node')}
            disabled={!effectiveSelectedId}
            className={`px-3 py-1 text-xs rounded-md transition-colors disabled:opacity-40 ${
              mode === 'node' ? 'bg-emerald-700/60 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t('inkStudio.playNode')}
          </button>
        </div>
        <button
          onClick={() => compileAndPlay()}
          className="relative px-3 py-1 text-xs bg-accent hover:bg-accent-strong text-white rounded-lg transition-colors"
        >
          {compileDirty && (
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-teal-400" />
            </span>
          )}
          ▶ {t('inkStudio.test')}
        </button>
      </div>

      {nodes.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <EmptyState icon={MessageSquare} message={t('inkStudio.noNodes')} />
        </div>
      ) : (
        <div className="flex-1 flex overflow-hidden">
          <InkNodeSidebar
            groupedByChapter={groupedByChapter}
            selectedNodeId={effectiveSelectedId}
            nodeStatus={nodeStatus}
            onSelectNode={handleSelectNode}
          />

          <section className="flex-1 flex flex-col overflow-hidden min-w-0">
            <div className="flex items-center gap-2 px-4 py-1.5 border-b border-slate-700/30 bg-slate-800/20 shrink-0">
              <span className="text-xs font-semibold text-slate-200 truncate">
                {selectedNode?.data.title || t('inkStudio.selectNode')}
              </span>
              <span className="text-[10px] text-slate-500">{wordCount} palabras</span>
              <div className="ml-auto flex items-center gap-2 shrink-0">
                {saveState !== 'idle' && (
                  <span
                    className={`text-[10px] ${
                      saveState === 'saving' ? 'text-slate-500' : 'text-emerald-400'
                    }`}
                  >
                    {saveState === 'saving' ? t('inkStudio.saving') : `✓ ${t('inkStudio.saved')}`}
                  </span>
                )}
                {selectedNode && !hasInkContent(selectedNode) && (
                  <button
                    onClick={handleInsertTemplate}
                    className="px-2 py-0.5 text-[11px] bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-md transition-colors"
                  >
                    {t('inkStudio.insertTemplate')}
                  </button>
                )}
              </div>
            </div>
            <div ref={editorHostRef} className="flex-1 overflow-hidden" />
            <InkDiagnosticsPanel
              diagnostics={diagnostics}
              compileOk={compileOk}
              fullMode={mode === 'full'}
              fragments={fragments}
              onJumpToFragment={jumpToFragmentNode}
            />
          </section>

          <InkPlayerPanel
            items={items}
            choices={choices}
            fadeFrom={fadeFrom}
            hasStory={hasStory}
            canGoBack={chosenPath.length > 0}
            showVars={showVars}
            varRows={varRows}
            onBack={back}
            onRestart={restart}
            onToggleVars={() => setShowVars((v) => !v)}
            onChoose={choose}
          />
        </div>
      )}
    </div>
  );
};


export default InkStudioView;
