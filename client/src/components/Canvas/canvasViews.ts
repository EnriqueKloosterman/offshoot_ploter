// Vista activa del área de trabajo. Solo una a la vez; 'graph' es el lienzo de tarjetas.
export type CanvasView =
  | 'graph'
  | 'outline'
  | 'timeline'
  | 'manuscript'
  | 'storyBible'
  | 'storyFlow'
  | 'ink'
  | 'charGraph'
  | 'ai';
