import { describe, it, expect } from 'vitest';
import { updateProjectSchema } from '../src/middleware/schemas.js';

describe('updateProjectSchema — grafo de personajes', () => {
  it('conserva graphPosition y los campos de ficha del personaje', () => {
    const result = updateProjectSchema.parse({
      characters: [{
        id: 'c1', name: 'Ana', biography: 'bio', appearance: 'a', psychology: 'p',
        backstory: 'b', stats: 's', graphPosition: { x: 10, y: 20 },
      }],
    });
    expect(result.characters?.[0]).toMatchObject({ biography: 'bio', graphPosition: { x: 10, y: 20 } });
  });

  it('conserva sourceHandle y targetHandle de las relaciones', () => {
    const result = updateProjectSchema.parse({
      characterRelations: [{ id: 'r1', sourceId: 'c1', targetId: 'c2', type: 'aliado', sourceHandle: 'left', targetHandle: 'top' }],
    });
    expect(result.characterRelations?.[0]).toMatchObject({ sourceHandle: 'left', targetHandle: 'top' });
  });

  it('rechaza graphPosition con valores no numéricos', () => {
    expect(updateProjectSchema.safeParse({
      characters: [{ id: 'c1', name: 'Ana', graphPosition: { x: 'a', y: 1 } }],
    }).success).toBe(false);
  });
});
