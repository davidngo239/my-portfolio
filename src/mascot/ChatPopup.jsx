import { useEffect, useRef, useState } from 'react';
import { abortable, demoChatProvider } from './chat.ts';
import { mascotConfig } from './config.ts';

export default function ChatPopup({ messages, onMessages, onClose, onMinimize, onBusy, provider = demoChatProvider, anchor }) {
  const [input, setInput] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const request = useRef(null), inputRef = useRef(null), log = useRef(null), retry = useRef(null);
  useEffect(() => { inputRef.current?.focus(); return () => { const active = request.current; request.current = null; active?.abort(); onBusy(false); }; }, [onBusy]);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages, busy]);
  async function send(text, history = messages) {
    if (!text.trim() || request.current) return;
    const controller = new AbortController(); request.current = controller;
    const next = [...history, { role: 'user', content: text.trim().slice(0, 2000) }].slice(-80);
    retry.current = { text, history }; onMessages(next); setInput(''); setError(''); setBusy(true); onBusy(true);
    const timeout = setTimeout(() => controller.abort(new Error('Phản hồi quá lâu. Hãy thử lại.')), 30000);
    let iterator;
    try {
      let content = '';
      if (provider.streamMessage) {
        iterator = provider.streamMessage(text, history, controller.signal)[Symbol.asyncIterator]();
        while (true) {
          const chunk = await abortable(iterator.next(), controller.signal);
          if (chunk.done) break;
          controller.signal.throwIfAborted(); content = (content + chunk.value).slice(0, 16000);
          onMessages([...next, { role: 'assistant', content }].slice(-80));
        }
      } else {
        content = (await abortable(provider.sendMessage(text, history, controller.signal), controller.signal)).slice(0, 16000);
        controller.signal.throwIfAborted(); onMessages([...next, { role: 'assistant', content }].slice(-80));
      }
      retry.current = null;
    } catch (failure) {
      if (request.current === controller) setError(controller.signal.reason?.message || failure.message || 'Không gửi được tin nhắn.');
    } finally {
      clearTimeout(timeout);
      if (iterator?.return) Promise.resolve(iterator.return()).catch(() => {});
      if (request.current === controller) { request.current = null; setBusy(false); onBusy(false); }
    }
  }
  return <section className="mascot-chat" role="dialog" aria-modal="false" aria-labelledby="mascot-chat-title" style={{ left: anchor.left, top: anchor.top, height:anchor.height }}
    onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); onClose(); } }}>
    <div className="mascot-chat-heading"><span className="mascot-chat-avatar" aria-hidden="true" style={{ backgroundImage: `url(${mascotConfig.character.atlas})` }}/><div><strong id="mascot-chat-title">{mascotConfig.character.name} · Studio companion</strong><small>{provider.label}</small></div>
      <button type="button" aria-label="Thu nhỏ chat" onClick={onMinimize}>−</button><button type="button" aria-label="Đóng chat" onClick={onClose}>×</button></div>
    <div className="mascot-messages" role="log" aria-live="polite" aria-relevant="additions text" ref={log}>
      {!messages.length && <p className="mascot-welcome">Chào bạn, mình là Bii.<br/>Cùng khám phá studio nhé!</p>}
      {messages.map((message, index) => <p className={`mascot-message ${message.role}`} key={index}><span>{message.role === 'user' ? 'Bạn' : 'Bii'}</span>{message.content}</p>)}
      {busy && <p role="status">Bii đang trả lời…</p>}
    </div>
    {error && <div className="mascot-error" role="alert">{error} <button type="button" onClick={() => send(retry.current.text, retry.current.history)}>Thử lại</button></div>}
    <form onSubmit={event => { event.preventDefault(); send(input); }}>
      <label className="mascot-sr" htmlFor="mascot-input">Tin nhắn cho Bii</label>
      <input id="mascot-input" ref={inputRef} value={input} onChange={event => setInput(event.target.value)} maxLength={2000} autoComplete="off" placeholder="Nói gì với Bii…"/>
      <button type="submit" disabled={busy || !input.trim()}>Gửi</button>
    </form>
  </section>;
}
