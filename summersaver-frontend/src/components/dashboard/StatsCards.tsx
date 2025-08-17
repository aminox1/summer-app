import React from 'react';
import { Target, Euro, TrendingUp, Calendar } from 'lucide-react';
import Card from '@/components/ui/Card';
import { formatCurrency, formatPercentage } from '@/utils/formatters';

interface StatCardProps {
  title: string;
  value: string;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
}

interface StatsCardsProps {
  stats: {
    total_objectifs: number;
    objectifs_actifs: number;
    objectifs_completes: number;
    budget_total: number;
    epargne_totale: number;
    progression_moyenne: number;
  };
}

const StatCard: React.FC<StatCardProps> = ({ 
  title, 
  value, 
  change, 
  changeType = 'neutral', 
  icon: Icon, 
  iconColor 
}) => {
  const changeColorClass = {
    positive: 'text-success-600',
    negative: 'text-danger-600',
    neutral: 'text-slate-500',
  }[changeType];

  return (
    <Card hover className="relative overflow-hidden">
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <div className={`w-12 h-12 ${iconColor} rounded-lg flex items-center justify-center`}>
            <Icon className="w-6 h-6 text-white" />
          </div>
        </div>
        
        <div className="ml-4 flex-1">
          <p className="text-sm font-medium text-slate-600 truncate">
            {title}
          </p>
          <p className="text-2xl font-bold text-slate-900">
            {value}
          </p>
          {change && (
            <div className="flex items-center mt-1">
              <span className={`text-sm font-medium ${changeColorClass}`}>
                {change}
              </span>
              <span className="text-xs text-slate-500 ml-1">
                vs mois dernier
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Décoration */}
      <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 opacity-10">
        <Icon className="w-full h-full" />
      </div>
    </Card>
  );
};

const StatsCards: React.FC<StatsCardsProps> = ({ stats }) => {
  const cards = [
    {
      title: 'Objectifs Actifs',
      value: stats.objectifs_actifs.toString(),
      change: '+2',
      changeType: 'positive' as const,
      icon: Target,
      iconColor: 'bg-primary-500',
    },
    {
      title: 'Budget Total',
      value: formatCurrency(stats.budget_total),
      change: '+12%',
      changeType: 'positive' as const,
      icon: Euro,
      iconColor: 'bg-success-500',
    },
    {
      title: 'Épargne Totale',
      value: formatCurrency(stats.epargne_totale),
      change: '+5%',
      changeType: 'positive' as const,
      icon: TrendingUp,
      iconColor: 'bg-warning-500',
    },
    {
      title: 'Progression',
      value: formatPercentage(stats.progression_moyenne),
      change: '+8%',
      changeType: 'positive' as const,
      icon: Calendar,
      iconColor: 'bg-purple-500',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card, index) => (
        <StatCard
          key={index}
          title={card.title}
          value={card.value}
          change={card.change}
          changeType={card.changeType}
          icon={card.icon}
          iconColor={card.iconColor}
        />
      ))}
    </div>
  );
};

export default StatsCards;