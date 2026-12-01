const API_BASE_URL = 'http://127.0.0.1:5000/api/v1';

// Helper validasi status HTTP (Tahap 1 Promise) & parsing JSON Stream (Tahap 2 Promise)
const handleJsonResponse = (response) => {
  if (!response.ok) {
    return response.json()
      .catch(() => ({}))
      .then((errBody) => {
        const rawErr = errBody.message ?? errBody.errors;
        const detail = typeof rawErr === 'string'
          ? rawErr
          : rawErr
            ? JSON.stringify(rawErr)
            : `HTTP Error ${response.status}`;
        throw new Error(detail);
      });
  }
  return response.json();
};

// 1. GET dengan Query Parameters (?page, ?per_page, ?search)
export const fetchResource = (endpoint, { page = 1, perPage = 5, search = '' } = {}) => {
  const params = new URLSearchParams({
    page: page,
    per_page: perPage,
    search: search.trim()
  });

  return fetch(`${API_BASE_URL}/lahans?${params.toString()}`, {
    method: 'GET',
    headers: { 'Accept': 'application/json' }
  }).then(handleJsonResponse);
};

// 2. POST dengan Serialisasi JSON (JSON.stringify)
export const createResource = (endpoint, payload) => {
  return fetch(`${API_BASE_URL}/lahans`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify(payload)
  }).then(handleJsonResponse);
};

// 3. PUT untuk Pembaruan Data berdasarkan ID
export const updateResource = (endpoint, id, payload) => {
  return fetch(`${API_BASE_URL}/lahans/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify(payload)
  }).then(handleJsonResponse);
};

// 4. DELETE untuk Menghapus Data berdasarkan ID
export const deleteResource = (endpoint, id) => {
  return fetch(`${API_BASE_URL}/lahans/${id}`, {
    method: 'DELETE',
    headers: { 'Accept': 'application/json' }
  }).then(handleJsonResponse);
};

// 5. POST Audit Trail ke MongoDB (/api/v1/logs)
export const sendActivityLog = (action, metadata) => {
  return fetch(`${API_BASE_URL}/logs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      user_id: '1125',
      action,
      metadata
    })
  })
    .then(handleJsonResponse)
    .catch((err) => {
      console.warn('[MongoDB Log] Gagal mencatat aktivitas:', err.message);
    });
};