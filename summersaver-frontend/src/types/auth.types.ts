export interface User {
  _id: string;
  email: string;
  nom: string;
  prenom: string;
  profile: UserProfile;
  preferences: UserPreferences;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  salaire: number;
  charges_fixes: number;
  pourcentage_epargne_max: number;
  devise: string;
}

export interface UserPreferences {
  notifications: boolean;
  langue: string;
  theme: 'light' | 'dark';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  nom: string;
  prenom: string;
  profile: Omit<UserProfile, 'devise'> & { devise?: string };
}

export interface AuthResponse {
  success: boolean;
  data: {
    user: User;
    token: string;
  };
  message: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}