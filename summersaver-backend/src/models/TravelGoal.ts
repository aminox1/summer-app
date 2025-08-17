import mongoose, { Document, Schema, Types } from 'mongoose';

// Interface pour la destination
interface IDestination {
  pays: string;
  ville?: string;
  region?: string;
  type: 'plage' | 'montagne' | 'ville' | 'aventure' | 'culturel' | 'autre';
}

// Interface pour la répartition du budget
interface IBudgetRepartition {
  transport: number;
  hebergement: number;
  activites: number;
  nourriture: number;
  shopping?: number;
  autres?: number;
}

// Interface pour le budget
interface IBudget {
  target: number;
  devise: string;
  repartition: IBudgetRepartition;
  marge_securite?: number; // pourcentage de marge
}

// Interface pour la période
interface IPeriode {
  debut: Date;
  fin: Date;
  flexible: boolean;
}

// Interface pour le plan d'épargne
interface IPlanEpargne {
  montant_mensuel: number;
  duree_mois: number;
  date_debut: Date;
  date_fin_prevue: Date;
}

// Interface principale pour TravelGoal
export interface ITravelGoal extends Document {
  user_id: Types.ObjectId;
  titre: string;
  destination: IDestination;
  budget: IBudget;
  periode: IPeriode;
  plan_epargne: IPlanEpargne;
  status: 'draft' | 'active' | 'completed' | 'cancelled' | 'paused';
  progression: {
    total_epargne: number;
    pourcentage: number;
    derniere_mise_a_jour: Date;
  };
  notes?: string;
  created_at: Date;
  updated_at: Date;
  
  // Méthodes
  calculerEpargneMensuelle(): number;
  updateProgression(nouveauMontant: number): Promise<ITravelGoal>;
  isObjectifAtteint(): boolean;
}

// Schéma MongoDB
const TravelGoalSchema = new Schema<ITravelGoal>({
  user_id: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'ID utilisateur requis']
  },
  
  titre: {
    type: String,
    required: [true, 'Titre requis'],
    trim: true,
    minlength: [3, 'Le titre doit contenir au moins 3 caractères'],
    maxlength: [100, 'Le titre ne peut pas dépasser 100 caractères']
  },
  
  destination: {
    pays: {
      type: String,
      required: [true, 'Pays requis'],
      trim: true
    },
    ville: {
      type: String,
      trim: true
    },
    region: {
      type: String,
      trim: true
    },
    type: {
      type: String,
      required: true,
      enum: ['plage', 'montagne', 'ville', 'aventure', 'culturel', 'autre'],
      default: 'autre'
    }
  },
  
  budget: {
    target: {
      type: Number,
      required: [true, 'Budget cible requis'],
      min: [50, 'Le budget minimum est de 50']
    },
    devise: {
      type: String,
      required: true,
      default: 'EUR',
      enum: ['EUR', 'USD', 'GBP', 'CHF', 'CAD', 'MAD'],
      uppercase: true
    },
    repartition: {
      transport: {
        type: Number,
        required: true,
        min: [0, 'Le montant transport ne peut pas être négatif']
      },
      hebergement: {
        type: Number,
        required: true,
        min: [0, 'Le montant hébergement ne peut pas être négatif']
      },
      activites: {
        type: Number,
        required: true,
        min: [0, 'Le montant activités ne peut pas être négatif']
      },
      nourriture: {
        type: Number,
        required: true,
        min: [0, 'Le montant nourriture ne peut pas être négatif']
      },
      shopping: {
        type: Number,
        default: 0,
        min: [0, 'Le montant shopping ne peut pas être négatif']
      },
      autres: {
        type: Number,
        default: 0,
        min: [0, 'Le montant autres ne peut pas être négatif']
      }
    },
    marge_securite: {
      type: Number,
      default: 10,
      min: [0, 'La marge de sécurité ne peut pas être négative'],
      max: [50, 'La marge de sécurité ne peut pas dépasser 50%']
    }
  },
  
  periode: {
    debut: {
      type: Date,
      required: [true, 'Date de début requise']
    },
    fin: {
      type: Date,
      required: [true, 'Date de fin requise']
    },
    flexible: {
      type: Boolean,
      default: false
    }
  },
  
  plan_epargne: {
    montant_mensuel: {
      type: Number,
      required: [true, 'Montant mensuel requis'],
      min: [1, 'Le montant mensuel minimum est de 1']
    },
    duree_mois: {
      type: Number,
      required: [true, 'Durée en mois requise'],
      min: [1, 'La durée minimum est de 1 mois']
    },
    date_debut: {
      type: Date,
      required: [true, 'Date de début d\'épargne requise']
    },
    date_fin_prevue: {
      type: Date,
      required: [true, 'Date de fin prévue requise']
    }
  },
  
  status: {
    type: String,
    enum: ['draft', 'active', 'completed', 'cancelled', 'paused'],
    default: 'draft'
  },
  
  progression: {
    total_epargne: {
      type: Number,
      default: 0,
      min: [0, 'L\'épargne totale ne peut pas être négative']
    },
    pourcentage: {
      type: Number,
      default: 0,
      min: [0, 'Le pourcentage ne peut pas être négatif'],
      max: [200, 'Le pourcentage ne peut pas dépasser 200%']
    },
    derniere_mise_a_jour: {
      type: Date,
      default: Date.now
    }
  },
  
  notes: {
    type: String,
    maxlength: [500, 'Les notes ne peuvent pas dépasser 500 caractères']
  }
  
}, {
  timestamps: {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
});

// Index pour optimiser les recherches
TravelGoalSchema.index({ user_id: 1, status: 1 });
TravelGoalSchema.index({ created_at: -1 });
TravelGoalSchema.index({ 'periode.debut': 1 });

// Validation personnalisée pour vérifier que la date de fin est après la date de début
TravelGoalSchema.pre<ITravelGoal>('save', function(next) {
  if (this.periode.fin <= this.periode.debut) {
    return next(new Error('La date de fin doit être après la date de début'));
  }
  next();
});

// Validation pour vérifier que la répartition du budget correspond au budget total
TravelGoalSchema.pre<ITravelGoal>('save', function(next) {
  const repartition = this.budget.repartition;
  const total = repartition.transport + repartition.hebergement + 
                repartition.activites + repartition.nourriture + 
                (repartition.shopping || 0) + (repartition.autres || 0);
                
  const marge = this.budget.marge_securite || 0;
  const budgetAvecMarge = this.budget.target * (1 + marge / 100);
  
  if (Math.abs(total - this.budget.target) > 1) { // Tolérance d'1 unité pour les arrondis
    return next(new Error('La répartition du budget ne correspond pas au budget total'));
  }
  
  next();
});

// Méthode pour calculer l'épargne mensuelle nécessaire
TravelGoalSchema.methods.calculerEpargneMensuelle = function(): number {
  const moisRestants = this.plan_epargne.duree_mois;
  const montantRestant = this.budget.target - this.progression.total_epargne;
  
  if (moisRestants <= 0) return 0;
  
  return Math.ceil(montantRestant / moisRestants);
};

// Méthode pour mettre à jour la progression
TravelGoalSchema.methods.updateProgression = async function(nouveauMontant: number): Promise<ITravelGoal> {
  this.progression.total_epargne = nouveauMontant;
  this.progression.pourcentage = Math.round((nouveauMontant / this.budget.target) * 100);
  this.progression.derniere_mise_a_jour = new Date();
  
  // Changer le statut si l'objectif est atteint
  if (this.progression.pourcentage >= 100 && this.status === 'active') {
    this.status = 'completed';
  }
  
  return this.save();
};

// Méthode pour vérifier si l'objectif est atteint
TravelGoalSchema.methods.isObjectifAtteint = function(): boolean {
  return this.progression.total_epargne >= this.budget.target;
};

export default mongoose.model<ITravelGoal>('TravelGoal', TravelGoalSchema);