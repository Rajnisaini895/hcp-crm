import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000',
  timeout: 60000, // 60s — LLM calls can be slow
  headers: { 'Content-Type': 'application/json' },
});

// Response interceptor for unified error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 422) {
      // FastAPI validation error — flatten messages
      const detail = error.response.data?.detail;
      if (Array.isArray(detail)) {
        const msgs = detail.map((d) => `${d.loc?.join('.')} — ${d.msg}`).join('; ');
        error.message = msgs;
      }
    }
    return Promise.reject(error);
  }
);

export default api;
