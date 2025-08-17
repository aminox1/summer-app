import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Plus, 
  Target, 
  MapPin, 
  Calendar,
  TrendingUp,
  ArrowRight,
  Lightbulb
} from 'lucide-react';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import ProgressRing from '@/components/charts/ProgressRing';
import { formatCurrency, formatDate } from '@/utils/formatters';

interface Goal {
  _id: string;
  titre: string;
  destination: {
    pays: string;
    ville: string;
  };
  budget: {
    target: number;
  };
  periode: {
    debut: string;
  };
  progression: {
    montant_actuel: number;
    pourcentage: number;
  };
}

interface RecentSaving {
  _id: string;
  montant: number;
  date: string;
  description?: string;
}

interface Recommendation {
  _id: string;
  titre: string;
  description: string;
  impact: 'faible' | 'moyen' | 'eleve';
}

interface DashboardOverviewProps {
  goals: Goal[];
  recentSavings: RecentSaving[];
  recommendations: Recommendation[];
}

const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  goals,
  recentSavings,
  recommendations,
}) => {
  const impactColors = {
    faible: 'text-yellow-600 bg-yellow-100',
    moyen: 'text-orange-600 bg-orange-100',
    eleve: 'text-red-600 bg-red-100',
  };

  return (
    <div className="space-y-8">
      {/* Actions rapides */}
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 mb-1">
              Actions Rapides
            </h2>
            <p className="text-sm text-slate-600">
              Gérez vos objectifs et épargnes en quelques clics
            </p>
          </div>
          <div className="flex space-x-3">
            <Link to="/goals">
              <Button variant="outline" icon={<Target className="w-4 h-4" />}>
                Nouvel Objectif
              </Button>
            </Link>
            <Link to="/savings">
              <Button icon={<Plus className="w-4 h-4" />}>
                Ajouter Épargne
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Objectifs en cours */}
        <Card>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-slate-900">
              Objectifs en Cours
            </h3>
            <Link 
              to="/goals"
              className="text-primary-600 hover:text-primary-700 font-medium text-sm flex items-center"
            >
              Voir tout
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>

          <div className="space-y-4">
            {goals.slice(0, 3).map((goal) => (
              <div key={goal._id} className="flex items-center space-x-4">
                <ProgressRing
                  progress={goal.progression.pourcentage}
                  size={60}
                  strokeWidth={4}
                  color="#3b82f6"
                  showText={false}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 truncate">
                    {goal.titre}
                  </p>
                  <div className="flex items-center text-sm text-slate-500 mt-1">
                    <MapPin className="w-4 h-4 mr-1" />
                    {goal.destination.ville}, {goal.destination.pays}
                  </div>
                  <div className="flex items-center text-sm text-slate-500 mt-1">
                    <Calendar className="w-4 h-4 mr-1" />
                    {formatDate(goal.periode.debut, 'short')}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-slate-900">
                    {formatCurrency(goal.progression.montant_actuel)}
                  </p>
                  <p className="text-xs text-slate-500">
                    sur {formatCurrency(goal.budget.target)}
                  </p>
                </div>
              </div>
            ))}

            {goals.length === 0 && (
              <div className="text-center py-8">
                <Target className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 mb-4">
                  Aucun objectif voyage pour le moment
                </p>
                <Link to="/goals">
                  <Button size="sm">
                    Créer mon premier objectif
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </Card>

        {/* Épargnes récentes */}
        <Card>
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-slate-900">
              Épargnes Récentes
            </h3>
            <Link 
              to="/savings"
              className="text-primary-600 hover:text-primary-700 font-medium text-sm flex items-center"
            >
              Voir tout
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>
          </div>

          <div className="space-y-4">
            {recentSavings.slice(0, 4).map((saving) => (
              <div key={saving._id} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-success-100 rounded-full flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-success-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      {saving.description || 'Épargne manuelle'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDate(saving.date, 'short')}
                    </p>
                  </div>
                </div>
                <p className="text-sm font-medium text-success-600">
                  +{formatCurrency(saving.montant)}
                </p>
              </div>
            ))}

            {recentSavings.length === 0 && (
              <div className="text-center py-8">
                <TrendingUp className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 mb-4">
                  Aucune épargne enregistrée
                </p>
                <Link to="/savings">
                  <Button size="sm" variant="success">
                    Ajouter une épargne
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Recommandations */}
      {recommendations.length > 0 && (
        <Card>
          <div className="flex items-center mb-6">
            <Lightbulb className="w-5 h-5 text-yellow-500 mr-2" />
            <h3 className="text-lg font-semibold text-slate-900">
              Recommandations Personnalisées
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.slice(0, 4).map((rec) => (
              <div 
                key={rec._id} 
                className="p-4 border border-slate-200 rounded-lg hover:border-primary-300 transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium text-slate-900 mb-1">
                      {rec.titre}
                    </h4>
                    <p className="text-sm text-slate-600">
                      {rec.description}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${impactColors[rec.impact]}`}>
                    {rec.impact}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};

export default DashboardOverview;