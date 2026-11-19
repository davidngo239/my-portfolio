'use strict';
(() => {
  const script = document.currentScript;
  const siteId = script?.dataset.siteId;
  const marker = Symbol.for('website-connect');
  if (!siteId || !script.dataset.monitorUrl || window[marker]) return;
  let monitor;
  try {
    monitor = new URL(script.dataset.monitorUrl);
  } catch {
    return;
  }
  if (!['https:', 'http:'].includes(monitor.protocol) || monitor.username || monitor.password) return;
  window[marker] = true;

  let secret;
  let running = false;
  let retry = 2500;
  const request = (path, body, session = secret) => fetch(new URL('/api/v1/website-connect/browser/' + path, monitor), {
    method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error',
    headers: { 'Content-Type': 'application/json', ...(session ? { Authorization: 'Bearer ' + session } : {}) },
    body: JSON.stringify(body), signal: AbortSignal.timeout(5000),
  });

  async function execute(action, adapter, session) {
    running = true;
    let outcome;
    try {
      if (!adapter?.actions().includes(action.name)) throw new Error('Action unavailable');
      outcome = await adapter.execute(action.name, action.input);
    } catch {
      outcome = { state: 'failed', result: { reason: 'action_rejected' } };
    }
    try {
      await request('result', { id: action.id, ...outcome }, session);
    } catch {
      // A lost receipt expires without replaying the action.
    } finally {
      running = false;
    }
  }

  async function poll() {
    try {
      if (!secret) {
        const connected = await request('connect', { siteId });
        if (!connected.ok) throw new Error('Connection unavailable');
        ({ secret } = await connected.json());
      }
      const adapter = window.websiteConnectAdapter;
      const response = await request('poll', { capabilities: adapter?.actions() ?? [], claim: !running && !document.hidden });
      if (response.status === 404) {
        secret = undefined;
        if (running) adapter?.stop?.();
        throw new Error('Session expired');
      }
      if (!response.ok) throw new Error('Polling unavailable');
      const { action } = await response.json();
      if (action) void execute(action, adapter, secret);
      retry = document.hidden ? 10000 : 1500;
    } catch {
      retry = Math.min(retry * 2, 60000);
    }
    setTimeout(poll, retry);
  }

  window.addEventListener('website-connect:event', event => {
    if (secret && typeof event.detail === 'string') void request('event', { name: event.detail }).catch(() => {});
  });
  void poll();
})();
