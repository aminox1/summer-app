"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
const TravelGoalSchema = new mongoose_1.Schema({
    user_id: {
        type: mongoose_1.Schema.Types.ObjectId,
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
TravelGoalSchema.index({ user_id: 1, status: 1 });
TravelGoalSchema.index({ created_at: -1 });
TravelGoalSchema.index({ 'periode.debut': 1 });
TravelGoalSchema.pre('save', function (next) {
    if (this.periode.fin <= this.periode.debut) {
        return next(new Error('La date de fin doit être après la date de début'));
    }
    next();
});
TravelGoalSchema.pre('save', function (next) {
    const repartition = this.budget.repartition;
    const total = repartition.transport + repartition.hebergement +
        repartition.activites + repartition.nourriture +
        (repartition.shopping || 0) + (repartition.autres || 0);
    const marge = this.budget.marge_securite || 0;
    const budgetAvecMarge = this.budget.target * (1 + marge / 100);
    if (Math.abs(total - this.budget.target) > 1) {
        return next(new Error('La répartition du budget ne correspond pas au budget total'));
    }
    next();
});
TravelGoalSchema.methods.calculerEpargneMensuelle = function () {
    const moisRestants = this.plan_epargne.duree_mois;
    const montantRestant = this.budget.target - this.progression.total_epargne;
    if (moisRestants <= 0)
        return 0;
    return Math.ceil(montantRestant / moisRestants);
};
TravelGoalSchema.methods.updateProgression = async function (nouveauMontant) {
    this.progression.total_epargne = nouveauMontant;
    this.progression.pourcentage = Math.round((nouveauMontant / this.budget.target) * 100);
    this.progression.derniere_mise_a_jour = new Date();
    if (this.progression.pourcentage >= 100 && this.status === 'active') {
        this.status = 'completed';
    }
    return this.save();
};
TravelGoalSchema.methods.isObjectifAtteint = function () {
    return this.progression.total_epargne >= this.budget.target;
};
exports.default = mongoose_1.default.model('TravelGoal', TravelGoalSchema);
//# sourceMappingURL=TravelGoal.js.map