# SPEC.md

## v1.0 - MVP

## Project Name
**VPS MP3 Radio Player**

## Overview
Build a small self-hosted web app that works as a simple MP3 radio player.

The app will be hosted on my VPS.  
It will read all `.mp3` files from a server folder and play them sequentially in the browser.

When the last track finishes, playback must continue from the first track again, creating an endless loop.

If MP3 files are added to or removed from the folder while the app is running, the app must continue working without a server restart. The frontend should periodically refresh the playlist and adapt without breaking current playback.

This is a music-first, mobile-first app with a retro / funky visual style, supporting both dark and light themes.

---

## Tech Stack
Use these exact choices:

- **Frontend:** Vite + Vanilla JavaScript + CSS
- **Backend:** Node.js + Express
- **Deployment:** Linux VPS
- **Reverse Proxy:** Nginx
- **Process Manager:** pm2

Do **not** use React.  
Do **not** use a database.  
The MP3 folder is the single source of truth.

---

## Required Config
Use an `.env` file for backend configuration.

Required variables:

```env
PORT=3001
MUSIC_DIR=/var/www/radio/music
PLAYLIST_NAME=Delay Vector Radio
```

Do not hardcode these values in application logic.

---

## Core Functional Requirements

### 1. Track Source
- The backend must read MP3 files from a configurable server directory, for example: `/var/www/radio/music`
- Only `.mp3` files should be included
- Directory listing must not be exposed directly by Nginx
- The backend must provide an API endpoint to return the current track list

### 2. Playback Logic
- The frontend must fetch the track list from the backend
- Tracks must play in a consistent order
- **Sort order:** alphabetical by filename
- When the final track finishes, start again from the first track
- Playback must continue indefinitely after the user starts it
- The browser’s audio element should be used for playback

### 3. Dynamic Playlist Updates
- The frontend must refresh the playlist automatically every **60 seconds**
- If files are added or removed, the refreshed list should be used for future playback
- If the currently playing track still exists, playback should continue uninterrupted
- If the current track is removed while playing, let it finish if possible, then continue using the updated list
- If a track fails to load or play, automatically skip to the next valid track

### 4. Mobile Audio Restrictions
- Do not assume autoplay is allowed
- The UI must clearly require the user to tap **Play** once before playback begins
- After initial user interaction, playback should continue automatically between tracks

### 5. Display Requirements
Show:
- radio / playlist name
- current track name
- play / pause state
- simple progress bar showing current playback position
- current time and duration display

Use the filename as the display title for now, cleaned up for readability:
- remove `.mp3`
- replace underscores and hyphens with spaces

Do not implement ID3 parsing in v1.

---

## Backend Requirements

### API Endpoint
Create:

`GET /api/tracks`

Response format:
```json
{
  "playlistName": "Delay Vector Radio",
  "tracks": [
    {
      "id": "track-filename.mp3",
      "filename": "track-filename.mp3",
      "title": "track filename",
      "url": "/stream/track-filename.mp3"
    }
  ],
  "lastUpdated": "2026-03-26T12:00:00.000Z"
}
```

- `lastUpdated` is informational only and does not control frontend caching logic.

### Audio Streaming
Create:

`GET /stream/:filename`

This endpoint must:
- stream MP3 files from the music folder
- support **HTTP range requests**
- handle:
  - `Accept-Ranges`
  - `Content-Range`
  - `206 Partial Content`
  - correct `Content-Type`
- work properly on mobile browsers and for seeking
- return appropriate errors for missing files

Do not rely on naive static file serving alone for streaming.

### Streaming Implementation Requirements
The streaming endpoint must use `fs.createReadStream` and must never load an entire MP3 file into memory before sending it.

Requirements:
- support large files efficiently
- use streamed reads
- support byte range requests
- return `206 Partial Content` when a valid `Range` header is provided
- return `200 OK` when no `Range` header is provided
- include:
  - `Accept-Ranges: bytes`
  - `Content-Type: audio/mpeg`
  - `Content-Length`
  - `Content-Range` when relevant
  - `Content-Disposition: inline`

This app should be able to handle long audio files without high memory usage.

### Error Handling
Handle these cases gracefully:
- music folder does not exist
- music folder exists but is empty
- invalid filename requested
- file missing
- corrupted or unreadable file

The API should never crash the server because of one bad file.

### Security
- Prevent path traversal attacks
- Only allow access to `.mp3` files from the configured music folder
- Do not expose arbitrary filesystem paths

### CORS
During local development:
- allow frontend dev server access from Vite

In production:
- assume frontend and backend are served behind the same Nginx domain, so CORS should not be needed

### `/api/tracks` Caching
The `/api/tracks` endpoint should support lightweight caching.

Minimum requirement:
- include `Last-Modified` based on the newest relevant file change or playlist rebuild time
- support conditional requests using `If-Modified-Since`
- return `304 Not Modified` when appropriate

Optional:
- `ETag` support if simple to implement cleanly

Do not over-engineer caching, but avoid sending identical playlist JSON unnecessarily.

---

## Track Identity and Playlist Refresh Rules
Tracks must be tracked by **stable ID**, using the filename as the unique identifier.

Do **not** rely on array index to preserve playback state.

Rules:
- if the playlist refreshes and the current track still exists, preserve playback of that same track by matching its `id`
- if the current track’s position in the sorted list changes, do not interrupt playback
- when the current track ends, determine the next track from the **latest refreshed playlist**
- if the current track no longer exists in the refreshed playlist, allow current playback to continue if already loaded, then advance using the refreshed playlist
- if playback fails for the removed or broken track, skip to the next valid track in the refreshed playlist

---

## Frontend Requirements

### UI
Build a simple single-page interface with:
- playlist / radio title
- current track title
- play / pause button
- next button
- previous button
- theme toggle
- volume slider
- now playing indicator

### Design Direction
Use:
- minimal layout, expressive retro styling
- subtle neon / synthwave accents
- strong readability first, decoration second
- clean mobile-first structure
- good readability in both light and dark mode

Important:
- Keep the **layout minimal**
- Keep the **styling expressive**
- Avoid clutter, overly dense cyberpunk decoration, or hard-to-read UI

### Theme
- Support dark mode and light mode
- Default to system preference
- Allow manual toggle
- Persist theme choice in `localStorage`

### Volume
- Include volume slider
- Persist volume in `localStorage`

### Now Playing Indicator
The UI must include a simple CSS-based now-playing indicator.

Use:
- a small animated equalizer-style bar group, or
- a pulsing retro indicator beside the track title

Requirements:
- pure CSS animation only
- lightweight
- visually fits the retro / synthwave / funky aesthetic
- no Web Audio API required

### Playlist Refresh Behavior
- Poll `/api/tracks` every 60 seconds
- If the track list changes, update the in-memory playlist without resetting current playback position unless necessary
- Preserve the current track by matching its `id`, not its array index

### Empty State
If no tracks exist:
- show a friendly message like: “No tracks available right now.”
- disable playback controls

### Broken Track Handling
If a track cannot be played:
- show a short error state
- skip to the next track automatically

### Network / Playback Failure UX
If playback fails due to network or stream errors:
- show a brief visible status message
- attempt to skip to the next track automatically
- if no playable tracks remain, show an error state and stop playback

### Keyboard Controls
Add basic keyboard shortcuts:
- `Space` = play / pause
- `ArrowRight` = next track
- `ArrowLeft` = previous track

Do not trigger shortcuts while the user is focused on an input or slider control.

### Initial Load State
On first load, before the user presses Play:
- show the playlist name
- show the first track title if tracks are available
- show the player in a ready state, not playing
- if no tracks are available, show the empty-state message and disable controls

### Page Metadata
Set:
- document title to playlist name, for example: `Delay Vector Radio`
- include a very simple placeholder SVG favicon

Keep the favicon minimal and functional for v1.

---

## Development Proxy
During local development, Vite must proxy backend requests to Express.

Add a `vite.config.js` proxy for:
- `/api`
- `/stream`

This avoids local CORS issues and keeps frontend requests consistent between development and production.

Example expectation:

```js
server: {
  proxy: {
    '/api': 'http://localhost:3001',
    '/stream': 'http://localhost:3001'
  }
}
```

---

## Non-Functional Requirements
- Keep the code simple and maintainable
- Do not over-engineer
- Use plain modular JavaScript
- Separate backend and frontend cleanly
- Use clear folder structure
- Use descriptive variable names
- Add comments only where genuinely helpful

---

## Folder Structure
Provide a clean structure such as:

```txt
radio-player/
  backend/
    server.js
    routes/
    utils/
  frontend/
    index.html
    src/
    public/
  SPEC.md
```

---

## Deliverables
Generate:
1. Full backend code
2. Full frontend code
3. Setup instructions
4. Local development instructions
5. Production deployment steps for:
   - pm2
   - Nginx reverse proxy
6. Example `.env` config

---

## Deployment Assumptions
Assume:
- Linux VPS
- Node installed
- Nginx installed
- pm2 installed
- MP3 files will be uploaded manually by me into the music folder

---

## Explicit Non-Goals for v1
Do **not** add:
- authentication
- user accounts
- database
- admin dashboard
- track upload UI
- ID3 metadata parsing
- album art support
- shuffle mode
- favourites
- analytics

These can come later.

---

## Build Priority
Priority order:
1. Reliable MP3 streaming with range support
2. Stable looping playback
3. Dynamic playlist refresh
4. Good mobile UI
5. Dark/light retro styling

---

## Instruction to Claude Code
Build this as a practical MVP for real deployment, not as a demo toy.

Make sensible implementation choices, but do not change the tech stack or add unnecessary frameworks.

Start by creating:
1. the folder structure
2. backend streaming API
3. frontend player
4. dynamic playlist refresh behavior
5. styling and theme
6. deployment instructions

### Important implementation rules
- Track playback state by track ID/filename, never by playlist index
- Use `fs.createReadStream` for streaming, never load whole files into memory
- Add Vite dev proxy for `/api` and `/stream`
- Use `.env` config for `PORT`, `MUSIC_DIR`, and `PLAYLIST_NAME`
- Add `Last-Modified` support for `/api/tracks`
- Keep the UI minimal in layout, expressive in styling

### Build order
1. backend streaming and track list API
2. frontend playback logic
3. dynamic playlist refresh behavior
4. styling and theme
5. deployment instructions

Do not add extra features outside the spec.

---

## Final Note
Ask before adding extra features outside this spec.