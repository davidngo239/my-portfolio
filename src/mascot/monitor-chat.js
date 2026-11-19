const contextMarker = '\n\n[Ngữ cảnh từ giao diện portfolio]\n';

export function monitorChatProvider(siteId, request = fetch) {
  let conversation;
  const pending = new WeakMap();

  async function api(path, signal, body) {
    const response = await request('/api/v1' + path, {
      signal, credentials: 'same-origin',
      ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    const data = await response.json().catch(() => null);
    if (response.status === 401) throw new Error('Bạn cần đăng nhập Monitor trên 127.0.0.1 để chat với agent.');
    if (!response.ok) throw Object.assign(new Error(data?.error?.message || 'Không kết nối được với Monitor.'), { status: response.status });
    return data;
  }

  async function assignedAgent(signal) {
    const { sites } = await api('/website-connect', signal);
    const site = sites.find(site => site._id === siteId && site.verifiedAt && site.autoAgentId);
    if (!site) throw new Error('Monitor chưa xác minh website hoặc chưa gán agent cho cuộc trò chuyện.');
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
      const content = message.trim() + contextMarker + [
        'Người dùng đang trò chuyện với bạn qua nhân vật tương tác trong portfolio, có thể biểu diễn trên trang bằng plugin Website Connect.',
        `Khi cần điều khiển nhân vật, tìm tool Website Connect theo mô tả trong catalog, gọi connections để lấy tab online của siteId ${siteId} và dùng tabId thực nhận được.`,
        'Dùng send với tên hành động có trong capabilities và input phù hợp. Ví dụ mascot.dance với input {} là nhảy múa. mascot.actions trả danh mục tên và mô tả các trò.',
        'Bạn tự quyết định có dùng tool và chọn hành động nào. Nếu đã gửi hành động, kiểm tra result bằng cùng tabId và actionId do send trả về. Chỉ xác nhận đã thực hiện khi trạng thái là completed.',
      ].join('\n');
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
