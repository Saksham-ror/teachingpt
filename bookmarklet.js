/*
  Branch Capture Bookmarklet (readable source)
  ------------------------------------------------
  Usage:
  1) Customize BASE_URL if your tracker is not running on localhost:8787.
  2) Create a browser bookmark and set its URL to the contents of bookmarklet.min.js prefixed with javascript:.

  Privacy-first design:
  - Captures only URL, optional title, and a short snippet (max 200 chars).
  - Never sends automatically; user must review/edit and check confirmation box.
*/
(function () {
  const MODAL_ID = 'bt-capture-modal';
  const STYLE_ID = 'bt-capture-style';
  const BASE_URL = 'http://localhost:8787';
  const SNIPPET_MAX = 200;

  if (document.getElementById(MODAL_ID)) {
    return;
  }

  function cleanText(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
  }

  function truncate(text, max) {
    return cleanText(text).slice(0, max);
  }

  function detectSnippet() {
    const selection = truncate((window.getSelection && window.getSelection().toString()) || '', SNIPPET_MAX);
    if (selection) return selection;

    const candidateSelectors = [
      '[data-message-author-role="assistant"]',
      '[data-message-author-role="user"]',
      'main article',
      'main [role="article"]'
    ];

    for (const selector of candidateSelectors) {
      const el = document.querySelector(selector);
      const text = truncate(el && el.innerText, SNIPPET_MAX);
      if (text) return text;
    }

    return truncate((document.querySelector('main') || document.body).innerText, SNIPPET_MAX);
  }

  function addStyles() {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${MODAL_ID}-overlay { position: fixed; inset: 0; z-index: 2147483646; background: rgba(0,0,0,.5); }
      #${MODAL_ID} { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 2147483647; width: min(640px, 92vw); background: #fff; color: #111827; border-radius: 12px; box-shadow: 0 18px 50px rgba(0,0,0,.35); font-family: Arial, sans-serif; }
      #${MODAL_ID} * { box-sizing: border-box; }
      .bt-head { display: flex; align-items: center; justify-content: space-between; padding: .9rem 1rem; border-bottom: 1px solid #e5e7eb; }
      .bt-title { font-size: 1rem; font-weight: 700; }
      .bt-close { border: none; background: transparent; font-size: 1.1rem; cursor: pointer; }
      .bt-body { padding: .9rem 1rem 1rem; display: grid; gap: .65rem; }
      .bt-body label { font-size: .9rem; font-weight: 600; }
      .bt-body input[type="text"], .bt-body textarea, .bt-body select { width: 100%; border: 1px solid #d1d5db; border-radius: 8px; padding: .5rem .6rem; }
      .bt-body textarea { min-height: 90px; resize: vertical; }
      .bt-privacy { font-size: .82rem; background: #fff7ed; border: 1px solid #fed7aa; border-radius: 8px; padding: .55rem; }
      .bt-row { display: flex; gap: .5rem; flex-wrap: wrap; }
      .bt-row button { border: none; border-radius: 8px; padding: .55rem .8rem; cursor: pointer; background: #2563eb; color: #fff; }
      .bt-row button.secondary { background: #4b5563; }
      .bt-status { font-size: .85rem; padding: .5rem; border-radius: 6px; border: 1px solid transparent; white-space: pre-wrap; }
      .bt-ok { background: #ecfdf5; border-color: #6ee7b7; }
      .bt-err { background: #fef2f2; border-color: #fca5a5; }
      .bt-muted { font-size: .8rem; color: #6b7280; }
    `;
    document.head.appendChild(style);
  }

  const payload = {
    url: window.location.href,
    title: truncate(document.title || '', SNIPPET_MAX) || undefined,
    snippet: detectSnippet() || undefined,
    createdAt: new Date().toISOString()
  };

  addStyles();

  const overlay = document.createElement('div');
  overlay.id = `${MODAL_ID}-overlay`;

  const modal = document.createElement('div');
  modal.id = MODAL_ID;
  modal.innerHTML = `
    <div class="bt-head">
      <div class="bt-title">Branch Capture (privacy-first)</div>
      <button class="bt-close" type="button" aria-label="Close">✕</button>
    </div>
    <div class="bt-body">
      <label>Tracker base URL
        <input id="bt-base" type="text" value="${BASE_URL}" />
      </label>
      <label>URL
        <input id="bt-url" type="text" value="${payload.url}" />
      </label>
      <label>Title (optional)
        <input id="bt-title" type="text" value="${payload.title || ''}" maxlength="200" />
      </label>
      <label>Snippet (max 200 chars)
        <textarea id="bt-snippet" maxlength="${SNIPPET_MAX}">${payload.snippet || ''}</textarea>
      </label>
      <label>Parent flow (optional)
        <select id="bt-parent"><option value="">(none)</option></select>
      </label>
      <div class="bt-row">
        <button id="bt-load-flows" type="button" class="secondary">Load parent flows</button>
      </div>
      <label><input id="bt-confirm" type="checkbox" /> I confirm I want to send this snippet.</label>
      <div class="bt-privacy">This capture sends only a short snippet, the page URL, and an optional title to the Branch Tracker endpoint. Do not send private or sensitive content. You may use copy/paste fallback instead of direct POST.</div>
      <div class="bt-row">
        <button id="bt-send" type="button">Send</button>
        <button id="bt-copy" type="button" class="secondary">Copy JSON</button>
        <button id="bt-open" type="button" class="secondary">Open Manual Capture</button>
      </div>
      <div id="bt-status" class="bt-status bt-muted">Review/edit fields, then confirm and send.</div>
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.appendChild(modal);

  const els = {
    base: modal.querySelector('#bt-base'),
    url: modal.querySelector('#bt-url'),
    title: modal.querySelector('#bt-title'),
    snippet: modal.querySelector('#bt-snippet'),
    parent: modal.querySelector('#bt-parent'),
    confirm: modal.querySelector('#bt-confirm'),
    send: modal.querySelector('#bt-send'),
    copy: modal.querySelector('#bt-copy'),
    open: modal.querySelector('#bt-open'),
    loadFlows: modal.querySelector('#bt-load-flows'),
    status: modal.querySelector('#bt-status'),
    close: modal.querySelector('.bt-close')
  };

  function closeModal() {
    modal.remove();
    overlay.remove();
    const style = document.getElementById(STYLE_ID);
    if (style) style.remove();
  }

  function setStatus(message, ok) {
    els.status.textContent = message;
    els.status.className = `bt-status ${ok ? 'bt-ok' : 'bt-err'}`;
  }

  function collectPayload() {
    const body = {
      url: cleanText(els.url.value),
      title: truncate(els.title.value, 200) || undefined,
      snippet: truncate(els.snippet.value, SNIPPET_MAX) || undefined,
      createdAt: new Date().toISOString()
    };

    const parentId = cleanText(els.parent.value);
    if (parentId) body.parentId = parentId;
    return body;
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setStatus('JSON copied to clipboard.', true);
    } catch (error) {
      setStatus(`Copy failed: ${error.message}`, false);
    }
  }

  async function loadFlows() {
    const base = cleanText(els.base.value) || BASE_URL;
    try {
      const res = await fetch(`${base}/api/flows`, { method: 'GET' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      els.parent.innerHTML = '<option value="">(none)</option>';
      (Array.isArray(data) ? data : []).forEach((flow) => {
        const opt = document.createElement('option');
        opt.value = flow.id || '';
        opt.textContent = `${flow.title || flow.id || 'untitled'}${flow.snippet ? ` — ${truncate(flow.snippet, 60)}` : ''}`;
        els.parent.appendChild(opt);
      });
      setStatus('Loaded parent flow options.', true);
    } catch (error) {
      setStatus(`Could not load parent flows: ${error.message}`, false);
    }
  }

  async function sendPayload() {
    if (!els.confirm.checked) {
      return setStatus('Please tick confirmation before sending.', false);
    }

    const base = cleanText(els.base.value) || BASE_URL;
    const body = collectPayload();

    if (!body.url) {
      return setStatus('URL is required.', false);
    }

    try {
      const res = await fetch(`${base}/api/capture-branch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const responseJson = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(responseJson.error || `HTTP ${res.status}`);
      }

      setStatus(`Capture sent successfully. Node id: ${responseJson.id}`, true);
    } catch (error) {
      const finalJson = JSON.stringify(body, null, 2);
      setStatus(
        `Send failed (${error.message}). Use fallback: copy JSON and open Manual Capture.\n\n${finalJson}`,
        false
      );
    }
  }

  overlay.addEventListener('click', closeModal);
  els.close.addEventListener('click', closeModal);
  els.loadFlows.addEventListener('click', loadFlows);
  els.send.addEventListener('click', sendPayload);
  els.copy.addEventListener('click', () => copyText(JSON.stringify(collectPayload(), null, 2)));
  els.open.addEventListener('click', () => {
    const base = cleanText(els.base.value) || BASE_URL;
    window.open(`${base}/manual-capture`, '_blank', 'noopener,noreferrer');
  });
})();
