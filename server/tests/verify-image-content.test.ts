import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { detectImageType, verifyImageContent } from '../src/middleware/verifyImageContent.js';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
const GIF = Buffer.from('GIF89a......');
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0, 0, 0, 0]), Buffer.from('WEBP')]);
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

describe('detectImageType', () => {
  it('reconoce png, jpeg, gif y webp', () => {
    expect(detectImageType(PNG)).toBe('png');
    expect(detectImageType(JPEG)).toBe('jpeg');
    expect(detectImageType(GIF)).toBe('gif');
    expect(detectImageType(WEBP)).toBe('webp');
  });

  it('rechaza SVG, HTML y buffers vacíos', () => {
    expect(detectImageType(SVG)).toBeNull();
    expect(detectImageType(Buffer.from('<html></html>'))).toBeNull();
    expect(detectImageType(Buffer.alloc(0))).toBeNull();
  });
});

describe('verifyImageContent', () => {
  let dir: string;
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-upload-')); });
  afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }); });

  const run = async (content: Buffer, name = 'x.png') => {
    const filePath = path.join(dir, name);
    fs.writeFileSync(filePath, content);
    const req: any = { file: { path: filePath } };
    const res: any = { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() };
    const next = vi.fn();
    await verifyImageContent(req, res, next);
    return { filePath, res, next };
  };

  it('deja pasar una imagen válida y conserva el archivo', async () => {
    const { filePath, next, res } = await run(PNG);
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
    expect(fs.existsSync(filePath)).toBe(true);
  });

  it('rechaza con 400 y borra un SVG renombrado a .png', async () => {
    const { filePath, next, res } = await run(SVG);
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(fs.existsSync(filePath)).toBe(false);
  });

  it('llama a next si no hay archivo', async () => {
    const next = vi.fn();
    await verifyImageContent({} as any, {} as any, next);
    expect(next).toHaveBeenCalled();
  });
});
