import fs from 'fs/promises';
import path from 'path';

let lastModified = new Date();

/**
 * Scan the music directory and return sorted MP3 track list.
 * Updates lastModified when the listing changes.
 */
let previousTrackIds = null;

export async function getTracks(musicDir) {
  let files;
  try {
    files = await fs.readdir(musicDir);
  } catch (err) {
    if (err.code === 'ENOENT') return { tracks: [], lastModified };
    throw err;
  }

  const mp3Files = files
    .filter(f => f.toLowerCase().endsWith('.mp3'))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));

  // Check if listing changed
  const currentIds = mp3Files.join('\0');
  if (currentIds !== previousTrackIds) {
    previousTrackIds = currentIds;
    lastModified = new Date();
  }

  const tracks = mp3Files.map(filename => ({
    id: filename,
    filename,
    title: cleanTitle(filename),
    url: `/stream/${encodeURIComponent(filename)}`
  }));

  return { tracks, lastModified };
}

function cleanTitle(filename) {
  return filename
    .replace(/\.mp3$/i, '')
    .replace(/[_-]/g, ' ');
}
