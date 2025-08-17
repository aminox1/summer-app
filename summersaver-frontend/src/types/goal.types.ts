export interface TravelGoal {
  _id: string;
  userId: string;
  titre: string;
  destination: Destination;
  budget: Budget;
  periode: Periode;
  plan_epargne: PlanEpargne;
  status: GoalStatus;
  progression: Progression;
  createdAt: string;
  updatedAt: string;
}

export interface Destination {
  pays: string;
  ville: string;
  type: 'plage' | 'montagne' | 'ville' | 'nature' | 'culture' | 'aventure';
}

export interface Budget {
  target: number;
  devise: string;
  repartition: BudgetRepartition;
}

export interface BudgetRepartition {
  transport: number;
  hebergement: number;
  activites: number;
  nourriture: number;
}

export interface Periode {
  debut: string;
  fin: string;
}

export interface PlanEpargne {
  montant_mensuel: number;
  duree_mois: number;
}

export interface Progression {
  montant_actuel: number;
  pourcentage: number;
  mois_restants: number;
  en_avance: boolean;
  retard_jours: number;
}

export type GoalStatus = 'active' | 'completed' | 'paused' | 'cancelled';

export interface CreateGoalRequest {
  titre: string;
  destination: Destination;
  budget: Budget;
  periode: Periode;
  plan_epargne: PlanEpargne;
}

export interface UpdateGoalRequest extends Partial<CreateGoalRequest> {
  status?: GoalStatus;
}