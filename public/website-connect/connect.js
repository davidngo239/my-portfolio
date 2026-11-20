(() => {
"use strict";
const protocolVersion = 2;
const loginWindowMs = 10 * 60_000;
let turnstileScript;
function loadTurnstile() {
    turnstileScript ??= new Promise((resolve, reject) => {
        const source = document.createElement('script');
        source.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        source.async = true;
        const timeout = setTimeout(() => fail(), 15000);
        function fail() {
            clearTimeout(timeout);
            source.remove();
            reject(Object.assign(new Error('Không tải được xác minh khách truy cập.'), { code: 'WEBSITE_CHALLENGE_UNAVAILABLE' }));
        }
        source.onerror = fail;
        source.onload = () => {
            clearTimeout(timeout);
            const api = window.turnstile;
            if (api)
                resolve(api);
            else
                fail();
        };
        document.head.append(source);
    }).catch(error => { turnstileScript = undefined; throw error; });
    return turnstileScript;
}
async function verifyGuest(siteKey, challengeId, signal, mount) {
    const api = await loadTurnstile();
    signal.throwIfAborted();
    const parent = mount ?? document.body;
    const widget = document.createElement('div');
    widget.setAttribute('aria-label', 'Xác minh khách truy cập');
    if (!mount)
        Object.assign(widget.style, { position: 'fixed', right: '12px', bottom: '12px', zIndex: '2147483647' });
    parent.append(widget);
    let id;
    const timeout = AbortSignal.any([signal, AbortSignal.timeout(120000)]);
    let abort;
    try {
        return await new Promise((resolve, reject) => {
            const fail = () => reject(Object.assign(new Error('Xác minh khách chưa hoàn tất. Vui lòng thử lại.'), { code: 'WEBSITE_CHALLENGE_INVALID' }));
            abort = () => reject(timeout.reason);
            timeout.addEventListener('abort', abort, { once: true });
            id = api.render(widget, { sitekey: siteKey, cData: challengeId, action: 'website_chat', appearance: 'interaction-only',
                callback: resolve, 'error-callback': fail, 'expired-callback': fail });
        });
    }
    finally {
        if (abort)
            timeout.removeEventListener('abort', abort);
        if (id !== undefined)
            api.remove(id);
        widget.remove();
    }
}
function randomHex() {
    return Array.from(crypto.getRandomValues(new Uint8Array(32)), value => value.toString(16).padStart(2, '0')).join('');
}
function base64Url(value) {
    return btoa(String.fromCharCode(...value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function currentProfileUrl() {
    if (typeof location === 'undefined')
        return undefined;
    const url = new URL(location.href);
    url.search = '';
    url.hash = '';
    return url.href;
}
function readLoginCallback(key) {
    if (typeof location === 'undefined')
        return undefined;
    const params = new URLSearchParams(location.hash.slice(1));
    const code = params.get('coolkits_code'), state = params.get('coolkits_state');
    if (!code || !state)
        return undefined;
    const url = new URL(location.href);
    url.hash = '';
    history.replaceState(history.state, '', url);
    try {
        const attempt = JSON.parse(sessionStorage.getItem(key) || 'null');
        sessionStorage.removeItem(key);
        if (attempt?.state === state && attempt.profileUrl === currentProfileUrl() && Date.now() - attempt.createdAt < loginWindowMs &&
            /^[a-f0-9]{64}$/.test(code) && /^[A-Za-z0-9_-]{43}$/.test(attempt.verifier)) {
            return { kind: 'login', code, verifier: attempt.verifier };
        }
    }
    catch { /* A missing or expired browser login attempt requires sign-in again. */ }
}
function connectWebsite({ siteId, monitorUrl, adapter, onStatus, challengeContainer }) {
    const monitor = new URL(monitorUrl);
    if (!['https:', 'http:'].includes(monitor.protocol) || monitor.username || monitor.password) {
        throw new Error('Invalid Monitor URL');
    }
    const lifetime = new AbortController();
    const getAdapter = () => typeof adapter === 'function' ? adapter() : adapter;
    let session;
    let guestSession;
    let tier;
    let running = false;
    let retry = 1500;
    let timer;
    const key = 'coolkits:agent-web:' + monitor.origin + ':' + siteId;
    const loginKey = key + ':login';
    let loginProof = readLoginCallback(loginKey);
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
            throw Object.assign(new Error(data?.error?.message ?? 'Agent connection unavailable'), {
                status: response.status, code: data?.error?.code ?? data?.error, resetAt: data?.error?.details?.resetAt,
            });
        }
        return response.status === 204 ? undefined : response.json();
    }
    function connect(proof) {
        if (proof && session)
            return session.catch(() => connect(proof));
        const current = getAdapter();
        if (!session) {
            const credential = proof ?? loginProof;
            loginProof = undefined;
            session = request('connect', {
                siteId, profileUrl: currentProfileUrl(), visitor, proof: credential,
                version: protocolVersion, manifestVersion: current?.version ?? 1, capabilities: current?.actions() ?? [],
            }).then(data => {
                tier = data.tier;
                if (data.visitor) {
                    visitor = data.visitor;
                    save(':visitor', visitor);
                }
                setStatus('online');
                return data;
            }).catch(error => {
                session = undefined;
                const code = error.code;
                if (code === 'WEBSITE_LOGIN_REQUIRED')
                    setStatus('login-required');
                if (code === 'WEBSITE_CHALLENGE_REQUIRED')
                    setStatus('challenge-required');
                throw error;
            });
        }
        return session;
    }
    async function access() {
        try {
            return await connect();
        }
        catch (error) {
            if (error.code !== 'WEBSITE_CHALLENGE_REQUIRED')
                throw error;
        }
        guestSession ??= (async () => {
            const { siteKey, challengeId } = await request('chat/challenge', { siteId, profileUrl: currentProfileUrl() });
            const response = await verifyGuest(siteKey, challengeId, lifetime.signal, challengeContainer);
            return connect({ kind: 'challenge', challengeId, response });
        })().finally(() => { guestSession = undefined; });
        return guestSession;
    }
    async function signIn() {
        lifetime.signal.throwIfAborted();
        const profileUrl = currentProfileUrl();
        if (!profileUrl)
            throw new Error('Đăng nhập chat cần trình duyệt.');
        const state = randomHex();
        const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
        const challenge = base64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
        sessionStorage.setItem(loginKey, JSON.stringify({ state, verifier, profileUrl, createdAt: Date.now() }));
        const destination = new URL('/website-chat/authorize', monitor);
        destination.search = new URLSearchParams({ siteId, profileUrl, state, challenge }).toString();
        location.assign(destination.href);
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
                    capabilities: current?.actions() ?? [], version: current?.version ?? 1, claim: !running && !hidden,
                }, secret);
                if (action)
                    void execute(action, current, secret);
            }
            catch (error) {
                if ([401, 404].includes(error.status ?? 0) && session === currentSession) {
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
        catch (error) {
            if (lifetime.signal.aborted)
                return;
            const code = error.code;
            if (code === 'WEBSITE_LOGIN_REQUIRED')
                setStatus('login-required');
            else if (code === 'WEBSITE_CHALLENGE_REQUIRED')
                setStatus('challenge-required');
            else
                setStatus('offline');
            retry = Math.min(retry * 2, 60000);
        }
        if (!lifetime.signal.aborted)
            timer = setTimeout(poll, retry);
    }
    async function getProfile() {
        const { profile } = await access();
        if (!profile)
            throw Object.assign(new Error('Agent chat has not been enabled'), { code: 'WEBSITE_CHAT_DISABLED' });
        return profile;
    }
    let conversation;
    async function resumeOrCreateConversation(signal) {
        const { secret, profile } = await access();
        if (!profile)
            throw Object.assign(new Error('Website chưa bật chat.'), { code: 'WEBSITE_CHAT_DISABLED' });
        const storageKey = ':chat:' + tier + ':' + profile.id;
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
        get accessTier() { return tier; },
        signIn,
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
