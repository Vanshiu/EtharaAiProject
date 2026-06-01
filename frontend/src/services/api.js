import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper response extractor
const handleResponse = (response) => response.data;

// Global error extractor to format messages cleanly for UI notifications
export const getErrorMessage = (error) => {
  if (error.response && error.response.data && error.response.data.detail) {
    if (typeof error.response.data.detail === 'string') {
      return error.response.data.detail;
    }
    if (Array.isArray(error.response.data.detail)) {
      // Pydantic validation errors list
      return error.response.data.detail.map((err) => `${err.loc.join('.')}: ${err.msg}`).join(', ');
    }
  }
  return error.message || 'An unexpected error occurred.';
};

export const dashboardService = {
  getSummary: () => api.get('/dashboard').then(handleResponse),
};

export const productService = {
  getAll: () => api.get('/products').then(handleResponse),
  getOne: (id) => api.get(`/products/${id}`).then(handleResponse),
  create: (data) => api.post('/products', data).then(handleResponse),
  update: (id, data) => api.put(`/products/${id}`, data).then(handleResponse),
  delete: (id) => api.delete(`/products/${id}`).then(handleResponse),
};

export const customerService = {
  getAll: () => api.get('/customers').then(handleResponse),
  getOne: (id) => api.get(`/customers/${id}`).then(handleResponse),
  create: (data) => api.post('/customers', data).then(handleResponse),
  delete: (id) => api.delete(`/customers/${id}`).then(handleResponse),
};

export const orderService = {
  getAll: () => api.get('/orders').then(handleResponse),
  getOne: (id) => api.get(`/orders/${id}`).then(handleResponse),
  create: (data) => api.post('/orders', data).then(handleResponse),
  delete: (id) => api.delete(`/orders/${id}`).then(handleResponse),
};

export default api;
