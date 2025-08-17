import { TravelGoal } from './goal.types';
import { SavingsTracking } from './savings.types';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message: string;
  pagination?: Pagination;
}

export interface ApiError {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
  statusCode: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface QueryParams {
  page?: number;
  limit?: number;
  sort?: string;
  filter?: Record<string, unknown>;
}

export interface DashboardOverview {
  stats: {
    total_objectifs: number;
    objectifs_actifs: number;
    objectifs_completes: number;
    budget_total: number;
    epargne_totale: number;
    progression_moyenne: number;
  };
  objectifs_recents: TravelGoal[];
  epargnes_recentes: SavingsTracking[];
  recommandations: Recommendation[];
  actions_rapides: QuickAction[];
}

export interface Recommendation {
  _id: string;
  type: 'epargne' | 'budget' | 'objectif';
  titre: string;
  description: string;
  impact: 'faible' | 'moyen' | 'eleve';
  action_suggere: string;
}

export interface QuickAction {
  _id: string;
  type: 'add_saving' | 'create_goal' | 'update_profile';
  titre: string;
  description: string;
  icon: string;
  url: string;
}