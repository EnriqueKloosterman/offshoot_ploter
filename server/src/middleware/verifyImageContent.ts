import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs/promises';

// Comprueba los primeros bytes del archivo (firma) y no solo su extensión.
export const detectImageType = (buf: Buffer): 'png' | 'jpeg' | 'gif' | 'webp' | null => {
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.length >= 6 && ['GIF87a', 'GIF89a'].includes(buf.subarray(0, 6).toString('ascii'))) return 'gif';
  if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null;
};

export const verifyImageContent = async (req: Request, res: Response, next: NextFunction) => {
  const file = req.file;
  if (!file) return next();

  try {
    const handle = await fs.open(file.path, 'r');
    let header: Buffer;
    try {
      const buf = Buffer.alloc(12);
      const { bytesRead } = await handle.read(buf, 0, 12, 0);
      header = buf.subarray(0, bytesRead);
    } finally {
      await handle.close();
    }

    if (detectImageType(header)) return next();

    await fs.unlink(file.path).catch(() => {});
    return res.status(400).json({ status: 'error', message: 'El archivo no es una imagen valida' });
  } catch (error) {
    console.error('Error verifying uploaded image:', error);
    await fs.unlink(file.path).catch(() => {});
    return res.status(500).json({ status: 'error', message: 'Error al verificar el archivo' });
  }
};
