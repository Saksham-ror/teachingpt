/**
 * Branch capture demo server.
 * - Development CORS is enabled for all origins so bookmarklet requests from chat.openai.com work locally.
 * - Persists captures to captures.json in project root for demo purposes.
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 8787;
const captureFilePath = path.join(__dirname, '..', 'captures.json');

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, '..')));

const mockFlows = [
  { id: 'root', title: 'Main Topic', snippet: 'Primary conversation root.' },
  { id: 'flow-1', title: 'Frontend Ideas', snippet: 'UI alternatives and branch options.' },
  { id: 'flow-2', title: 'Backend Draft', snippet: 'API and storage approach notes.' }
];

function normalizeCapture(input) {
  const errors = [];
  const normalized = {
    parentId: undefined,
    url: '',
    title: undefined,
    snippet: undefined,
    createdAt: undefined
  };

  if (!input || typeof input !== 'object') {
    errors.push('Request body must be a JSON object.');
    return { errors, normalized: null };
  }

  if (typeof input.parentId === 'string' && input.parentId.trim()) {
    normalized.parentId = input.parentId.trim();
  }

  if (typeof input.url === 'string' && input.url.trim()) {
    normalized.url = input.url.trim();
  } else {
    errors.push('Field "url" is required and must be a non-empty string.');
  }

  if (typeof input.title === 'string' && input.title.trim()) {
    normalized.title = input.title.trim().slice(0, 200);
  }

  if (typeof input.snippet === 'string' && input.snippet.trim()) {
    normalized.snippet = input.snippet.trim().slice(0, 200);
  }

  if (typeof input.createdAt === 'string' && input.createdAt.trim()) {
    const date = new Date(input.createdAt);
    if (Number.isNaN(date.getTime())) {
      errors.push('Field "createdAt" must be a valid ISO date string when provided.');
    } else {
      normalized.createdAt = date.toISOString();
    }
  }

  if (!normalized.createdAt) {
    normalized.createdAt = new Date().toISOString();
  }

  return { errors, normalized };
}

function appendCaptureToFile(node) {
  let existing = [];

  if (fs.existsSync(captureFilePath)) {
    try {
      const raw = fs.readFileSync(captureFilePath, 'utf8');
      existing = JSON.parse(raw);
      if (!Array.isArray(existing)) {
        existing = [];
      }
    } catch (error) {
      console.warn('Could not parse captures.json, recreating file.', error.message);
      existing = [];
    }
  }

  existing.push(node);
  fs.writeFileSync(captureFilePath, JSON.stringify(existing, null, 2));
}

app.get('/api/flows', (req, res) => {
  res.json(mockFlows);
});

app.post('/api/capture-branch', (req, res) => {
  const { errors, normalized } = normalizeCapture(req.body);

  if (errors.length) {
    return res.status(400).json({
      error: 'Validation failed',
      details: errors
    });
  }

  const id = `node_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const node = { id, ...normalized };

  console.log('Captured branch:', node);

  try {
    appendCaptureToFile(node);
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to persist capture',
      details: error.message
    });
  }

  return res.status(201).json({ id, node });
});

app.get('/manual-capture', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'manual-capture.html'));
});

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Branch capture server running at http://localhost:${PORT}`);
});
