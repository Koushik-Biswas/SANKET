let role = localStorage.getItem('sanket-role') || 'operator';
export const getRole = () => role;
export const setRole = (r) => { role = r; localStorage.setItem('sanket-role', r); };

async function req(path, opts = {}) {
  const res = await fetch(`/api${path}`, { ...opts, headers: { 'Content-Type': 'application/json', 'x-role': role, ...(opts.headers || {}) } });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('json') ? await res.json() : await res.text();
  if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
  return data;
}
export const api = {
  get: (p) => req(p),
  post: (p, body) => req(p, { method: 'POST', body: JSON.stringify(body || {}) }),
};
