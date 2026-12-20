const TOKEN_KEY = 'cloudpulse_token';
const BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function request(path, options = {}) {
  const { responseType, ...fetchOptions } = options;
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(fetchOptions.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...fetchOptions,
      headers,
    });
  } catch {
    throw new ApiError(
      'Cannot reach the API server. Make sure the backend is running on port 5000.',
      0
    );
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  }

  if (!response.ok) {
    const message =
      payload?.error?.message || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, payload?.error?.details || null);
  }

  if (responseType === 'blob') {
    return response.blob();
  }

  return payload;
}

function queryString(params) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  return qs.toString();
}

export const api = {
  health: () => request('/health'),

  // Auth
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request('/auth/me'),

  // Incidents
  getSummary: () => request('/incidents/summary'),
  listIncidents: (params = {}) => {
    const query = queryString(params);
    return request(`/incidents${query ? `?${query}` : ''}`);
  },
  exportIncidents: (params = {}) => {
    const query = queryString(params);
    return request(`/incidents/export${query ? `?${query}` : ''}`, {
      responseType: 'blob',
    });
  },
  getIncident: (id) => request(`/incidents/${id}`),
  createIncident: (body) =>
    request('/incidents', { method: 'POST', body: JSON.stringify(body) }),
  updateIncident: (id, body) =>
    request(`/incidents/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  addIncidentNote: (id, body) =>
    request(`/incidents/${id}/notes`, { method: 'POST', body: JSON.stringify(body) }),
  deleteIncident: (id) => request(`/incidents/${id}`, { method: 'DELETE' }),

  // Runbooks
  listRunbooks: (params = {}) => {
    const query = queryString(params);
    return request(`/runbooks${query ? `?${query}` : ''}`);
  },
  getRunbook: (id) => request(`/runbooks/${id}`),
  createRunbook: (body) =>
    request('/runbooks', { method: 'POST', body: JSON.stringify(body) }),
  updateRunbook: (id, body) =>
    request(`/runbooks/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteRunbook: (id) => request(`/runbooks/${id}`, { method: 'DELETE' }),
};

