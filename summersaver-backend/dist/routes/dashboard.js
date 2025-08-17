"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const TravelGoal_1 = __importDefault(require("../models/TravelGoal"));
const SavingsTracking_1 = __importDefault(require("../models/SavingsTracking"));
const errorHandler_2 = require("../middleware/errorHandler");
const router = express_1.default.Router();
router.use(auth_1.authenticateToken);
router.get('/overview', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const userId = req.user._id;
    const maintenant = new Date();
    const moisCourant = maintenant.getMonth() + 1;
    const anneeCourante = maintenant.getFullYear();
    const objectifsActifs = await TravelGoal_1.default.find({
        user_id: userId,
        status: 'active'
    }).sort({ 'periode.debut': 1 });
    const statsObjectifs = await TravelGoal_1.default.aggregate([
        { $match: { user_id: userId } },
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 },
                totalBudget: { $sum: '$budget.target' }
            }
        }
    ]);
    const epargneMoisCourant = await SavingsTracking_1.default.aggregate([
        {
            $match: {
                user_id: userId,
                annee: anneeCourante,
                mois: moisCourant
            }
        },
        {
            $group: {
                _id: null,
                total_prevu: { $sum: '$epargne.prevu' },
                total_realise: { $sum: '$epargne.realise' }
            }
        }
    ]);
    const progressionObjectifs = await Promise.all(objectifsActifs.map(async (objectif) => {
        const totalEpargne = await SavingsTracking_1.default.aggregate([
            { $match: { goal_id: objectif._id } },
            { $group: { _id: null, total: { $sum: '$epargne.realise' } } }
        ]);
        const progression = (totalEpargne[0]?.total || 0) / objectif.budget.target * 100;
        const joursRestants = Math.ceil((objectif.periode.debut.getTime() - maintenant.getTime()) / (1000 * 60 * 60 * 24));
        return {
            objectif: {
                id: objectif._id,
                titre: objectif.titre,
                destination: objectif.destination,
                budget_target: objectif.budget.target,
                date_voyage: objectif.periode.debut
            },
            progression: {
                montant_epargne: totalEpargne[0]?.total || 0,
                pourcentage: Math.round(progression * 100) / 100,
                jours_restants: joursRestants,
                statut: progression >= 100 ? 'complete' : joursRestants < 0 ? 'urgent' : 'en_cours'
            }
        };
    }));
    const revenuDisponible = req.user.profile.salaire - req.user.profile.charges_fixes;
    const epargneMaxMensuelle = (revenuDisponible * req.user.profile.pourcentage_epargne_max) / 100;
    const epargneEngagee = epargneMoisCourant[0]?.total_prevu || 0;
    const capaciteRestante = epargneMaxMensuelle - epargneEngagee;
    const alertes = [];
    if (capaciteRestante < 0) {
        alertes.push({
            type: 'warning',
            message: `Vous avez dépassé votre capacité d'épargne de ${Math.abs(capaciteRestante).toFixed(2)}€`,
            action: 'Ajustez vos objectifs ou votre budget'
        });
    }
    const objectifsEnRetard = progressionObjectifs.filter(p => p.progression.statut === 'urgent');
    if (objectifsEnRetard.length > 0) {
        alertes.push({
            type: 'danger',
            message: `${objectifsEnRetard.length} objectif(s) nécessite(nt) une attention urgente`,
            action: 'Vérifiez vos échéances de voyage'
        });
    }
    const epargneStatus = epargneMoisCourant[0];
    if (epargneStatus && epargneStatus.total_realise < epargneStatus.total_prevu) {
        const manquant = epargneStatus.total_prevu - epargneStatus.total_realise;
        alertes.push({
            type: 'info',
            message: `Il vous reste ${manquant.toFixed(2)}€ à épargner ce mois`,
            action: 'Effectuez votre épargne mensuelle'
        });
    }
    res.json({
        success: true,
        data: {
            resume: {
                objectifs_actifs: objectifsActifs.length,
                total_budget_objectifs: objectifsActifs.reduce((sum, obj) => sum + obj.budget.target, 0),
                epargne_mois_courant: epargneStatus?.total_realise || 0,
                epargne_prevue_mois: epargneStatus?.total_prevu || 0,
                capacite_epargne_restante: Math.max(0, capaciteRestante)
            },
            objectifs_progression: progressionObjectifs,
            capacite_financiere: {
                salaire: req.user.profile.salaire,
                charges_fixes: req.user.profile.charges_fixes,
                revenu_disponible: revenuDisponible,
                epargne_max_mensuelle: epargneMaxMensuelle,
                epargne_engagee: epargneEngagee,
                capacite_restante: capaciteRestante,
                taux_utilisation: (epargneEngagee / epargneMaxMensuelle) * 100
            },
            alertes
        }
    });
}));
router.get('/recommendations', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const userId = req.user._id;
    const recommendations = [];
    const revenuDisponible = req.user.profile.salaire - req.user.profile.charges_fixes;
    const epargneMaxMensuelle = (revenuDisponible * req.user.profile.pourcentage_epargne_max) / 100;
    const maintenant = new Date();
    const epargneEngagee = await SavingsTracking_1.default.aggregate([
        {
            $match: {
                user_id: userId,
                annee: maintenant.getFullYear(),
                mois: maintenant.getMonth() + 1
            }
        },
        {
            $group: {
                _id: null,
                total: { $sum: '$epargne.prevu' }
            }
        }
    ]);
    const capaciteUtilisee = (epargneEngagee[0]?.total || 0) / epargneMaxMensuelle * 100;
    if (capaciteUtilisee < 70) {
        recommendations.push({
            type: 'opportunity',
            titre: 'Capacité d\'épargne disponible',
            description: `Vous n'utilisez que ${capaciteUtilisee.toFixed(1)}% de votre capacité d'épargne`,
            action: 'Considérez créer un nouvel objectif voyage',
            priorite: 'medium'
        });
    }
    else if (capaciteUtilisee > 90) {
        recommendations.push({
            type: 'warning',
            titre: 'Capacité d\'épargne saturée',
            description: 'Vous utilisez plus de 90% de votre capacité d\'épargne',
            action: 'Révisez vos objectifs ou augmentez votre pourcentage d\'épargne',
            priorite: 'high'
        });
    }
    res.json({
        success: true,
        data: {
            recommendations: recommendations.sort((a, b) => {
                const priorityOrder = { high: 3, medium: 2, low: 1 };
                return priorityOrder[b.priorite] - priorityOrder[a.priorite];
            }),
            analyse: {
                capacite_epargne: {
                    utilisee: capaciteUtilisee,
                    disponible: 100 - capaciteUtilisee,
                    montant_disponible: epargneMaxMensuelle - (epargneEngagee[0]?.total || 0)
                }
            }
        }
    });
}));
async function calculerCapaciteRestante(userId, user) {
    const revenuDisponible = user.profile.salaire - user.profile.charges_fixes;
    const epargneMaxMensuelle = (revenuDisponible * user.profile.pourcentage_epargne_max) / 100;
    const maintenant = new Date();
    const epargneEngagee = await SavingsTracking_1.default.aggregate([
        {
            $match: {
                user_id: userId,
                annee: maintenant.getFullYear(),
                mois: maintenant.getMonth() + 1
            }
        },
        {
            $group: {
                _id: null,
                total: { $sum: '$epargne.prevu' }
            }
        }
    ]);
    return epargneMaxMensuelle - (epargneEngagee[0]?.total || 0);
}
async function calculerPerformanceGlobale(userId) {
    const performance = await SavingsTracking_1.default.aggregate([
        { $match: { user_id: userId } },
        {
            $group: {
                _id: null,
                total_prevu: { $sum: '$epargne.prevu' },
                total_realise: { $sum: '$epargne.realise' }
            }
        }
    ]);
    if (!performance[0] || performance[0].total_prevu === 0)
        return 1;
    return performance[0].total_realise / performance[0].total_prevu;
}
exports.default = router;
//# sourceMappingURL=dashboard.js.map