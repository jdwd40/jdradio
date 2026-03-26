import { Router } from 'express';
import path from 'path';
import fs from 'fs';

const router = Router();

router.get('/:filename', (req, res) => {
  const { filename } = req.params;

  // Path traversal protection
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return res.status(400).json({ error: 'Invalid filename' });
  }

  if (!filename.toLowerCase().endsWith('.mp3')) {
    return res.status(400).json({ error: 'Only MP3 files are supported' });
  }

  const filePath = path.join(req.app.locals.musicDir, filename);

  // Verify resolved path stays within music directory
  const resolved = path.resolve(filePath);
  const musicDirResolved = path.resolve(req.app.locals.musicDir);
  if (!resolved.startsWith(musicDirResolved + path.sep)) {
    return res.status(403).json({ error: 'Access denied' });
  }

  fs.stat(filePath, (err, stat) => {
    if (err) {
      if (err.code === 'ENOENT') {
        return res.status(404).json({ error: 'File not found' });
      }
      console.error('Stream stat error:', err.message);
      return res.status(500).json({ error: 'Server error' });
    }

    const fileSize = stat.size;
    const range = req.headers.range;

    res.set({
      'Accept-Ranges': 'bytes',
      'Content-Type': 'audio/mpeg',
      'Content-Disposition': 'inline'
    });

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;

      if (start >= fileSize || end >= fileSize || start > end) {
        res.status(416).set('Content-Range', `bytes */${fileSize}`).end();
        return;
      }

      res.status(206).set({
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Content-Length': end - start + 1
      });

      const stream = fs.createReadStream(filePath, { start, end });
      stream.on('error', (streamErr) => {
        console.error('Stream read error:', streamErr.message);
        if (!res.headersSent) res.status(500).end();
        else res.destroy();
      });
      stream.pipe(res);
    } else {
      res.set('Content-Length', fileSize);
      const stream = fs.createReadStream(filePath);
      stream.on('error', (streamErr) => {
        console.error('Stream read error:', streamErr.message);
        if (!res.headersSent) res.status(500).end();
        else res.destroy();
      });
      stream.pipe(res);
    }
  });
});

export default router;
