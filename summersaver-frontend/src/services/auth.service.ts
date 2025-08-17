import { apiRequest } from './api';
import { 
  AuthResponse, 
  LoginRequest, 
  RegisterRequest, 
  User 
} from '@/types/auth.types';

export const authService = {
  // Connexion
  async login(credentials: LoginRequest): Promise<AuthResponse> {
    const response = await apiRequest.post<AuthResponse>('/auth/login', credentials);
    
    if (response.success) {
      // Stocker le token et les infos utilisateur
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    
    return response;
  },

  // Inscription
  async register(userData: RegisterRequest): Promise<AuthResponse> {
    const response = await apiRequest.post<AuthResponse>('/auth/register', userData);
    
    if (response.success) {
      // Stocker le token et les infos utilisateur
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    
    return response;
  },

  // Récupérer le profil utilisateur
  async getProfile(): Promise<User> {
    const response = await apiRequest.get<{ success: boolean; data: User }>('/auth/me');
    return response.data;
  },

  // Déconnexion
  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  // Vérifier si l'utilisateur est connecté
  isAuthenticated(): boolean {
    const token = localStorage.getItem('token');
    return !!token;
  },

  // Récupérer le token
  getToken(): string | null {
    return localStorage.getItem('token');
  },

  // Récupérer les infos utilisateur stockées
  getStoredUser(): User | null {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  },
};