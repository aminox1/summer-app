"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const errorHandler_1 = require("../middleware/errorHandler");
const validation_1 = require("../middleware/validation");
const auth_1 = require("../middleware/auth");
const TravelGoal_1 = __importDefault(require("../models/TravelGoal"));
const SavingsTracking_1 = __importDefault(require("../models/SavingsTracking"));
const errorHandler_2 = require("../middleware/errorHandler");
const router = express_1.default.Router();
router.use(auth_1.authenticateToken);
const calculerPlanEpargne = (budgetTarget, dureeEnMois, dateDebut) => {
    const montantMensuel = Math.ceil(budgetTarget / dureeEnMois);
    const dateFinPrevue = new Date(dateDebut);
    dateFinPrevue.setMonth(dateFinPrevue.getMonth() + dureeEnMois);
    return {
        montant_mensuel: montantMensuel,
        duree_mois: dureeEnMois,
        date_debut: dateDebut,
        date_fin_prevue: dateFinPrevue
    };
};
const creerSuiviEpargne = async (goalId, userId, planEpargne) => {
    const dateDebut = new Date(planEpargne.date_debut);
    const savingsEntries = [];
    for (let i = 0; i < planEpargne.duree_mois; i++) {
        const moisCourant = new Date(dateDebut);
        moisCourant.setMonth(moisCourant.getMonth() + i);
        const savingsEntry = new SavingsTracking_1.default({
            user_id: userId,
            goal_id: goalId,
            annee: moisCourant.getFullYear(),
            mois: moisCourant.getMonth() + 1,
            epargne: {
                prevu: planEpargne.montant_mensuel,
                realise: 0
            },
            statut: 'en_attente'
        });
        savingsEntries.push(savingsEntry);
    }
    await SavingsTracking_1.default.insertMany(savingsEntries);
};
router.post('/', (0, validation_1.validate)(validation_1.travelGoalValidation), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const { titre, destination, budget, periode, plan_epargne } = req.body;
    const revenus_disponibles = req.user.profile.salaire - req.user.profile.charges_fixes;
    const epargne_max_mensuelle = (revenus_disponibles * req.user.profile.pourcentage_epargne_max) / 100;
    const dateDebut = new Date();
    const planEpargneCalcule = calculerPlanEpargne(budget.target, plan_epargne.duree_mois, dateDebut);
    if (planEpargneCalcule.montant_mensuel > epargne_max_mensuelle) {
        throw new errorHandler_2.AppError(`Montant mensuel trop élevé (${planEpargneCalcule.montant_mensuel}€). Maximum possible: ${Math.floor(epargne_max_mensuelle)}€`, 400);
    }
    const travelGoal = new TravelGoal_1.default({
        user_id: req.user._id,
        titre,
        destination,
        budget,
        periode,
        plan_epargne: planEpargneCalcule,
        status: 'active',
        progression: {
            total_epargne: 0,
            pourcentage: 0,
            derniere_mise_a_jour: new Date()
        }
    });
    await travelGoal.save();
    await creerSuiviEpargne(travelGoal._id.toString(), req.user._id.toString(), planEpargneCalcule);
    res.status(201).json({
        success: true,
        message: 'Objectif de voyage créé avec succès',
        data: {
            travelGoal
        }
    });
}));
router.get('/', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const { status, page = 1, limit = 10 } = req.query;
    const filter = { user_id: req.user._id };
    if (status)
        filter.status = status;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const [travelGoals, total] = await Promise.all([
        TravelGoal_1.default.find(filter)
            .sort({ created_at: -1 })
            .skip(skip)
            .limit(limitNum),
        TravelGoal_1.default.countDocuments(filter)
    ]);
    res.json({
        success: true,
        data: {
            travelGoals,
            pagination: {
                currentPage: pageNum,
                totalPages: Math.ceil(total / limitNum),
                totalItems: total,
                itemsPerPage: limitNum
            }
        }
    });
}));
router.get('/:id', (0, validation_1.validateObjectId)(), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const travelGoal = await TravelGoal_1.default.findOne({
        _id: req.params.id,
        user_id: req.user._id
    });
    if (!travelGoal) {
        throw new errorHandler_2.AppError('Objectif de voyage non trouvé', 404);
    }
    const savingsTracking = await SavingsTracking_1.default.find({
        goal_id: travelGoal._id
    }).sort({ annee: 1, mois: 1 });
    res.json({
        success: true,
        data: {
            travelGoal,
            savingsTracking
        }
    });
}));
router.put('/:id', (0, validation_1.validateObjectId)(), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const travelGoal = await TravelGoal_1.default.findOne({
        _id: req.params.id,
        user_id: req.user._id
    });
    if (!travelGoal) {
        throw new errorHandler_2.AppError('Objectif de voyage non trouvé', 404);
    }
    if (!['draft', 'active', 'paused'].includes(travelGoal.status)) {
        throw new errorHandler_2.AppError('Impossible de modifier un objectif terminé ou annulé', 400);
    }
    const { titre, destination, budget, periode, notes } = req.body;
    if (titre)
        travelGoal.titre = titre;
    if (destination)
        travelGoal.destination = { ...travelGoal.destination, ...destination };
    if (budget)
        travelGoal.budget = { ...travelGoal.budget, ...budget };
    if (periode)
        travelGoal.periode = { ...travelGoal.periode, ...periode };
    if (notes !== undefined)
        travelGoal.notes = notes;
    await travelGoal.save();
    res.json({
        success: true,
        message: 'Objectif de voyage mis à jour',
        data: {
            travelGoal
        }
    });
}));
router.patch('/:id/status', (0, validation_1.validateObjectId)(), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const { status } = req.body;
    if (!['active', 'paused', 'cancelled', 'completed'].includes(status)) {
        throw new errorHandler_2.AppError('Statut invalide', 400);
    }
    const travelGoal = await TravelGoal_1.default.findOne({
        _id: req.params.id,
        user_id: req.user._id
    });
    if (!travelGoal) {
        throw new errorHandler_2.AppError('Objectif de voyage non trouvé', 404);
    }
    travelGoal.status = status;
    await travelGoal.save();
    res.json({
        success: true,
        message: `Statut changé vers: ${status}`,
        data: {
            travelGoal
        }
    });
}));
router.delete('/:id', (0, validation_1.validateObjectId)(), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const travelGoal = await TravelGoal_1.default.findOne({
        _id: req.params.id,
        user_id: req.user._id
    });
    if (!travelGoal) {
        throw new errorHandler_2.AppError('Objectif de voyage non trouvé', 404);
    }
    await Promise.all([
        TravelGoal_1.default.findByIdAndDelete(req.params.id),
        SavingsTracking_1.default.deleteMany({ goal_id: req.params.id })
    ]);
    res.json({
        success: true,
        message: 'Objectif de voyage supprimé avec succès'
    });
}));
router.get('/:id/progress', (0, validation_1.validateObjectId)(), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const travelGoal = await TravelGoal_1.default.findOne({
        _id: req.params.id,
        user_id: req.user._id
    });
    if (!travelGoal) {
        throw new errorHandler_2.AppError('Objectif de voyage non trouvé', 404);
    }
    const progressStats = await SavingsTracking_1.default.aggregate([
        { $match: { goal_id: travelGoal._id } },
        {
            $group: {
                _id: null,
                totalEpargne: { $sum: '$epargne.realise' },
                totalPrevu: { $sum: '$epargne.prevu' },
                moisCompletes: {
                    $sum: {
                        $cond: [{ $eq: ['$statut', 'complete'] }, 1, 0]
                    }
                },
                moisEnRetard: {
                    $sum: {
                        $cond: [{ $eq: ['$statut', 'manque'] }, 1, 0]
                    }
                }
            }
        }
    ]);
    const stats = progressStats[0] || {
        totalEpargne: 0,
        totalPrevu: 0,
        moisCompletes: 0,
        moisEnRetard: 0
    };
    const pourcentageObjectif = (stats.totalEpargne / travelGoal.budget.target) * 100;
    const pourcentagePlan = (stats.totalEpargne / stats.totalPrevu) * 100;
    const montantRestant = travelGoal.budget.target - stats.totalEpargne;
    const progressionMoyenne = stats.totalEpargne / (stats.moisCompletes || 1);
    const moisRestants = Math.ceil(montantRestant / (progressionMoyenne || travelGoal.plan_epargne.montant_mensuel));
    res.json({
        success: true,
        data: {
            travelGoal: {
                id: travelGoal._id,
                titre: travelGoal.titre,
                budget_target: travelGoal.budget.target,
                periode_voyage: travelGoal.periode
            },
            progression: {
                montant_epargne: stats.totalEpargne,
                montant_restant: Math.max(0, montantRestant),
                pourcentage_objectif: Math.round(pourcentageObjectif * 100) / 100,
                pourcentage_plan: Math.round(pourcentagePlan * 100) / 100,
                mois_completes: stats.moisCompletes,
                mois_en_retard: stats.moisEnRetard,
                estimation_fin: {
                    mois_restants: moisRestants,
                    date_estimee: new Date(Date.now() + moisRestants * 30 * 24 * 60 * 60 * 1000)
                }
            }
        }
    });
}));
exports.default = router;
//# sourceMappingURL=travelGoals.js.map