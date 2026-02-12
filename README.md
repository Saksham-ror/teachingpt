# Privacy-First Branch Capture Demo

This project implements **only** the capture flow components for branch tracking:

- `bookmarklet.js` (readable source)
- `bookmarklet.min.js` (single-line bookmarklet URL code)
- `server/index.js` (Express API stub with CORS)
- `manual-capture.html` (paste-and-submit fallback UI)

It does **not** include a full tracker app.

## Quick start (localhost)

```bash
npm install
npm run dev
# or npm start
```

Default server URL: `http://localhost:8787`

Available endpoints:

- `GET /api/flows` → mock parent flow candidates
- `POST /api/capture-branch` → validates and returns created node
- `GET /manual-capture` → fallback UI for pasted JSON

## API contract

### `POST /api/capture-branch`

Accepts JSON:

```json
{
  "parentId": "root",
  "url": "https://chat.openai.com/c/abcdef-1234",
  "title": "Branch — 2026-02-11 21:00",
  "snippet": "When pulling knees to chest pain starts — sudden and intolerable...",
  "createdAt": "2026-02-11T21:35:00.000Z"
}
```

Rules:

- `url` is required
- `snippet` is truncated to 200 chars server-side
- Returns `201` with `{ id, node }`

### `GET /api/flows`

Returns mock candidates:

```json
[
  { "id": "root", "title": "Main Topic", "snippet": "Primary conversation root." }
]
```

## Install and use the bookmarklet

1. Open `bookmarklet.min.js` and copy the full single line.
2. Create a new browser bookmark.
3. Paste the copied one-liner as the bookmark URL.
   - If you use readable source directly, prefix with `javascript:`.
4. While viewing a ChatGPT conversation tab, click the bookmark.

Bookmarklet behavior:

- Captures only:
  - `window.location.href`
  - optional `document.title`
  - a snippet (selection first, otherwise first message-like content), max 200 chars
- Opens an in-page modal where the user can:
  - edit title/snippet
  - optionally load parent flow candidates (`GET /api/flows`)
  - pick optional `parentId`
  - **must check explicit confirmation checkbox before Send**

On send success, result is shown in modal.

If send fails (CORS/network/server unavailable), modal shows:

- JSON payload
- **Copy JSON** button
- **Open Manual Capture** button to `http://localhost:8787/manual-capture`

## Manual Capture fallback

Open:

- `http://localhost:8787/manual-capture`

Flow:

1. Paste JSON payload copied from bookmarklet.
2. Click **Parse & Preview**.
3. Click **Confirm & Submit**.

## CORS notes (local and remote)

Development server currently allows `origin: *` for easy local testing.

For remote deployment, tighten CORS in `server/index.js`, for example:

```js
app.use(cors({
  origin: ['https://your-tracker.example.com', 'https://chat.openai.com']
}));
```

Also update bookmarklet base URL from `http://localhost:8787` to your deployed API host in:

- `bookmarklet.js` (`BASE_URL` constant)
- `bookmarklet.min.js` (the `b=` constant)

## Privacy & safety notice

> This capture sends only a short snippet, the page URL, and an optional title to the Branch Tracker endpoint. Do not send private or sensitive content. You may use copy/paste fallback instead of direct POST.

Additional safeguards in this demo:

- No automatic send
- Explicit confirmation checkbox required
- Snippet capped at 200 chars client and server side
- Manual copy/paste fallback lets users inspect payload before submission

## Demo persistence

Server appends accepted captures into `captures.json` in project root.
This is for local demo persistence only.
