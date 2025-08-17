import mongoose, { Document, Schema, Types } from 'mongoose';

// Interface pour l'épargne mensuelle
interface IEpargneMensuelle {
  prevu: number;
  realise: number;
  date_versement?: Date;
  methode_paiement?: 'virement' | 'especes' | 'carte' | 'autre';
}

// Interface principale pour SavingsTracking
export interface ISavingsTracking extends Document {
  user_id: Types.ObjectId;
  goal_id: Types.ObjectId;
  annee: number;
  mois: number;
  periode_label: string; // Format: "2025-01"
  epargne: IEpargneMensuelle;
  ecart: number; // Différence entre prévu et réalisé
  ecart_cumule: number; // Écart cumulé depuis le début
  total_cumule: number; // Total épargné depuis le début
  pourcentage_objectif: number; // Pourcentage de l'objectif total atteint
  statut: 'en_attente' | 'complete' | 'partiel' | 'manque';
  notes?: string;
  rappel_envoye?: Date;
  created_at: Date;
  updated_at: Date;
  
  // Méthodes
  calculerEcart(): number;
  updateStatut(): void;
  isRetard(): boolean;
}

// Schéma MongoDB
const SavingsTrackingSchema = new Schema<ISavingsTracking>({
  user_id: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'ID utilisateur requis']
  },
  
  goal_id: {
    type: Schema.Types.ObjectId,
    ref: 'TravelGoal',
    required: [true, 'ID objectif requis']
  },
  
  annee: {
    type: Number,
    required: [true, 'Année requise'],
    min: [2020, 'Année minimum: 2020'],
    max: [2030, 'Année maximum: 2030']
  },
  
  mois: {
    type: Number,
    required: [true, 'Mois requis'],
    min: [1, 'Mois minimum: 1'],
    max: [12, 'Mois maximum: 12']
  },
  
  periode_label: {
    type: String,
    match: [/^\d{4}-\d{2}$/, 'Format période invalide (YYYY-MM)']
  },
  
  epargne: {
    prevu: {
      type: Number,
      required: [true, 'Montant prévu requis'],
      min: [0, 'Le montant prévu ne peut pas être négatif']
    },
    realise: {
      type: Number,
      default: 0,
      min: [0, 'Le montant réalisé ne peut pas être négatif']
    },
    date_versement: {
      type: Date
    },
    methode_paiement: {
      type: String,
      enum: ['virement', 'especes', 'carte', 'autre'],
      default: 'virement'
    }
  },
  
  ecart: {
    type: Number,
    default: 0
  },
  
  ecart_cumule: {
    type: Number,
    default: 0
  },
  
  total_cumule: {
    type: Number,
    default: 0,
    min: [0, 'Le total cumulé ne peut pas être négatif']
  },
  
  pourcentage_objectif: {
    type: Number,
    default: 0,
    min: [0, 'Le pourcentage ne peut pas être négatif'],
    max: [200, 'Le pourcentage ne peut pas dépasser 200%']
  },
  
  statut: {
    type: String,
    enum: ['en_attente', 'complete', 'partiel', 'manque'],
    default: 'en_attente'
  },
  
  notes: {
    type: String,
    maxlength: [300, 'Les notes ne peuvent pas dépasser 300 caractères']
  },
  
  rappel_envoye: {
    type: Date
  }
  
}, {
  timestamps: {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
});

// Index composé pour éviter les doublons et optimiser les recherches
SavingsTrackingSchema.index({ user_id: 1, goal_id: 1, periode_label: 1 }, { unique: true });
SavingsTrackingSchema.index({ goal_id: 1, annee: 1, mois: 1 });
SavingsTrackingSchema.index({ user_id: 1, annee: 1, mois: 1 });
SavingsTrackingSchema.index({ statut: 1, annee: 1, mois: 1 });

// Middleware pre-save pour calculer automatiquement certains champs
SavingsTrackingSchema.pre<ISavingsTracking>('save', function(next) {
  // Calculer l'écart
  this.ecart = this.calculerEcart();
  
  // Mettre à jour le statut
  this.updateStatut();
  
  // Générer le label de période
  this.periode_label = `${this.annee}-${this.mois.toString().padStart(2, '0')}`;
  
  next();
});

// Méthode pour calculer l'écart entre prévu et réalisé
SavingsTrackingSchema.methods.calculerEcart = function(): number {
  return this.epargne.realise - this.epargne.prevu;
};

// Méthode pour mettre à jour le statut automatiquement
SavingsTrackingSchema.methods.updateStatut = function(): void {
  const realise = this.epargne.realise;
  const prevu = this.epargne.prevu;
  
  if (realise === 0) {
    this.statut = 'en_attente';
  } else if (realise >= prevu) {
    this.statut = 'complete';
  } else if (realise > 0 && realise < prevu) {
    this.statut = 'partiel';
  } else {
    this.statut = 'manque';
  }
};

// Méthode pour vérifier si l'épargne est en retard
SavingsTrackingSchema.methods.isRetard = function(): boolean {
  const maintenant = new Date();
  const moisCourant = maintenant.getMonth() + 1;
  const anneeCourante = maintenant.getFullYear();
  
  // Si c'est un mois passé et que l'épargne n'est pas complète
  if (this.annee < anneeCourante || 
      (this.annee === anneeCourante && this.mois < moisCourant)) {
    return this.statut !== 'complete';
  }
  
  return false;
};

// Méthode statique pour calculer les statistiques d'un objectif
SavingsTrackingSchema.statics.getGoalStatistics = async function(goalId: string) {
  return await this.aggregate([
    { $match: { goal_id: new mongoose.Types.ObjectId(goalId) } },
    {
      $group: {
        _id: null,
        total_epargne: { $sum: '$epargne.realise' },
        total_prevu: { $sum: '$epargne.prevu' },
        mois_completes: { 
          $sum: { 
            $cond: [{ $eq: ['$statut', 'complete'] }, 1, 0] 
          } 
        },
        mois_en_retard: { 
          $sum: { 
            $cond: [{ $eq: ['$statut', 'manque'] }, 1, 0] 
          } 
        },
        derniere_epargne: { $max: '$epargne.date_versement' }
      }
    }
  ]);
};

// Méthode statique pour obtenir la tendance mensuelle d'un utilisateur
SavingsTrackingSchema.statics.getUserMonthlyTrend = async function(userId: string, months: number = 6) {
  const dateLimit = new Date();
  dateLimit.setMonth(dateLimit.getMonth() - months);
  
  return await this.aggregate([
    {
      $match: {
        user_id: new mongoose.Types.ObjectId(userId),
        created_at: { $gte: dateLimit }
      }
    },
    {
      $group: {
        _id: { annee: '$annee', mois: '$mois' },
        total_epargne: { $sum: '$epargne.realise' },
        total_prevu: { $sum: '$epargne.prevu' },
        performance: {
          $avg: {
            $cond: [
              { $gt: ['$epargne.prevu', 0] },
              { $divide: ['$epargne.realise', '$epargne.prevu'] },
              0
            ]
          }
        }
      }
    },
    {
      $sort: { '_id.annee': 1, '_id.mois': 1 }
    }
  ]);
};

export default mongoose.model<ISavingsTracking>('SavingsTracking', SavingsTrackingSchema);