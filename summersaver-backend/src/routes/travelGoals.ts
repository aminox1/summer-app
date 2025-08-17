import express, { Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { validate, travelGoalValidation, validateObjectId } from '../middleware/validation';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import TravelGoal from '../models/TravelGoal';
import SavingsTracking from '../models/SavingsTracking';
import User from '../models/User';
import { AppError } from '../middleware/errorHandler';

const router = express.Router();

// Toutes les routes nécessitent une authentification
router.use(authenticateToken);

// Fonction utilitaire pour calculer le plan d'épargne
const calculerPlanEpargne = (budgetTarget: number, dureeEnMois: number, dateDebut: Date) => {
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

// Fonction pour créer les entrées de suivi d'épargne - VERSION CORRIGÉE
const creerSuiviEpargne = async (goalId: string, userId: string, planEpargne: any) => {
  const dateDebut = new Date(planEpargne.date_debut);
  const savingsEntries: any[] = [];

  for (let i = 0; i < planEpargne.duree_mois; i++) {
    const moisCourant = new Date(dateDebut);
    moisCourant.setMonth(moisCourant.getMonth() + i);
    
    const annee = moisCourant.getFullYear();
    const mois = moisCourant.getMonth() + 1;
    const periodeLabel = `${annee}-${mois.toString().padStart(2, '0')}`;
    
    // CRÉER DIRECTEMENT L'OBJET avec periode_label défini
    const savingsEntry = {
      user_id: userId,
      goal_id: goalId,
      annee: annee,
      mois: mois,
      periode_label: periodeLabel, // DÉFINI EXPLICITEMENT
      epargne: {
        prevu: planEpargne.montant_mensuel,
        realise: 0,
        methode_paiement: 'virement'
      },
      ecart: 0,
      ecart_cumule: 0,
      total_cumule: 0,
      pourcentage_objectif: 0,
      statut: 'en_attente'
    };
    
    savingsEntries.push(savingsEntry);
  }

  // Insérer directement les objets
  await SavingsTracking.insertMany(savingsEntries);
};

// @route   POST /api/travel-goals
// @desc    Créer un nouvel objectif de voyage
// @access  Private
router.post('/', validate(travelGoalValidation), asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const { titre, destination, budget, periode, plan_epargne } = req.body;

  // Vérifier la capacité d'épargne de l'utilisateur
  const revenus_disponibles = req.user.profile.salaire - req.user.profile.charges_fixes;
  const epargne_max_mensuelle = (revenus_disponibles * req.user.profile.pourcentage_epargne_max) / 100;

  // Calculer le plan d'épargne automatiquement
  const dateDebut = new Date();
  const planEpargneCalcule = calculerPlanEpargne(budget.target, plan_epargne.duree_mois, dateDebut);

  if (planEpargneCalcule.montant_mensuel > epargne_max_mensuelle) {
    throw new AppError(
      `Montant mensuel trop élevé (${planEpargneCalcule.montant_mensuel}€). Maximum possible: ${Math.floor(epargne_max_mensuelle)}€`, 
      400
    );
  }

  // Créer l'objectif de voyage
  const travelGoal = new TravelGoal({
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

  // Créer les entrées de suivi d'épargne mensuelle - AVEC LA FONCTION CORRIGÉE
  await creerSuiviEpargne(
    (travelGoal._id as any).toString(), 
    req.user._id.toString(), 
    planEpargneCalcule
  );

  res.status(201).json({
    success: true,
    message: 'Objectif de voyage créé avec succès',
    data: {
      travelGoal
    }
  });
}));

// @route   GET /api/travel-goals
// @desc    Obtenir tous les objectifs de voyage de l'utilisateur
// @access  Private
router.get('/', asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const { status, page = 1, limit = 10 } = req.query;
  
  const filter: any = { user_id: req.user._id };
  if (status) filter.status = status;

  const pageNum = parseInt(page as string);
  const limitNum = parseInt(limit as string);
  const skip = (pageNum - 1) * limitNum;

  const [travelGoals, total] = await Promise.all([
    TravelGoal.find(filter)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limitNum),
    TravelGoal.countDocuments(filter)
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

// @route   GET /api/travel-goals/:id
// @desc    Obtenir un objectif de voyage spécifique
// @access  Private
router.get('/:id', validateObjectId(), asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const travelGoal = await TravelGoal.findOne({
    _id: req.params.id,
    user_id: req.user._id
  });

  if (!travelGoal) {
    throw new AppError('Objectif de voyage non trouvé', 404);
  }

  // Récupérer le suivi d'épargne associé
  const savingsTracking = await SavingsTracking.find({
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

// @route   PUT /api/travel-goals/:id
// @desc    Mettre à jour un objectif de voyage
// @access  Private
router.put('/:id', validateObjectId(), asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const travelGoal = await TravelGoal.findOne({
    _id: req.params.id,
    user_id: req.user._id
  });

  if (!travelGoal) {
    throw new AppError('Objectif de voyage non trouvé', 404);
  }

  // Ne permettre la modification que si le statut est 'draft' ou 'active'
  if (!['draft', 'active', 'paused'].includes(travelGoal.status)) {
    throw new AppError('Impossible de modifier un objectif terminé ou annulé', 400);
  }

  const { titre, destination, budget, periode, notes } = req.body;

  // Mise à jour des champs modifiables
  if (titre) travelGoal.titre = titre;
  if (destination) travelGoal.destination = { ...travelGoal.destination, ...destination };
  if (budget) travelGoal.budget = { ...travelGoal.budget, ...budget };
  if (periode) travelGoal.periode = { ...travelGoal.periode, ...periode };
  if (notes !== undefined) travelGoal.notes = notes;

  await travelGoal.save();

  res.json({
    success: true,
    message: 'Objectif de voyage mis à jour',
    data: {
      travelGoal
    }
  });
}));

// @route   PATCH /api/travel-goals/:id/status
// @desc    Changer le statut d'un objectif de voyage
// @access  Private
router.patch('/:id/status', validateObjectId(), asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const { status } = req.body;
  
  if (!['active', 'paused', 'cancelled', 'completed'].includes(status)) {
    throw new AppError('Statut invalide', 400);
  }

  const travelGoal = await TravelGoal.findOne({
    _id: req.params.id,
    user_id: req.user._id
  });

  if (!travelGoal) {
    throw new AppError('Objectif de voyage non trouvé', 404);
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

// @route   DELETE /api/travel-goals/:id
// @desc    Supprimer un objectif de voyage
// @access  Private
router.delete('/:id', validateObjectId(), asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const travelGoal = await TravelGoal.findOne({
    _id: req.params.id,
    user_id: req.user._id
  });

  if (!travelGoal) {
    throw new AppError('Objectif de voyage non trouvé', 404);
  }

  // Supprimer l'objectif et tous les suivis d'épargne associés
  await Promise.all([
    TravelGoal.findByIdAndDelete(req.params.id),
    SavingsTracking.deleteMany({ goal_id: req.params.id })
  ]);

  res.json({
    success: true,
    message: 'Objectif de voyage supprimé avec succès'
  });
}));

// @route   GET /api/travel-goals/:id/progress
// @desc    Obtenir la progression détaillée d'un objectif
// @access  Private
router.get('/:id/progress', validateObjectId(), asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const travelGoal = await TravelGoal.findOne({
    _id: req.params.id,
    user_id: req.user._id
  });

  if (!travelGoal) {
    throw new AppError('Objectif de voyage non trouvé', 404);
  }

  // Récupérer les statistiques de progression
  const progressStats = await SavingsTracking.aggregate([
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

  // Calculer les métriques de progression
  const pourcentageObjectif = (stats.totalEpargne / travelGoal.budget.target) * 100;
  const pourcentagePlan = (stats.totalEpargne / stats.totalPrevu) * 100;
  const montantRestant = travelGoal.budget.target - stats.totalEpargne;
  
  // Estimer la date de fin basée sur la progression actuelle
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

export default router;