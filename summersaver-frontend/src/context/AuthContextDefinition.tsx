import { createContext } from 'react';
import { User, AuthState, LoginRequest, RegisterRequest } from '@/types/auth.types';

// Interface du contexte
export interface AuthContextType extends AuthState {
  login: (credentials: LoginRequest) => Promise<void>;
  register: (userData: RegisterRequest) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
}

// Création du contexte
export const AuthContext = createContext<AuthContextType | undefined>(undefined);