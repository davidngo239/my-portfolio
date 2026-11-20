(() => {
"use strict";
const protocolVersion = 1;
function connectWebsite({ siteId, monitorUrl, adapter, onStatus }) {
    const monitor = new URL(monitorUrl);
    if (!['https:', 'http:'].includes(monitor.protocol) || monitor.username || monitor.password) {
        throw new Error('Invalid Monitor URL');
    }
    const lifetime = new AbortController();
    const getAdapter = () => typeof adapter === 'function' ? adapter() : adapter;
    let session;
    let running = false;
    let retry = 1500;
    let timer;
    const key = 'coolkits:agent-web:' + monitor.origin + ':' + siteId;
    const read = (suffix) => {
        try {
            return localStorage.getItem(key + suffix);
        }
        catch {
            return null;
        }
    };
    const save = (suffix, value) => {
        try {
            localStorage.setItem(key + suffix, value);
        }
        catch { /* Storage may be disabled. */ }
    };
    const savedVisitor = read(':visitor');
    let visitor = savedVisitor && /^[a-f0-9]{64}$/.test(savedVisitor) ? savedVisitor : null;
    let status = 'connecting';
    function setStatus(next) {
        if (status === next)
            return;
        status = next;
        onStatus?.(next);
    }
    async function request(path, body, secret, signal) {
        const response = await fetch(new URL('/api/v1/website-connect/browser/' + path, monitor), {
            method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error',
            headers: { 'Content-Type': 'application/json', ...(secret ? { Authorization: 'Bearer ' + secret } : {}) },
            body: JSON.stringify(body),
            signal: AbortSignal.any([lifetime.signal, AbortSignal.timeout(path === 'chat/send' ? 15000 : 5000), ...(signal ? [signal] : [])]),
        });
        if (!response.ok) {
            const data = await response.json().catch(() => null);
            throw Object.assign(new Error(data?.error?.message ?? 'Agent connection unavailable'), { status: response.status });
        }
        return response.status === 204 ? undefined : response.json();
    }
    function connect() {
        const current = getAdapter();
        session ??= request('connect', {
            siteId, visitor, version: protocolVersion, manifestVersion: current?.version ?? protocolVersion,
            capabilities: current?.actions() ?? [],
        })
            .then(data => {
            if (data.visitor) {
                visitor = data.visitor;
                save(':visitor', visitor);
            }
            setStatus('online');
            return data;
        }).catch(error => {
            session = undefined;
            throw error;
        });
        return session;
    }
    async function execute(action, current, secret) {
        running = true;
        let outcome;
        try {
            if (!action.input || typeof action.input !== 'object' || Array.isArray(action.input) || !current?.actions().includes(action.name))
                throw new Error('Action unavailable');
            outcome = await current.execute(action.name, action.input);
        }
        catch {
            outcome = { state: 'failed', result: { reason: 'action_rejected' } };
        }
        try {
            for (let attempt = 0; attempt < 3; attempt++) {
                try {
                    await request('result', { id: action.id, ...outcome }, secret);
                    break;
                }
                catch (error) {
                    const status = error.status;
                    if (lifetime.signal.aborted || (status && status < 500))
                        break;
                    await new Promise(resolve => setTimeout(resolve, 750 * (attempt + 1)));
                }
            }
        }
        finally {
            running = false;
        }
    }
    async function poll() {
        try {
            const currentSession = connect();
            const { secret } = await currentSession;
            const current = getAdapter();
            const hidden = typeof document !== 'undefined' && document.hidden;
            try {
                const { action } = await request('poll', {
                    capabilities: current?.actions() ?? [], version: current?.version ?? protocolVersion, claim: !running && !hidden,
                }, secret);
                if (action)
                    void execute(action, current, secret);
            }
            catch (error) {
                if (error.status === 404 && session === currentSession) {
                    session = undefined;
                    conversation = undefined;
                    if (running)
                        current?.stop?.();
                }
                throw error;
            }
            setStatus('online');
            retry = hidden ? 10000 : 1500;
        }
        catch {
            if (lifetime.signal.aborted)
                return;
            setStatus('offline');
            retry = Math.min(retry * 2, 60000);
        }
        if (!lifetime.signal.aborted)
            timer = setTimeout(poll, retry);
    }
    async function getProfile() {
        const { profile } = await connect();
        if (!profile)
            throw Object.assign(new Error('Agent chat has not been enabled'), { code: 'WEBSITE_CHAT_DISABLED' });
        return profile;
    }
    let conversation;
    async function resumeOrCreateConversation(signal) {
        const { secret } = await connect();
        const profile = await getProfile();
        const storageKey = ':chat:' + profile.id;
        const stored = read(storageKey);
        const idToResume = stored && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(stored) ? stored : null;
        conversation ??= request('chat/conversation', { id: idToResume }, secret)
            .then(value => { save(storageKey, value.id); return value; })
            .catch(error => { conversation = undefined; throw error; });
        const { id } = await conversation;
        signal?.throwIfAborted();
        return {
            id,
            async read(signal) {
                return request('chat/history', { id }, (await connect()).secret, signal);
            },
            async send(content, options = {}) {
                return request('chat/send', { conversationId: id, id: options.id ?? crypto.randomUUID(), content }, (await connect()).secret, options.signal);
            },
        };
    }
    void poll();
    return {
        get status() { return status; },
        getProfile,
        resumeOrCreateConversation,
        async emit(name) { await request('event', { name }, (await connect()).secret); },
        disconnect() {
            lifetime.abort();
            setStatus('disconnected');
            clearTimeout(timer);
            if (running)
                getAdapter()?.stop?.();
        },
    };
}

const script = document.currentScript;
const siteId = script?.dataset.siteId;
const monitorUrl = script?.dataset.monitorUrl;
if (siteId && monitorUrl && !window.coolkitsAgentWeb) {
  const connection = connectWebsite({ siteId, monitorUrl, adapter: () => window.websiteConnectAdapter });
  window.coolkitsAgentWeb = connection;
  window.addEventListener('website-connect:event', event => {
    if (typeof event.detail === 'string') void connection.emit(event.detail).catch(() => {});
  });
}

})();
