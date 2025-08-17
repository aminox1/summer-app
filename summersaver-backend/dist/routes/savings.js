"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const errorHandler_1 = require("../middleware/errorHandler");
const validation_1 = require("../middleware/validation");
const auth_1 = require("../middleware/auth");
const SavingsTracking_1 = __importDefault(require("../models/SavingsTracking"));
const TravelGoal_1 = __importDefault(require("../models/TravelGoal"));
const errorHandler_2 = require("../middleware/errorHandler");
const router = express_1.default.Router();
router.use(auth_1.authenticateToken);
router.get('/', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const { goalId, year, month, status, page = 1, limit = 20 } = req.query;
    const filter = { user_id: req.user._id };
    if (goalId)
        filter.goal_id = goalId;
    if (year)
        filter.annee = parseInt(year);
    if (month)
        filter.mois = parseInt(month);
    if (status)
        filter.statut = status;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    const [savings, total] = await Promise.all([
        SavingsTracking_1.default.find(filter)
            .populate('goal_id', 'titre destination budget')
            .sort({ annee: -1, mois: -1 })
            .skip(skip)
            .limit(limitNum),
        SavingsTracking_1.default.countDocuments(filter)
    ]);
    res.json({
        success: true,
        data: {
            savings,
            pagination: {
                currentPage: pageNum,
                totalPages: Math.ceil(total / limitNum),
                totalItems: total,
                itemsPerPage: limitNum
            }
        }
    });
}));
router.get('/goal/:goalId', (0, validation_1.validateObjectId)('goalId'), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const travelGoal = await TravelGoal_1.default.findOne({
        _id: req.params.goalId,
        user_id: req.user._id
    });
    if (!travelGoal) {
        throw new errorHandler_2.AppError('Objectif de voyage non trouvé', 404);
    }
    const savings = await SavingsTracking_1.default.find({
        goal_id: req.params.goalId
    }).sort({ annee: 1, mois: 1 });
    const stats = {
        total_epargne: savings.reduce((sum, s) => sum + s.epargne.realise, 0),
        total_prevu: savings.reduce((sum, s) => sum + s.epargne.prevu, 0),
        mois_completes: savings.filter(s => s.statut === 'complete').length,
        mois_en_retard: savings.filter(s => s.isRetard()).length,
        progression: Math.round((savings.reduce((sum, s) => sum + s.epargne.realise, 0) / travelGoal.budget.target) * 100)
    };
    res.json({
        success: true,
        data: {
            travelGoal: {
                id: travelGoal._id,
                titre: travelGoal.titre,
                budget_target: travelGoal.budget.target,
                status: travelGoal.status
            },
            savings,
            statistics: stats
        }
    });
}));
router.put('/:id', (0, validation_1.validateObjectId)(), (0, validation_1.validate)(validation_1.savingsUpdateValidation), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const { montant, date_versement, methode_paiement, notes } = req.body;
    const savings = await SavingsTracking_1.default.findOne({
        _id: req.params.id,
        user_id: req.user._id
    });
    if (!savings) {
        throw new errorHandler_2.AppError('Épargne non trouvée', 404);
    }
    savings.epargne.realise = montant;
    if (date_versement)
        savings.epargne.date_versement = date_versement;
    if (methode_paiement)
        savings.epargne.methode_paiement = methode_paiement;
    if (notes !== undefined)
        savings.notes = notes;
    await savings.save();
    const totalEpargne = await SavingsTracking_1.default.aggregate([
        { $match: { goal_id: savings.goal_id } },
        { $group: { _id: null, total: { $sum: '$epargne.realise' } } }
    ]);
    const travelGoal = await TravelGoal_1.default.findById(savings.goal_id);
    if (travelGoal) {
        await travelGoal.updateProgression(totalEpargne[0]?.total || 0);
    }
    res.json({
        success: true,
        message: 'Épargne mise à jour avec succès',
        data: {
            savings
        }
    });
}));
router.post('/goal/:goalId/add', (0, validation_1.validateObjectId)('goalId'), (0, validation_1.validate)(validation_1.savingsUpdateValidation), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const { montant, date_versement, methode_paiement, notes } = req.body;
    const travelGoal = await TravelGoal_1.default.findOne({
        _id: req.params.goalId,
        user_id: req.user._id
    });
    if (!travelGoal) {
        throw new errorHandler_2.AppError('Objectif de voyage non trouvé', 404);
    }
    if (travelGoal.status !== 'active') {
        throw new errorHandler_2.AppError('Impossible d\'ajouter une épargne à un objectif inactif', 400);
    }
    const maintenant = new Date();
    const periodeLabel = `${maintenant.getFullYear()}-${(maintenant.getMonth() + 1).toString().padStart(2, '0')}`;
    let savings = await SavingsTracking_1.default.findOne({
        goal_id: req.params.goalId,
        user_id: req.user._id,
        periode_label: periodeLabel
    });
    if (savings) {
        savings.epargne.realise += montant;
        if (date_versement)
            savings.epargne.date_versement = date_versement;
        if (methode_paiement)
            savings.epargne.methode_paiement = methode_paiement;
        if (notes)
            savings.notes = (savings.notes || '') + '; ' + notes;
    }
    else {
        savings = new SavingsTracking_1.default({
            user_id: req.user._id,
            goal_id: req.params.goalId,
            annee: maintenant.getFullYear(),
            mois: maintenant.getMonth() + 1,
            epargne: {
                prevu: 0,
                realise: montant,
                date_versement: date_versement,
                methode_paiement: methode_paiement || 'autre'
            },
            notes: notes
        });
    }
    await savings.save();
    const totalEpargne = await SavingsTracking_1.default.aggregate([
        { $match: { goal_id: travelGoal._id } },
        { $group: { _id: null, total: { $sum: '$epargne.realise' } } }
    ]);
    await travelGoal.updateProgression(totalEpargne[0]?.total || 0);
    res.status(201).json({
        success: true,
        message: 'Épargne ajoutée avec succès',
        data: {
            savings,
            nouvelle_progression: {
                total_epargne: totalEpargne[0]?.total || 0,
                pourcentage: Math.round(((totalEpargne[0]?.total || 0) / travelGoal.budget.target) * 100)
            }
        }
    });
}));
router.get('/monthly-summary', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const { year = new Date().getFullYear() } = req.query;
    const targetYear = parseInt(year);
    const monthlySummary = await SavingsTracking_1.default.aggregate([
        {
            $match: {
                user_id: req.user._id,
                annee: targetYear
            }
        },
        {
            $group: {
                _id: '$mois',
                total_prevu: { $sum: '$epargne.prevu' },
                total_realise: { $sum: '$epargne.realise' },
                objectifs_actifs: { $addToSet: '$goal_id' },
                statuts: { $push: '$statut' }
            }
        },
        {
            $addFields: {
                ecart: { $subtract: ['$total_realise', '$total_prevu'] },
                nombre_objectifs: { $size: '$objectifs_actifs' },
                mois_reussi: { $gte: ['$total_realise', '$total_prevu'] }
            }
        },
        {
            $sort: { _id: 1 }
        }
    ]);
    const months = Array.from({ length: 12 }, (_, i) => {
        const existingMonth = monthlySummary.find(m => m._id === i + 1);
        return existingMonth || {
            _id: i + 1,
            total_prevu: 0,
            total_realise: 0,
            ecart: 0,
            nombre_objectifs: 0,
            mois_reussi: true
        };
    });
    const yearlyStats = {
        total_epargne_annee: months.reduce((sum, m) => sum + m.total_realise, 0),
        total_prevu_annee: months.reduce((sum, m) => sum + m.total_prevu, 0),
        mois_reussis: months.filter(m => m.mois_reussi).length,
        meilleur_mois: months.reduce((max, m) => m.total_realise > max.total_realise ? m : max),
        moyenne_mensuelle: months.reduce((sum, m) => sum + m.total_realise, 0) / 12
    };
    res.json({
        success: true,
        data: {
            annee: targetYear,
            resume_mensuel: months,
            statistiques_annuelles: yearlyStats
        }
    });
}));
router.get('/upcoming', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const maintenant = new Date();
    const prochainsMois = [];
    for (let i = 0; i < 6; i++) {
        const date = new Date(maintenant);
        date.setMonth(date.getMonth() + i);
        prochainsMois.push({
            annee: date.getFullYear(),
            mois: date.getMonth() + 1,
            periode_label: `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`
        });
    }
    const upcomingSavings = await Promise.all(prochainsMois.map(async (periode) => {
        const savings = await SavingsTracking_1.default.find({
            user_id: req.user._id,
            annee: periode.annee,
            mois: periode.mois
        }).populate('goal_id', 'titre destination status');
        const total_prevu = savings.reduce((sum, s) => sum + s.epargne.prevu, 0);
        const total_realise = savings.reduce((sum, s) => sum + s.epargne.realise, 0);
        return {
            ...periode,
            epargnes: savings,
            total_prevu,
            total_realise,
            ecart: total_realise - total_prevu,
            status: total_realise >= total_prevu ? 'on_track' : 'behind'
        };
    }));
    res.json({
        success: true,
        data: {
            prochaines_epargnes: upcomingSavings,
            resume: {
                total_prevu_6_mois: upcomingSavings.reduce((sum, m) => sum + m.total_prevu, 0),
                objectifs_actifs: [...new Set(upcomingSavings.flatMap(m => m.epargnes.map(s => s.goal_id?._id).filter(Boolean)))].length
            }
        }
    });
}));
router.delete('/:id', (0, validation_1.validateObjectId)(), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const savings = await SavingsTracking_1.default.findOne({
        _id: req.params.id,
        user_id: req.user._id
    });
    if (!savings) {
        throw new errorHandler_2.AppError('Épargne non trouvée', 404);
    }
    const ancienMontant = savings.epargne.realise;
    savings.epargne.realise = 0;
    savings.epargne.date_versement = undefined;
    savings.statut = 'en_attente';
    savings.notes = undefined;
    await savings.save();
    const totalEpargne = await SavingsTracking_1.default.aggregate([
        { $match: { goal_id: savings.goal_id } },
        { $group: { _id: null, total: { $sum: '$epargne.realise' } } }
    ]);
    const travelGoal = await TravelGoal_1.default.findById(savings.goal_id);
    if (travelGoal) {
        await travelGoal.updateProgression(totalEpargne[0]?.total || 0);
    }
    res.json({
        success: true,
        message: `Épargne remise à zéro (${ancienMontant}€ supprimés)`,
        data: {
            savings
        }
    });
}));
router.get('/analytics', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
    const tendance = await SavingsTracking_1.default.aggregate([
        {
            $match: {
                user_id: req.user._id,
                created_at: { $gte: twelveMonthsAgo }
            }
        },
        {
            $group: {
                _id: { annee: '$annee', mois: '$mois' },
                total_epargne: { $sum: '$epargne.realise' },
                total_prevu: { $sum: '$epargne.prevu' },
                count: { $sum: 1 }
            }
        },
        {
            $sort: { '_id.annee': 1, '_id.mois': 1 }
        }
    ]);
    res.json({
        success: true,
        data: {
            tendance_12_mois: tendance,
            resume_analytics: {
                meilleur_mois: tendance.reduce((max, curr) => curr.total_epargne > (max?.total_epargne || 0) ? curr : max, null),
                regularite: tendance.length > 0 ?
                    tendance.filter(t => t.total_epargne > 0).length / tendance.length : 0
            }
        }
    });
}));
exports.default = router;
//# sourceMappingURL=savings.js.map