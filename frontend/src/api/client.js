const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export function getStoredToken() {
  return localStorage.getItem('vasati_token') || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('vasati_token', token);
  } else {
    localStorage.removeItem('vasati_token');
  }
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: options.body && typeof options.body !== 'string' ? JSON.stringify(options.body) : options.body,
  });

  if (options.rawResponse) {
    if (!res.ok) {
      let msg = 'Request failed';
      try {
        const errJson = await res.json();
        msg = errJson.error || msg;
      } catch {
        // ignore non-json error
      }
      throw new Error(msg);
    }
    return res;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function downloadRentCsv(month) {
  const query = month ? `?month=${encodeURIComponent(month)}` : '';
  const res = await apiRequest(`/api/rent/export${query}`, { rawResponse: true });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `rent-roll-${month || 'current'}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
