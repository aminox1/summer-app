import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '@/services/api';
import { DashboardOverview } from '@/types/api.types';

export const useDashboard = () => {
  return useQuery<DashboardOverview>({
    queryKey: ['dashboard'],
    queryFn: () => apiRequest.get('/dashboard/overview'),
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 10 * 60 * 1000, // 10 minutes
  });
};

// Hook pour des données mock en attendant l'API
export const useDashboardMock = () => {
  const mockData: DashboardOverview = {
    stats: {
      total_objectifs: 5,
      objectifs_actifs: 3,
      objectifs_completes: 2,
      budget_total: 8500,
      epargne_totale: 3240,
      progression_moyenne: 68,
    },
    objectifs_recents: [
      {
        _id: '1',
        userId: 'user1',
        titre: 'Vacances Espagne 2025',
        destination: {
          pays: 'Espagne',
          ville: 'Barcelone',
          type: 'plage' as const,
        },
        budget: {
          target: 2000,
          devise: 'EUR',
          repartition: {
            transport: 400,
            hebergement: 800,
            activites: 500,
            nourriture: 300,
          },
        },
        periode: {
          debut: '2025-07-15',
          fin: '2025-07-29',
        },
        plan_epargne: {
          montant_mensuel: 200,
          duree_mois: 10,
        },
        status: 'active' as const,
        progression: {
          montant_actuel: 1350,
          pourcentage: 67.5,
          mois_restants: 4,
          en_avance: false,
          retard_jours: 0,
        },
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-15T00:00:00Z',
      },
      {
        _id: '2',
        userId: 'user1',
        titre: 'Voyage Tokyo',
        destination: {
          pays: 'Japon',
          ville: 'Tokyo',
          type: 'ville' as const,
        },
        budget: {
          target: 4500,
          devise: 'EUR',
          repartition: {
            transport: 1200,
            hebergement: 1800,
            activites: 800,
            nourriture: 700,
          },
        },
        periode: {
          debut: '2025-10-01',
          fin: '2025-10-15',
        },
        plan_epargne: {
          montant_mensuel: 300,
          duree_mois: 15,
        },
        status: 'active' as const,
        progression: {
          montant_actuel: 1890,
          pourcentage: 42,
          mois_restants: 8,
          en_avance: true,
          retard_jours: 0,
        },
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-15T00:00:00Z',
      },
      {
        _id: '3',
        userId: 'user1',
        titre: 'Road Trip Norvège',
        destination: {
          pays: 'Norvège',
          ville: 'Bergen',
          type: 'nature' as const,
        },
        budget: {
          target: 3200,
          devise: 'EUR',
          repartition: {
            transport: 800,
            hebergement: 1200,
            activites: 700,
            nourriture: 500,
          },
        },
        periode: {
          debut: '2025-06-10',
          fin: '2025-06-25',
        },
        plan_epargne: {
          montant_mensuel: 250,
          duree_mois: 12,
        },
        status: 'active' as const,
        progression: {
          montant_actuel: 960,
          pourcentage: 30,
          mois_restants: 5,
          en_avance: false,
          retard_jours: 0,
        },
        createdAt: '2025-01-01T00:00:00Z',
        updatedAt: '2025-01-15T00:00:00Z',
      },
    ],
    epargnes_recentes: [
      {
        _id: '1',
        userId: 'user1',
        goalId: '1',
        mois: '2025-01',
        montant_prevu: 200,
        montant_reel: 220,
        transactions: [
          {
            _id: 't1',
            date: '2025-01-15T10:00:00Z',
            montant: 220,
            description: 'Épargne mensuelle + bonus',
            type: 'manuel',
          },
        ],
        status: 'complete' as const,
        createdAt: '2025-01-15T00:00:00Z',
        updatedAt: '2025-01-15T00:00:00Z',
      },
      {
        _id: '2',
        userId: 'user1',
        goalId: '2',
        mois: '2025-01',
        montant_prevu: 300,
        montant_reel: 300,
        transactions: [
          {
            _id: 't2',
            date: '2025-01-10T14:30:00Z',
            montant: 300,
            description: 'Virement automatique',
            type: 'automatique',
          },
        ],
        status: 'complete' as const,
        createdAt: '2025-01-10T00:00:00Z',
        updatedAt: '2025-01-10T00:00:00Z',
      },
      {
        _id: '3',
        userId: 'user1',
        goalId: '3',
        mois: '2025-01',
        montant_prevu: 250,
        montant_reel: 180,
        transactions: [
          {
            _id: 't3',
            date: '2025-01-12T16:45:00Z',
            montant: 180,
            description: 'Épargne partielle',
            type: 'manuel',
          },
        ],
        status: 'en_cours' as const,
        createdAt: '2025-01-12T00:00:00Z',
        updatedAt: '2025-01-12T00:00:00Z',
      },
    ],
    recommandations: [
      {
        _id: 'r1',
        type: 'epargne',
        titre: 'Augmentez votre épargne mensuelle',
        description: 'Vous pourriez épargner 50€ de plus par mois selon vos revenus actuels.',
        impact: 'moyen',
        action_suggere: 'Ajuster le plan d\'épargne',
      },
      {
        _id: 'r2',
        type: 'budget',
        titre: 'Optimisez vos coûts de transport',
        description: 'Réservez vos vols 2-3 mois à l\'avance pour économiser jusqu\'à 30%.',
        impact: 'eleve',
        action_suggere: 'Planifier les réservations',
      },
      {
        _id: 'r3',
        type: 'objectif',
        titre: 'Créez un objectif d\'urgence',
        description: 'Un fonds d\'urgence voyage vous permettrait de saisir les bonnes affaires.',
        impact: 'faible',
        action_suggere: 'Créer un nouvel objectif',
      },
    ],
    actions_rapides: [
      {
        _id: 'a1',
        type: 'add_saving',
        titre: 'Ajouter une épargne',
        description: 'Enregistrer un nouveau versement',
        icon: 'plus',
        url: '/savings/add',
      },
      {
        _id: 'a2',
        type: 'create_goal',
        titre: 'Nouvel objectif',
        description: 'Créer un objectif voyage',
        icon: 'target',
        url: '/goals/create',
      },
    ],
  };

  return {
    data: mockData,
    isLoading: false,
    error: null,
    isError: false,
  };
};