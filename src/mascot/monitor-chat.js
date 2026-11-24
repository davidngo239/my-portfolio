import { demoChatProvider } from './chat.ts';

const unavailable = () => Object.assign(new Error('Website chưa bật chat với agent.'), { code: 'WEBSITE_CHAT_DISABLED' });

const contextMarker = '\n\n[Ngữ cảnh từ giao diện portfolio]\n';

function ownerChatProvider(siteId, request) {
  let conversation;
  const pending = new WeakMap();

  async function api(path, signal, body) {
    const response = await request('/api/v1' + path, {
      signal, credentials: 'same-origin',
      ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    const data = await response.json().catch(() => null);
    if (response.status === 401) throw Object.assign(new Error('Bạn cần đăng nhập Monitor trên 127.0.0.1 để chat với agent.'), { status: 401 });
    if (!response.ok) throw Object.assign(new Error(data?.error?.message || 'Không kết nối được với Monitor.'), { status: response.status });
    return data;
  }

  async function assignedAgent(signal) {
    const { sites } = await api('/website-connect', signal).catch(() => {
      signal.throwIfAborted();
      throw unavailable();
    });
    const site = sites.find(site => site._id === siteId && site.verifiedAt && site.autoAgentId);
    if (!site) throw unavailable();
    return site.autoAgentId;
  }

  const storageKey = agentId => `bii-chat-conversation:${siteId}:${agentId}`;
  function save(agentId, id) {
    try { localStorage.setItem(storageKey(agentId), id); } catch { /* Storage is optional. */ }
  }
  async function restore(agentId, signal) {
    if (conversation?.agentId === agentId) return conversation;
    let id;
    try { id = localStorage.getItem(storageKey(agentId)); } catch { /* Storage is optional. */ }
    if (!/^[\da-f-]{36}$/i.test(id ?? '')) return;
    const rows = await api(`/chat/conversations?kind=agent&direct=1&agentId=${encodeURIComponent(agentId)}`, signal);
    return rows.find(row => row.id === id && row.agentId === agentId);
  }

  const readRows = (id, signal) => api(`/chat/conversations/${id}/messages`, signal);
  const active = row => ['queued', 'waiting', 'running'].includes(row?.status);

  return {
    label: 'AI Automation · Monitor',
    timeoutMs: 120000,
    async profile(signal) {
      const id = await assignedAgent(signal);
      const { name, roleSnapshot } = await api(`/agents/${encodeURIComponent(id)}`, signal);
      return { name, role: roleSnapshot?.name || '' };
    },
    async restoreHistory(signal, onMessages) {
      const agentId = await assignedAgent(signal);
      const saved = await restore(agentId, signal);
      if (!saved) return;
      conversation = saved;
      const rows = await readRows(saved.id, signal);
      signal.throwIfAborted();
      onMessages(rows.flatMap(({ content, response }) => [
        ...(content ? [{ role: 'user', content: content.split(contextMarker)[0] }] : []),
        ...(response ? [{ role: 'assistant', content: response }] : []),
      ]).slice(-80));
      return rows.some(active);
    },
    async sendMessage(message, history, signal) {
      const agentId = await assignedAgent(signal);
      conversation = await restore(agentId, signal) ?? await api('/chat/conversations', signal, { kind: 'agent', agentId });
      const conversationId = conversation.id;
      save(agentId, conversationId);
      const content = message.trim();

      let turn = pending.get(history);
      if (turn?.conversationId !== conversationId || turn.content !== content) {
        turn = { id: crypto.randomUUID(), conversationId, content };
        pending.set(history, turn);
      }
      let row = await api('/chat/messages', signal, turn);
      while (active(row)) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        signal.throwIfAborted();
        const rows = await readRows(conversationId, signal);
        row = rows.find(item => item.id === turn.id);
      }
      if (!row) throw new Error('Monitor chưa trả trạng thái của tin nhắn. Hãy thử lại.');
      pending.delete(history);
      if (row.status === 'completed' && row.response?.trim()) return row.response;
      throw new Error(row.activity || 'Agent chưa trả lời.');
    },
  };
}

export function monitorChatProvider(siteId, request = fetch, { allowOwnerFallback = !!siteId } = {}) {
  const owner = allowOwnerFallback ? ownerChatProvider(siteId, request) : null;
  const connection = () => globalThis.window?.coolkitsAgentWeb;
  const pending = new WeakMap();
  async function sdk(signal) {
    const web = connection();
    if (!web) return null;
    try {
      const profile = await web.getProfile();
      signal.throwIfAborted();
      return { connection: web, profile };
    } catch (error) {
      signal.throwIfAborted();
      if (error.code === 'WEBSITE_CHAT_DISABLED' || error.status === 404 || error.status >= 500 || error instanceof TypeError || error.name === 'TimeoutError') return null;
      throw error;
    }
  }
  async function ownerOrDemo(useOwner, useDemo) {
    if (owner) {
      try {
        return await useOwner();
      } catch (error) {
        if (error.code !== 'WEBSITE_CHAT_DISABLED') throw error;
      }
    }
    return useDemo?.();
  }
  const active = row => ['queued', 'running'].includes(row?.status);
  return {
    label: 'Coolkits · AI Automation',
    timeoutMs: 120000,
    signInAvailable() {
      const web = connection();
      return typeof web?.signIn === 'function' && (web.accessTier === 'guest' || web.status === 'login-required');
    },
    signInRequired: () => connection()?.status === 'login-required',
    async signIn() {
      const web = connection();
      if (!web?.signIn) throw unavailable();
      await web.signIn();
    },
    async profile(signal) {
      return (await sdk(signal))?.profile ?? ownerOrDemo(() => owner.profile(signal));
    },
    async restoreHistory(signal, onMessages) {
      const publicChat = await sdk(signal);
      if (!publicChat) return ownerOrDemo(() => owner.restoreHistory(signal, onMessages));
      const conversation = await publicChat.connection.resumeOrCreateConversation(signal);
      const rows = await conversation.read(signal);
      signal.throwIfAborted();
      onMessages(rows.flatMap(({ content, response }) => [
        { role: 'user', content },
        ...(response ? [{ role: 'assistant', content: response }] : []),
      ]));
      return rows.some(active);
    },
    async sendMessage(content, history, signal) {
      const publicChat = await sdk(signal);
      if (!publicChat) {
        return ownerOrDemo(
          () => owner.sendMessage(content, history, signal),
          () => demoChatProvider.sendMessage(content, history, signal),
        );
      }
      const conversation = await publicChat.connection.resumeOrCreateConversation(signal);
      let turn = pending.get(history);
      if (turn?.content !== content || turn?.conversationId !== conversation.id) {
        turn = { id: crypto.randomUUID(), content, conversationId: conversation.id };
        pending.set(history, turn);
      }
      let row = await conversation.send(content, { id: turn.id, signal });
      while (active(row)) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        signal.throwIfAborted();
        const rows = await conversation.read(signal);
        row = rows.find(item => item.id === turn.id);
      }
      pending.delete(history);
      if (row?.status === 'completed' && row.response?.trim()) return row.response;
      throw new Error('Agent chưa trả lời.');
    },
  };
}
