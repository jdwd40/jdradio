import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import tracksRouter from './routes/tracks.js';
import streamRouter from './routes/stream.js';

const app = express();
const PORT = process.env.PORT || 3001;
const MUSIC_DIR = process.env.MUSIC_DIR || path.join(process.cwd(), '../music');
const PLAYLIST_NAME = process.env.PLAYLIST_NAME || 'Delay Vector Radio';

// Make config available to routes
app.locals.musicDir = MUSIC_DIR;
app.locals.playlistName = PLAYLIST_NAME;

// CORS for development
if (process.env.NODE_ENV !== 'production') {
  app.use(cors());
}

app.use('/api/tracks', tracksRouter);
app.use('/stream', streamRouter);

app.listen(PORT, () => {
  console.log(`Radio backend running on port ${PORT}`);
  console.log(`Music directory: ${MUSIC_DIR}`);
  console.log(`Playlist: ${PLAYLIST_NAME}`);
});
