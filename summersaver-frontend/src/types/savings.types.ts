export interface SavingsTracking {
  _id: string;
  userId: string;
  goalId: string;
  mois: string; // Format: "YYYY-MM"
  montant_prevu: number;
  montant_reel: number;
  transactions: Transaction[];
  status: SavingsStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  _id: string;
  date: string;
  montant: number;
  description?: string;
  type: 'manuel' | 'automatique';
}

export type SavingsStatus = 'en_cours' | 'complete' | 'en_retard' | 'abandonne';

export interface AddSavingRequest {
  goalId: string;
  montant: number;
  description?: string;
}

export interface MonthlySummary {
  mois: string;
  objectifs_actifs: number;
  montant_total_prevu: number;
  montant_total_reel: number;
  pourcentage_realisation: number;
  economies_supplementaires: number;
}

export interface SavingsStats {
  total_epargne: number;
  objectifs_actifs: number;
  montant_mensuel_moyen: number;
  progression_globale: number;
  mois_en_avance: number;
  mois_en_retard: number;
}