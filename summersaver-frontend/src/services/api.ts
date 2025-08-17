import axios, { AxiosInstance, AxiosResponse, AxiosError } from 'axios';
import toast from 'react-hot-toast';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// Instance Axios principale
const api: AxiosInstance = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Intercepteur pour gérer les réponses et erreurs
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  (error: AxiosError<{ message?: string }>) => {
    const message = (error.response?.data as { message?: string })?.message || error.message || 'Une erreur est survenue';
    
    // Gestion des erreurs d'authentification
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      toast.error('Session expirée. Veuillez vous reconnecter.');
      window.location.href = '/auth';
      return Promise.reject(error);
    }

    // Gestion des autres erreurs
    const status = error.response?.status;
    if (status === 403) {
      toast.error('Accès refusé');
    } else if (status === 404) {
      toast.error('Ressource non trouvée');
    } else if (status === 500) {
      toast.error('Erreur serveur. Veuillez réessayer plus tard.');
    } else if (status && status >= 400) {
      toast.error(message);
    }

    return Promise.reject(error);
  }
);

// Fonction helper pour les requêtes
export const apiRequest = {
  get: <T = unknown>(url: string, config?: Record<string, unknown>) => 
    api.get<T>(url, config).then(res => res.data),
  
  post: <T = unknown>(url: string, data?: unknown, config?: Record<string, unknown>) => 
    api.post<T>(url, data, config).then(res => res.data),
  
  put: <T = unknown>(url: string, data?: unknown, config?: Record<string, unknown>) => 
    api.put<T>(url, data, config).then(res => res.data),
  
  delete: <T = unknown>(url: string, config?: Record<string, unknown>) => 
    api.delete<T>(url, config).then(res => res.data),
  
  patch: <T = unknown>(url: string, data?: unknown, config?: Record<string, unknown>) => 
    api.patch<T>(url, data, config).then(res => res.data),
};

export default api;