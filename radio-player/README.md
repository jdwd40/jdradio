# Delay Vector Radio

A self-hosted MP3 radio web app. Drop MP3 files in a folder, point the server at it, and stream music through the browser.

## Quick Start (Local Development)

### 1. Clone and configure

```bash
cd radio-player
cp .env.example .env
```

Edit `.env`:

```env
PORT=3001
MUSIC_DIR=/absolute/path/to/your/mp3s
PLAYLIST_NAME=Delay Vector Radio
```

For local dev, you can point `MUSIC_DIR` to the included `music/` folder:

```env
MUSIC_DIR=../music
```

### 2. Install dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 3. Add MP3 files

Drop `.mp3` files into your configured music directory. The app reads this folder at runtime — no restart needed when files change.

### 4. Start development servers

Terminal 1 — backend:
```bash
cd backend
npm run dev
```

Terminal 2 — frontend:
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

The Vite dev server proxies `/api` and `/stream` requests to the Express backend on port 3001.

## Production Deployment

### Build the frontend

```bash
cd frontend
npm run build
```

This creates a `dist/` folder with static files.

### Serve with Nginx + pm2

#### 1. Set up the backend

```bash
cd /var/www/radio/radio-player/backend
npm install --production
```

Create `/var/www/radio/radio-player/.env`:

```env
PORT=3001
MUSIC_DIR=/var/www/radio/music
PLAYLIST_NAME=Delay Vector Radio
NODE_ENV=production
```

#### 2. Start with pm2

```bash
cd /var/www/radio/radio-player/backend
pm2 start server.js --name radio-backend
pm2 save
pm2 startup
```

#### 3. Nginx configuration

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Frontend static files
    root /var/www/radio/radio-player/frontend/dist;
    index index.html;

    # API and streaming proxy to Express
    location /api/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    location /stream/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_buffering off;
    }

    # SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

```bash
sudo nginx -t
sudo systemctl reload nginx
```

### Upload music

```bash
scp *.mp3 user@server:/var/www/radio/music/
```

The playlist updates automatically within 60 seconds — no restart needed.

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | Express server port |
| `MUSIC_DIR` | `../music` | Absolute path to MP3 directory |
| `PLAYLIST_NAME` | `Delay Vector Radio` | Display name shown in the UI |

## Keyboard Shortcuts

| Key | Action |
|---|---|
| Space | Play / Pause |
| → | Next track |
| ← | Previous track |
