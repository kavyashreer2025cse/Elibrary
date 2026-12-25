import axios from 'axios';

// Leave VITE_API_URL empty in local dev so Vite proxies /api and /uploads to http://127.0.0.1:5001
const stripTrailingSlashes = (url = '') => {
  let end = url.length;
  while (end > 0 && url[end - 1] === '/') {
    end -= 1;
  }
  return url.slice(0, end);
};

const API_BASE = stripTrailingSlashes(import.meta.env.VITE_API_URL || '');

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  timeout: 15000,
  withCredentials: true,
});

// Request interceptor: attach JWT token and handle FormData boundary automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('social-elibrary-token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (config.data instanceof FormData) {
      // Let the browser/Axios set multipart/form-data with the proper boundary
      delete config.headers['Content-Type'];
    } else if (!config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json';
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: normalize network/timeout errors cleanly without hiding API errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ECONNABORTED') {
      error.friendlyMessage = 'Request timed out. Please check that the backend server is responding.';
    } else if (!error.response) {
      error.friendlyMessage =
        'Cannot reach the backend API server. Make sure `npm run dev` is running in D:\\elib\\backend (port 5001).';
    }
    return Promise.reject(error);
  }
);

// Helper to resolve uploaded image paths safely
export function getMediaUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
}

export default api;
