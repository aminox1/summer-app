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
const SavingsTrackingSchema = new mongoose_1.Schema({
    user_id: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'ID utilisateur requis']
    },
    goal_id: {
        type: mongoose_1.Schema.Types.ObjectId,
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
        required: [true, 'Label période requis'],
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
SavingsTrackingSchema.index({ user_id: 1, goal_id: 1, periode_label: 1 }, { unique: true });
SavingsTrackingSchema.index({ goal_id: 1, annee: 1, mois: 1 });
SavingsTrackingSchema.index({ user_id: 1, annee: 1, mois: 1 });
SavingsTrackingSchema.index({ statut: 1, annee: 1, mois: 1 });
SavingsTrackingSchema.pre('save', function (next) {
    this.ecart = this.calculerEcart();
    this.updateStatut();
    this.periode_label = `${this.annee}-${this.mois.toString().padStart(2, '0')}`;
    next();
});
SavingsTrackingSchema.methods.calculerEcart = function () {
    return this.epargne.realise - this.epargne.prevu;
};
SavingsTrackingSchema.methods.updateStatut = function () {
    const realise = this.epargne.realise;
    const prevu = this.epargne.prevu;
    if (realise === 0) {
        this.statut = 'en_attente';
    }
    else if (realise >= prevu) {
        this.statut = 'complete';
    }
    else if (realise > 0 && realise < prevu) {
        this.statut = 'partiel';
    }
    else {
        this.statut = 'manque';
    }
};
SavingsTrackingSchema.methods.isRetard = function () {
    const maintenant = new Date();
    const moisCourant = maintenant.getMonth() + 1;
    const anneeCourante = maintenant.getFullYear();
    if (this.annee < anneeCourante ||
        (this.annee === anneeCourante && this.mois < moisCourant)) {
        return this.statut !== 'complete';
    }
    return false;
};
SavingsTrackingSchema.statics.getGoalStatistics = async function (goalId) {
    return await this.aggregate([
        { $match: { goal_id: new mongoose_1.default.Types.ObjectId(goalId) } },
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
SavingsTrackingSchema.statics.getUserMonthlyTrend = async function (userId, months = 6) {
    const dateLimit = new Date();
    dateLimit.setMonth(dateLimit.getMonth() - months);
    return await this.aggregate([
        {
            $match: {
                user_id: new mongoose_1.default.Types.ObjectId(userId),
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
exports.default = mongoose_1.default.model('SavingsTracking', SavingsTrackingSchema);
//# sourceMappingURL=SavingsTracking.js.map