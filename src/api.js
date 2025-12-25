let token = localStorage.getItem('token')

export function setToken(t) {
    token = t;
    localStorage.setItem('token', t)
}

export function clearToken() {
    token = null;
    localStorage.removeItem('token')
}

export function getToken() {
    return token
}

async function req(path, opts = {}) {
    const headers = {'Content-Type': 'application/json', ...(opts.headers || {})}
    if (token) headers.Authorization = `Bearer ${token}`

    const r = await fetch(path, { ...opts, headers, credentials: 'omit' })

    if (!r.ok) {
        const ct = r.headers.get('content-type') || ''
        let msg = ''

        if (ct.includes('application/json')) {
            const j = await r.json().catch(() => null)
            msg = j?.error || j?.message || ''
        } else {
            msg = await r.text().catch(() => '')
            msg = msg.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
        }

        throw new Error(msg || String(r.status))
    }

    if (r.status === 204) return null
    return r.json()
}

export const api = {
    me: () => req('/api/auth/me'),
    login: (login, password) => req('/api/auth/login', {method: 'POST', body: JSON.stringify({login, password})}),
    register: (login, password) => req('/api/auth/register', {method: 'POST', body: JSON.stringify({login, password})}),
    results: () => req('/api/results'),
    check: (x, y, r) => req('/api/results/check', {method: 'POST', body: JSON.stringify({x, y, r})}),
    premiumPlans: () => req('/api/premium/plans'),
    upgrade: (role) => req('/api/premium/upgrade', { method:'POST', body: JSON.stringify({ role }) }),
    addAllowance3: () => req('/api/premium/allowance/add3', { method:'POST' }),

    status: () => req('/api/premium/status'),
    lounge: () => req('/api/premium/lounge'),
}


