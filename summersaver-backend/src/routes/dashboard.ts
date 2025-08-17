import express, { Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import TravelGoal from '../models/TravelGoal';
import SavingsTracking from '../models/SavingsTracking';
import User from '../models/User';
import { AppError } from '../middleware/errorHandler';

const router = express.Router();

// Toutes les routes nécessitent une authentification
router.use(authenticateToken);

// Interface pour les alertes
interface Alerte {
  type: string;
  message: string;
  action: string;
}

// Interface pour les recommandations
interface Recommendation {
  type: string;
  titre: string;
  description: string;
  action: string;
  priorite: 'high' | 'medium' | 'low';
}

// Interface pour les actions rapides
interface QuickAction {
  id: string;
  titre: string;
  description: string;
  icon: string;
  action_url: string;
  priorite: 'high' | 'medium' | 'low';
}

// Interface pour les critères d'évaluation
interface Critere {
  nom: string;
  score: number;
  max: number;
  statut: string;
}

// @route   GET /api/dashboard/overview
// @desc    Vue d'ensemble du tableau de bord principal
// @access  Private
router.get('/overview', asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const userId = req.user._id;
  const maintenant = new Date();
  const moisCourant = maintenant.getMonth() + 1;
  const anneeCourante = maintenant.getFullYear();

  // Objectifs actifs
  const objectifsActifs = await TravelGoal.find({
    user_id: userId,
    status: 'active'
  }).sort({ 'periode.debut': 1 });

  // Statistiques globales des objectifs
  const statsObjectifs = await TravelGoal.aggregate([
    { $match: { user_id: userId } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalBudget: { $sum: '$budget.target' }
      }
    }
  ]);

  // Épargne du mois courant
  const epargneMoisCourant = await SavingsTracking.aggregate([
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

  // Progression des objectifs actifs
  const progressionObjectifs = await Promise.all(
    objectifsActifs.map(async objectif => {
      const totalEpargne = await SavingsTracking.aggregate([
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
    })
  );

  // Capacité d'épargne disponible
  const revenuDisponible = req.user.profile.salaire - req.user.profile.charges_fixes;
  const epargneMaxMensuelle = (revenuDisponible * req.user.profile.pourcentage_epargne_max) / 100;
  const epargneEngagee = epargneMoisCourant[0]?.total_prevu || 0;
  const capaciteRestante = epargneMaxMensuelle - epargneEngagee;

  // Alertes et notifications
  const alertes: Alerte[] = [];
  
  // Alerte si dépassement de capacité
  if (capaciteRestante < 0) {
    alertes.push({
      type: 'warning',
      message: `Vous avez dépassé votre capacité d'épargne de ${Math.abs(capaciteRestante).toFixed(2)}€`,
      action: 'Ajustez vos objectifs ou votre budget'
    });
  }

  // Alerte si objectifs en retard
  const objectifsEnRetard = progressionObjectifs.filter(p => p.progression.statut === 'urgent');
  if (objectifsEnRetard.length > 0) {
    alertes.push({
      type: 'danger',
      message: `${objectifsEnRetard.length} objectif(s) nécessite(nt) une attention urgente`,
      action: 'Vérifiez vos échéances de voyage'
    });
  }

  // Alerte si épargne du mois non complétée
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

// @route   GET /api/dashboard/recommendations
// @desc    Recommandations personnalisées
// @access  Private
router.get('/recommendations', asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const userId = req.user._id;
  const recommendations: Recommendation[] = [];

  // Analyser la capacité d'épargne
  const revenuDisponible = req.user.profile.salaire - req.user.profile.charges_fixes;
  const epargneMaxMensuelle = (revenuDisponible * req.user.profile.pourcentage_epargne_max) / 100;

  // Épargne actuelle engagée
  const maintenant = new Date();
  const epargneEngagee = await SavingsTracking.aggregate([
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

  // Recommandation sur la capacité d'épargne
  if (capaciteUtilisee < 70) {
    recommendations.push({
      type: 'opportunity',
      titre: 'Capacité d\'épargne disponible',
      description: `Vous n'utilisez que ${capaciteUtilisee.toFixed(1)}% de votre capacité d'épargne`,
      action: 'Considérez créer un nouvel objectif voyage',
      priorite: 'medium'
    });
  } else if (capaciteUtilisee > 90) {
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

// Fonctions utilitaires
async function calculerCapaciteRestante(userId: any, user: any) {
  const revenuDisponible = user.profile.salaire - user.profile.charges_fixes;
  const epargneMaxMensuelle = (revenuDisponible * user.profile.pourcentage_epargne_max) / 100;
  
  const maintenant = new Date();
  const epargneEngagee = await SavingsTracking.aggregate([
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

async function calculerPerformanceGlobale(userId: any) {
  const performance = await SavingsTracking.aggregate([
    { $match: { user_id: userId } },
    {
      $group: {
        _id: null,
        total_prevu: { $sum: '$epargne.prevu' },
        total_realise: { $sum: '$epargne.realise' }
      }
    }
  ]);

  if (!performance[0] || performance[0].total_prevu === 0) return 1;
  return performance[0].total_realise / performance[0].total_prevu;
}

export default router;