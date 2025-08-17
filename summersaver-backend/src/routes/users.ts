import express, { Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { validate, updateProfileValidation, validateObjectId } from '../middleware/validation';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import User from '../models/User';
import TravelGoal from '../models/TravelGoal';
import SavingsTracking from '../models/SavingsTracking';
import { AppError } from '../middleware/errorHandler';

const router = express.Router();

// Toutes les routes nécessitent une authentification
router.use(authenticateToken);

// @route   GET /api/users/profile
// @desc    Obtenir le profil complet de l'utilisateur
// @access  Private
router.get('/profile', asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const publicProfile = req.user.getPublicProfile();

  res.json({
    success: true,
    data: {
      user: publicProfile
    }
  });
}));

// @route   PUT /api/users/profile
// @desc    Mettre à jour le profil utilisateur
// @access  Private
router.put('/profile', validate(updateProfileValidation), asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const { nom, prenom, profile, preferences } = req.body;

  // Validation métier si le profil financier est modifié
  if (profile && profile.charges_fixes && profile.salaire) {
    if (profile.charges_fixes >= profile.salaire) {
      throw new AppError('Les charges fixes ne peuvent pas être supérieures ou égales au salaire', 400);
    }
  }

  // Mise à jour des champs modifiés
  if (nom) req.user.nom = nom;
  if (prenom !== undefined) req.user.prenom = prenom;
  
  if (profile) {
    if (profile.salaire) req.user.profile.salaire = profile.salaire;
    if (profile.charges_fixes !== undefined) req.user.profile.charges_fixes = profile.charges_fixes;
    if (profile.pourcentage_epargne_max) req.user.profile.pourcentage_epargne_max = profile.pourcentage_epargne_max;
  }
  
  if (preferences) {
    if (preferences.notifications !== undefined) req.user.preferences.notifications = preferences.notifications;
    if (preferences.langue) req.user.preferences.langue = preferences.langue;
    if (preferences.theme) req.user.preferences.theme = preferences.theme;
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

// @route   GET /api/users/stats
// @desc    Obtenir les statistiques de l'utilisateur
// @access  Private
router.get('/stats', asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const userId = req.user._id;

  // Statistiques des objectifs de voyage
  const travelGoalsStats = await TravelGoal.aggregate([
    { $match: { user_id: userId } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalBudget: { $sum: '$budget.target' }
      }
    }
  ]);

  // Statistiques d'épargne globale
  const savingsStats = await SavingsTracking.aggregate([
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

  // Objectifs actifs
  const activeGoals = await TravelGoal.countDocuments({ 
    user_id: userId, 
    status: 'active' 
  });

  // Objectifs complétés
  const completedGoals = await TravelGoal.countDocuments({ 
    user_id: userId, 
    status: 'completed' 
  });

  // Épargne totale de l'année en cours
  const currentYear = new Date().getFullYear();
  const yearlyEpargne = await SavingsTracking.aggregate([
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

// @route   DELETE /api/users/account
// @desc    Supprimer le compte utilisateur
// @access  Private
router.delete('/account', asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const userId = req.user._id;

  // Supprimer toutes les données associées
  await Promise.all([
    SavingsTracking.deleteMany({ user_id: userId }),
    TravelGoal.deleteMany({ user_id: userId }),
    User.findByIdAndDelete(userId)
  ]);

  res.json({
    success: true,
    message: 'Compte supprimé avec succès'
  });
}));

// @route   GET /api/users/export
// @desc    Exporter toutes les données de l'utilisateur
// @access  Private
router.get('/export', asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const userId = req.user._id;

  // Récupérer toutes les données
  const [user, travelGoals, savingsData] = await Promise.all([
    User.findById(userId).select('-hashedPassword'),
    TravelGoal.find({ user_id: userId }),
    SavingsTracking.find({ user_id: userId }).sort({ annee: -1, mois: -1 })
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

export default router;