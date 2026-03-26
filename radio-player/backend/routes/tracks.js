import { Router } from 'express';
import { getTracks } from '../utils/music.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const { tracks, lastModified } = await getTracks(req.app.locals.musicDir);

    // Support conditional requests
    const ifModifiedSince = req.get('If-Modified-Since');
    if (ifModifiedSince) {
      const clientDate = new Date(ifModifiedSince);
      if (lastModified <= clientDate) {
        return res.status(304).end();
      }
    }

    res.set('Last-Modified', lastModified.toUTCString());
    res.json({
      playlistName: req.app.locals.playlistName,
      tracks,
      lastUpdated: lastModified.toISOString()
    });
  } catch (err) {
    console.error('Error reading tracks:', err.message);
    res.status(500).json({ error: 'Failed to read track list' });
  }
});

export default router;
