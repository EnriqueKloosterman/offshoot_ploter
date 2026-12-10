import { useCallback, useRef, useState } from 'react';
import type { Story } from 'inkjs/full';

export interface PlayerItem {
  type: 'text' | 'choice' | 'end';
  value?: string;
}

export interface PlayerChoice {
  index: number;
  text: string;
}

export interface VarRow {
  name: string;
  value: string;
}

export const continueStoryInto = (story: Story, next: PlayerItem[]): boolean => {
  try {
    while (story.canContinue) {
      const text = story.Continue();
      if (text && text.trim()) next.push({ type: 'text', value: text.trim() });
    }
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    next.push({ type: 'text', value: `[error runtime] ${message}` });
    return false;
  }
};

/**
 * Estado y acciones del reproductor de Ink. `getVarNames` debe ser estable: devuelve los
 * nombres de variables a mostrar en el inspector.
 */
export const useInkPlayer = (getVarNames: () => string[]) => {
  const [items, setItems] = useState<PlayerItem[]>([]);
  const [choices, setChoices] = useState<PlayerChoice[]>([]);
  const [chosenPath, setChosenPath] = useState<number[]>([]);
  const [fadeFrom, setFadeFrom] = useState(0);
  const [hasStory, setHasStory] = useState(false);
  const [varRows, setVarRows] = useState<VarRow[]>([]);
  const storyRef = useRef<Story | null>(null);

  const updateVarValues = useCallback(
    (story: Story) => {
      const rows = getVarNames().map((name): VarRow => {
        let value = '?';
        try {
          const raw = (story.variablesState as unknown as Record<string, unknown>)[name];
          if (raw !== null && raw !== undefined) value = String(raw);
        } catch {
          value = '?';
        }
        return { name, value };
      });
      setVarRows(rows);
    },
    [getVarNames]
  );

  // Reproduce desde el inicio siguiendo `path` (determinista): es lo que permite «Atrás».
  const play = useCallback(
    (story: Story, path: number[]) => {
      storyRef.current = story;
      setHasStory(true);
      const next: PlayerItem[] = [];
      story.ResetState();
      let ok = continueStoryInto(story, next);
      const remaining = [...path];
      let guard = 0;
      while (ok && remaining.length > 0 && guard < 500) {
        guard += 1;
        const idx = remaining.shift() as number;
        const choiceObj = story.currentChoices.find((c) => c.index === idx);
        if (!choiceObj) break;
        next.push({ type: 'choice', value: choiceObj.text });
        try {
          story.ChooseChoiceIndex(idx);
        } catch {
          break;
        }
        ok = continueStoryInto(story, next);
      }
      const cs = story.currentChoices.map((c) => ({ index: c.index, text: c.text }));
      setChosenPath([...path]);
      setChoices(cs);
      if (cs.length === 0 && !story.canContinue) next.push({ type: 'end' });
      setFadeFrom(next.length);
      setItems(next);
      updateVarValues(story);
    },
    [updateVarValues]
  );

  // Descarta la historia (p. ej. cuando la compilación falla).
  const reset = useCallback(() => {
    storyRef.current = null;
    setHasStory(false);
    setItems([]);
    setChoices([]);
    setChosenPath([]);
    setVarRows([]);
  }, []);

  const choose = useCallback(
    (index: number) => {
      const story = storyRef.current;
      if (!story) return;
      const chosen = choices.find((c) => c.index === index);
      const base: PlayerItem[] = [...items];
      if (chosen) base.push({ type: 'choice', value: chosen.text });
      const fromIdx = base.length;
      try {
        story.ChooseChoiceIndex(index);
      } catch {
        return;
      }
      continueStoryInto(story, base);
      const cs = story.currentChoices.map((c) => ({ index: c.index, text: c.text }));
      if (cs.length === 0 && !story.canContinue) base.push({ type: 'end' });
      setItems(base);
      setFadeFrom(fromIdx);
      setChosenPath((prev) => [...prev, index]);
      setChoices(cs);
      updateVarValues(story);
    },
    [choices, items, updateVarValues]
  );

  const restart = useCallback(() => {
    const story = storyRef.current;
    if (!story) return;
    play(story, []);
  }, [play]);

  const back = useCallback(() => {
    const story = storyRef.current;
    if (!story || chosenPath.length === 0) return;
    play(story, chosenPath.slice(0, -1));
  }, [chosenPath, play]);

  return { items, choices, chosenPath, fadeFrom, hasStory, varRows, play, reset, choose, restart, back };
};
