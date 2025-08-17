// URLs et endpoints
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    PROFILE: '/auth/me',
  },
  GOALS: {
    LIST: '/travel-goals',
    CREATE: '/travel-goals',
    DETAIL: (id: string) => `/travel-goals/${id}`,
    UPDATE: (id: string) => `/travel-goals/${id}`,
    DELETE: (id: string) => `/travel-goals/${id}`,
  },
  SAVINGS: {
    LIST: '/savings',
    UPDATE: (id: string) => `/savings/${id}`,
    ADD: (goalId: string) => `/savings/goal/${goalId}/add`,
    MONTHLY_SUMMARY: '/savings/monthly-summary',
  },
  DASHBOARD: {
    OVERVIEW: '/dashboard/overview',
    RECOMMENDATIONS: '/dashboard/recommendations',
    QUICK_ACTIONS: '/dashboard/quick-actions',
  },
} as const;

// Types de destinations
export const DESTINATION_TYPES = [
  { value: 'plage', label: 'Plage', icon: '🏖️' },
  { value: 'montagne', label: 'Montagne', icon: '🏔️' },
  { value: 'ville', label: 'Ville', icon: '🏙️' },
  { value: 'nature', label: 'Nature', icon: '🌲' },
  { value: 'culture', label: 'Culture', icon: '🏛️' },
  { value: 'aventure', label: 'Aventure', icon: '🎒' },
] as const;

// Devises supportées
export const CURRENCIES = [
  { value: 'EUR', label: 'Euro (€)', symbol: '€' },
  { value: 'USD', label: 'Dollar US ($)', symbol: '$' },
  { value: 'GBP', label: 'Livre Sterling (£)', symbol: '£' },
  { value: 'CHF', label: 'Franc Suisse (CHF)', symbol: 'CHF' },
  { value: 'CAD', label: 'Dollar Canadien (CAD)', symbol: 'CAD' },
] as const;

// Statuts des objectifs
export const GOAL_STATUSES = [
  { value: 'active', label: 'Actif', color: 'success' },
  { value: 'completed', label: 'Terminé', color: 'primary' },
  { value: 'paused', label: 'En pause', color: 'warning' },
  { value: 'cancelled', label: 'Annulé', color: 'danger' },
] as const;

// Couleurs pour les graphiques
export const CHART_COLORS = {
  primary: '#3b82f6',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#06b6d4',
  purple: '#8b5cf6',
  pink: '#ec4899',
  orange: '#f97316',
} as const;

// Tailles par défaut
export const DEFAULT_VALUES = {
  PAGINATION_LIMIT: 10,
  CURRENCY: 'EUR',
  LANGUAGE: 'fr',
  THEME: 'light',
  POURCENTAGE_EPARGNE_MAX: 20,
} as const;

// Messages d'erreur
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Erreur de connexion. Vérifiez votre connexion internet.',
  UNAUTHORIZED: 'Accès non autorisé. Veuillez vous connecter.',
  FORBIDDEN: 'Action non autorisée.',
  NOT_FOUND: 'Ressource non trouvée.',
  SERVER_ERROR: 'Erreur serveur. Veuillez réessayer plus tard.',
  VALIDATION_ERROR: 'Données invalides. Vérifiez vos informations.',
} as const;

// Messages de succès
export const SUCCESS_MESSAGES = {
  LOGIN: 'Connexion réussie !',
  LOGOUT: 'Déconnexion réussie !',
  REGISTER: 'Inscription réussie !',
  GOAL_CREATED: 'Objectif créé avec succès !',
  GOAL_UPDATED: 'Objectif mis à jour !',
  GOAL_DELETED: 'Objectif supprimé !',
  SAVING_ADDED: 'Épargne ajoutée !',
  PROFILE_UPDATED: 'Profil mis à jour !',
} as const;

// Configuration des animations
export const ANIMATION_DURATION = {
  FAST: 150,
  NORMAL: 300,
  SLOW: 500,
} as const;