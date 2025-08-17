"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const errorHandler_1 = require("../middleware/errorHandler");
const validation_1 = require("../middleware/validation");
const auth_1 = require("../middleware/auth");
const User_1 = __importDefault(require("../models/User"));
const TravelGoal_1 = __importDefault(require("../models/TravelGoal"));
const SavingsTracking_1 = __importDefault(require("../models/SavingsTracking"));
const errorHandler_2 = require("../middleware/errorHandler");
const router = express_1.default.Router();
router.use(auth_1.authenticateToken);
router.get('/profile', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const publicProfile = req.user.getPublicProfile();
    res.json({
        success: true,
        data: {
            user: publicProfile
        }
    });
}));
router.put('/profile', (0, validation_1.validate)(validation_1.updateProfileValidation), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const { nom, prenom, profile, preferences } = req.body;
    if (profile && profile.charges_fixes && profile.salaire) {
        if (profile.charges_fixes >= profile.salaire) {
            throw new errorHandler_2.AppError('Les charges fixes ne peuvent pas être supérieures ou égales au salaire', 400);
        }
    }
    if (nom)
        req.user.nom = nom;
    if (prenom !== undefined)
        req.user.prenom = prenom;
    if (profile) {
        if (profile.salaire)
            req.user.profile.salaire = profile.salaire;
        if (profile.charges_fixes !== undefined)
            req.user.profile.charges_fixes = profile.charges_fixes;
        if (profile.pourcentage_epargne_max)
            req.user.profile.pourcentage_epargne_max = profile.pourcentage_epargne_max;
    }
    if (preferences) {
        if (preferences.notifications !== undefined)
            req.user.preferences.notifications = preferences.notifications;
        if (preferences.langue)
            req.user.preferences.langue = preferences.langue;
        if (preferences.theme)
            req.user.preferences.theme = preferences.theme;
    }
    await req.user.save();
    const updatedProfile = req.user.getPublicProfile();
    res.json({
        success: true,
        message: 'Profil mis à jour avec succès',
        data: {
            user: updatedProfile
        }
    });
}));
router.get('/stats', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const userId = req.user._id;
    const travelGoalsStats = await TravelGoal_1.default.aggregate([
        { $match: { user_id: userId } },
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 },
                totalBudget: { $sum: '$budget.target' }
            }
        }
    ]);
    const savingsStats = await SavingsTracking_1.default.aggregate([
        { $match: { user_id: userId } },
        {
            $group: {
                _id: null,
                totalEpargne: { $sum: '$epargne.realise' },
                totalPrevu: { $sum: '$epargne.prevu' },
                moyenneEpargneMensuelle: { $avg: '$epargne.realise' },
                moisActifs: { $sum: 1 }
            }
        }
    ]);
    const activeGoals = await TravelGoal_1.default.countDocuments({
        user_id: userId,
        status: 'active'
    });
    const completedGoals = await TravelGoal_1.default.countDocuments({
        user_id: userId,
        status: 'completed'
    });
    const currentYear = new Date().getFullYear();
    const yearlyEpargne = await SavingsTracking_1.default.aggregate([
        {
            $match: {
                user_id: userId,
                annee: currentYear
            }
        },
        {
            $group: {
                _id: null,
                total: { $sum: '$epargne.realise' }
            }
        }
    ]);
    res.json({
        success: true,
        data: {
            travelGoals: {
                active: activeGoals,
                completed: completedGoals,
                total: activeGoals + completedGoals
            },
            savings: {
                totalEpargne: savingsStats[0]?.totalEpargne || 0,
                totalPrevu: savingsStats[0]?.totalPrevu || 0,
                moyenneEpargneMensuelle: Math.round(savingsStats[0]?.moyenneEpargneMensuelle || 0),
                moisActifs: savingsStats[0]?.moisActifs || 0,
                epargneAnnuelle: yearlyEpargne[0]?.total || 0
            },
            profile: {
                salaire: req.user.profile.salaire,
                charges_fixes: req.user.profile.charges_fixes,
                revenus_disponibles: req.user.profile.salaire - req.user.profile.charges_fixes,
                pourcentage_epargne_max: req.user.profile.pourcentage_epargne_max
            }
        }
    });
}));
router.delete('/account', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const userId = req.user._id;
    await Promise.all([
        SavingsTracking_1.default.deleteMany({ user_id: userId }),
        TravelGoal_1.default.deleteMany({ user_id: userId }),
        User_1.default.findByIdAndDelete(userId)
    ]);
    res.json({
        success: true,
        message: 'Compte supprimé avec succès'
    });
}));
router.get('/export', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const userId = req.user._id;
    const [user, travelGoals, savingsData] = await Promise.all([
        User_1.default.findById(userId).select('-hashedPassword'),
        TravelGoal_1.default.find({ user_id: userId }),
        SavingsTracking_1.default.find({ user_id: userId }).sort({ annee: -1, mois: -1 })
    ]);
    const exportData = {
        user: user,
        travelGoals: travelGoals,
        savingsTracking: savingsData,
        exportDate: new Date().toISOString(),
        version: '1.0'
    };
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="summersaver-export-${Date.now()}.json"`);
    res.json({
        success: true,
        data: exportData
    });
}));
exports.default = router;
//# sourceMappingURL=users.js.map