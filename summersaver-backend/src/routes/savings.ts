import express, { Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { validate, savingsUpdateValidation, validateObjectId } from '../middleware/validation';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import SavingsTracking from '../models/SavingsTracking';
import TravelGoal from '../models/TravelGoal';
import { AppError } from '../middleware/errorHandler';

const router = express.Router();

// Toutes les routes nécessitent une authentification
router.use(authenticateToken);

// Interface pour les périodes
interface IPeriode {
  annee: number;
  mois: number;
  periode_label: string;
}

// @route   GET /api/savings
// @desc    Obtenir toutes les épargnes de l'utilisateur
// @access  Private
router.get('/', asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const { goalId, year, month, status, page = 1, limit = 20 } = req.query;
  
  const filter: any = { user_id: req.user._id };
  if (goalId) filter.goal_id = goalId;
  if (year) filter.annee = parseInt(year as string);
  if (month) filter.mois = parseInt(month as string);
  if (status) filter.statut = status;

  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  const [savings, total] = await Promise.all([
    SavingsTracking.find(filter)
      .populate('goal_id', 'titre destination budget')
      .sort({ annee: -1, mois: -1 })
      .skip(skip)
      .limit(limitNum),
    SavingsTracking.countDocuments(filter)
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

// @route   GET /api/savings/goal/:goalId
// @desc    Obtenir toutes les épargnes pour un objectif spécifique
// @access  Private
router.get('/goal/:goalId', validateObjectId('goalId'), asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  // Vérifier que l'objectif appartient à l'utilisateur
  const travelGoal = await TravelGoal.findOne({
    _id: req.params.goalId,
    user_id: req.user._id
  });

  if (!travelGoal) {
    throw new AppError('Objectif de voyage non trouvé', 404);
  }

  const savings = await SavingsTracking.find({
    goal_id: req.params.goalId
  }).sort({ annee: 1, mois: 1 });

  // Calculer les statistiques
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

// @route   PUT /api/savings/:id
// @desc    Mettre à jour une épargne mensuelle
// @access  Private
router.put('/:id', validateObjectId(), validate(savingsUpdateValidation), asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const { montant, date_versement, methode_paiement, notes } = req.body;

  const savings = await SavingsTracking.findOne({
    _id: req.params.id,
    user_id: req.user._id
  });

  if (!savings) {
    throw new AppError('Épargne non trouvée', 404);
  }

  // Mettre à jour les champs
  savings.epargne.realise = montant;
  if (date_versement) savings.epargne.date_versement = date_versement;
  if (methode_paiement) savings.epargne.methode_paiement = methode_paiement;
  if (notes !== undefined) savings.notes = notes;

  await savings.save();

  // Mettre à jour la progression de l'objectif de voyage
  const totalEpargne = await SavingsTracking.aggregate([
    { $match: { goal_id: savings.goal_id } },
    { $group: { _id: null, total: { $sum: '$epargne.realise' } } }
  ]);

  const travelGoal = await TravelGoal.findById(savings.goal_id);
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

// @route   POST /api/savings/goal/:goalId/add
// @desc    Ajouter une épargne ponctuelle à un objectif
// @access  Private
router.post('/goal/:goalId/add', validateObjectId('goalId'), validate(savingsUpdateValidation), asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const { montant, date_versement, methode_paiement, notes } = req.body;

  // Vérifier que l'objectif appartient à l'utilisateur
  const travelGoal = await TravelGoal.findOne({
    _id: req.params.goalId,
    user_id: req.user._id
  });

  if (!travelGoal) {
    throw new AppError('Objectif de voyage non trouvé', 404);
  }

  if (travelGoal.status !== 'active') {
    throw new AppError('Impossible d\'ajouter une épargne à un objectif inactif', 400);
  }

  const maintenant = new Date();
  const periodeLabel = `${maintenant.getFullYear()}-${(maintenant.getMonth() + 1).toString().padStart(2, '0')}`;

  // Chercher l'entrée d'épargne du mois courant
  let savings = await SavingsTracking.findOne({
    goal_id: req.params.goalId,
    user_id: req.user._id,
    periode_label: periodeLabel
  });

  if (savings) {
    // Ajouter au montant existant
    savings.epargne.realise += montant;
    if (date_versement) savings.epargne.date_versement = date_versement;
    if (methode_paiement) savings.epargne.methode_paiement = methode_paiement;
    if (notes) savings.notes = (savings.notes || '') + '; ' + notes;
  } else {
    // Créer une nouvelle entrée pour ce mois
    savings = new SavingsTracking({
      user_id: req.user._id,
      goal_id: req.params.goalId,
      annee: maintenant.getFullYear(),
      mois: maintenant.getMonth() + 1,
      epargne: {
        prevu: 0, // Épargne ponctuelle, pas de montant prévu
        realise: montant,
        date_versement: date_versement,
        methode_paiement: methode_paiement || 'autre'
      },
      notes: notes
    });
  }

  await savings.save();

  // Mettre à jour la progression de l'objectif
  const totalEpargne = await SavingsTracking.aggregate([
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

// @route   GET /api/savings/monthly-summary
// @desc    Résumé mensuel des épargnes de l'utilisateur
// @access  Private
router.get('/monthly-summary', asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const { year = new Date().getFullYear() } = req.query;
  const targetYear = parseInt(year as string);

  const monthlySummary = await SavingsTracking.aggregate([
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

  // Compléter avec les mois manquants - CORRECTION DU TYPE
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

  // Statistiques annuelles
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

// @route   GET /api/savings/upcoming
// @desc    Épargnes à venir dans les prochains mois
// @access  Private
router.get('/upcoming', asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const maintenant = new Date();
  const prochainsMois: IPeriode[] = []; // TYPE EXPLICITE

  // Générer les 6 prochains mois
  for (let i = 0; i < 6; i++) {
    const date = new Date(maintenant);
    date.setMonth(date.getMonth() + i);
    prochainsMois.push({
      annee: date.getFullYear(),
      mois: date.getMonth() + 1,
      periode_label: `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`
    });
  }

  const upcomingSavings = await Promise.all(
    prochainsMois.map(async periode => {
      const savings = await SavingsTracking.find({
        user_id: req.user!._id, // ASSERTION NON-NULL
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
    })
  );

  res.json({
    success: true,
    data: {
      prochaines_epargnes: upcomingSavings,
      resume: {
        total_prevu_6_mois: upcomingSavings.reduce((sum, m) => sum + m.total_prevu, 0),
        objectifs_actifs: [...new Set(
          upcomingSavings.flatMap(m => 
            m.epargnes.map(s => s.goal_id?._id).filter(Boolean)
          )
        )].length
      }
    }
  });
}));

// @route   DELETE /api/savings/:id
// @desc    Supprimer une entrée d'épargne (remettre à 0)
// @access  Private
router.delete('/:id', validateObjectId(), asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const savings = await SavingsTracking.findOne({
    _id: req.params.id,
    user_id: req.user._id
  });

  if (!savings) {
    throw new AppError('Épargne non trouvée', 404);
  }

  // Remettre à zéro au lieu de supprimer
  const ancienMontant = savings.epargne.realise;
  savings.epargne.realise = 0;
  savings.epargne.date_versement = undefined;
  savings.statut = 'en_attente';
  savings.notes = undefined;

  await savings.save();

  // Mettre à jour la progression de l'objectif
  const totalEpargne = await SavingsTracking.aggregate([
    { $match: { goal_id: savings.goal_id } },
    { $group: { _id: null, total: { $sum: '$epargne.realise' } } }
  ]);

  const travelGoal = await TravelGoal.findById(savings.goal_id);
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

// @route   GET /api/savings/analytics
// @desc    Analyses et tendances des épargnes
// @access  Private
router.get('/analytics', asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  // Tendance des 12 derniers mois
  const twelveMonthsAgo = new Date();
  twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

  const tendance = await SavingsTracking.aggregate([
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
        meilleur_mois: tendance.reduce((max, curr) => 
          curr.total_epargne > (max?.total_epargne || 0) ? curr : max, null),
        regularite: tendance.length > 0 ? 
          tendance.filter(t => t.total_epargne > 0).length / tendance.length : 0
      }
    }
  });
}));

export default router;