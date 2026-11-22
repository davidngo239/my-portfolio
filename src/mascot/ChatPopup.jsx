import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { abortable, chatTextParts, demoChatProvider } from './chat.ts';
import { mascotConfig } from './config.ts';
import Icon from '../Icon';
import { usePanelGestures } from './PanelResize';

export default function ChatPopup({ messages, onMessages, onClose, onMinimize, onBusy, provider = demoChatProvider, anchor, pinned, onPin, onLayout, profile, restoring }) {
  const [input, setInput] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const request = useRef(null), inputRef = useRef(null), log = useRef(null), retry = useRef(null);
  const { dragProps, resizeHandles } = usePanelGestures(anchor, onLayout);
  const name = profile?.name || mascotConfig.character.name;
  const role = profile?.role || provider.label;
  const loginRequired = errorCode === 'WEBSITE_LOGIN_REQUIRED' || provider.signInRequired?.();
  const signInAvailable = provider.signInAvailable?.();
  const showSignIn = signInAvailable && (loginRequired || errorCode === 'WEBSITE_VISITOR_LIMIT');
  async function signIn() {
    setSigningIn(true);
    try { await provider.signIn(); } catch (failure) { setError(failure.message); setSigningIn(false); }
  }
  const pinLabel = pinned ? 'Bỏ ghim chat' : 'Ghim chat';
  useEffect(() => { if (!pinned) inputRef.current?.focus(); return () => { const active = request.current; request.current = null; active?.abort(); onBusy(false); }; }, [onBusy]);
  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [messages, busy]);
  useLayoutEffect(() => {
    const field = inputRef.current;
    field.style.height = 'auto';
    field.style.height = `${field.scrollHeight}px`;
  }, [input, anchor.width]);
  async function send(text, history = messages) {
    if (!text.trim() || request.current || restoring) return;
    const controller = new AbortController(); request.current = controller;
    const next = [...history, { role: 'user', content: text.trim().slice(0, 2000) }].slice(-80);
    retry.current = { text, history }; onMessages(next); setInput(''); setError(''); setErrorCode(''); setBusy(true); onBusy(true);
    const timeout = setTimeout(() => controller.abort(new Error('Phản hồi quá lâu. Hãy thử lại.')), provider.timeoutMs ?? 30000);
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
      if (request.current === controller) {
        setErrorCode(failure.code || '');
        const label = controller.signal.reason?.message || failure.message || 'Không gửi được tin nhắn.';
        setError(failure.resetAt ? `${label} Thử lại lúc ${new Date(failure.resetAt).toLocaleString('vi-VN')}.` : label);
      }
    } finally {
      clearTimeout(timeout);
      if (iterator?.return) Promise.resolve(iterator.return()).catch(() => {});
      if (request.current === controller) { request.current = null; setBusy(false); onBusy(false); }
    }
  }
  return <section className="mascot-chat" role="dialog" aria-modal="false" aria-labelledby="mascot-chat-title" style={anchor}
    onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); onClose(); } }}>
    <div className="mascot-chat-heading" {...dragProps}>
      <span className="mascot-chat-avatar" aria-hidden="true"/>
      <div className="mascot-chat-identity">
        <h2 id="mascot-chat-title" title={name}>{name}</h2>
        <p title={role}>{role}</p>
      </div>
      <div className="mascot-chat-actions">
        <button type="button" className="mascot-chat-pin" aria-pressed={pinned} aria-label={pinLabel} title={pinLabel} onClick={onPin}><Icon name="pin" size={14}/></button>
        <button type="button" aria-label="Thu nhỏ chat" title="Thu nhỏ" onClick={onMinimize}><Icon name="minus" size={14}/></button>
        <button type="button" className="mascot-chat-close" aria-label="Đóng chat" title="Đóng" onClick={onClose}><Icon name="x" size={14}/></button>
      </div>
    </div>
    <div className="mascot-messages" role="log" aria-live="polite" aria-relevant="additions text" ref={log}>
      {!messages.length && !restoring && <div className="mascot-welcome"><span className="mascot-chat-avatar" aria-hidden="true"/><strong>Chào bạn, mình là {name}.</strong><p>Bạn muốn trò chuyện hay khám phá studio cùng mình?</p></div>}
      {messages.map((message, index) => <div className={`mascot-message ${message.role}`} key={index}>
        {message.role === 'assistant' && <span className="mascot-chat-avatar" aria-hidden="true"/>}
        <p><span className="mascot-sr">{message.role === 'user' ? 'Bạn: ' : `${name}: `}</span>{message.role === 'user' ? message.content : chatTextParts(message.content).map(({ kind, text }, part) => (
          kind === 'bold' ? <strong key={part}>{text}</strong> : kind === 'code' ? <code key={part}>{text}</code> : text
        ))}</p>
      </div>)}
      {(busy || restoring) && <p className="mascot-chat-status" role="status">
        {restoring ? 'Đang tải cuộc trò chuyện' : `${name} đang trả lời`}
        <span className="mascot-chat-dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span>
      </p>}
    </div>
    {error && <div className="mascot-error" role="alert">{error}
      {retry.current && !loginRequired && !['WEBSITE_SITE_LIMIT', 'WEBSITE_WORKSPACE_LIMIT', 'WEBSITE_VISITOR_LIMIT', 'WEBSITE_NETWORK_LIMIT'].includes(errorCode) &&
        <button type="button" onClick={() => send(retry.current.text, retry.current.history)}>Thử lại</button>}
    </div>}
    {showSignIn && <div className="mascot-error">
      <button type="button" disabled={signingIn} onClick={() => void signIn()}>
        {loginRequired ? 'Đăng nhập để chat' : errorCode === 'WEBSITE_VISITOR_LIMIT' ? 'Đăng nhập để dùng thêm' : 'Đăng nhập'}
      </button>
    </div>}
    <form className="mascot-composer" onSubmit={event => { event.preventDefault(); send(input); }}>
      <div className="mascot-composer-field">
        <label className="mascot-sr" htmlFor="mascot-input">Tin nhắn cho {name}</label>
        <textarea id="mascot-input" ref={inputRef} rows={1} value={input} onChange={event => setInput(event.target.value)} maxLength={2000} autoComplete="off" placeholder={`Nhắn cho ${name}…`} onKeyDown={event => {
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          event.currentTarget.form.requestSubmit();
        }}/>
        <button type="submit" aria-label="Gửi tin nhắn" title="Gửi tin nhắn" disabled={busy || restoring || loginRequired || !input.trim()}><Icon name="arrow-up" size={18}/></button>
      </div>
    </form>
    {resizeHandles}
  </section>;
}
