import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Mail, Lock, User, DollarSign, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { RegisterRequest } from '@/types/auth.types';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

interface RegisterFormProps {
  onSwitchToLogin: () => void;
}

interface RegisterFormData extends RegisterRequest {
  confirmPassword: string;
  terms: boolean;
}

const RegisterForm: React.FC<RegisterFormProps> = ({ onSwitchToLogin }) => {
  const { register: registerUser, isLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormData>();

  const watchPassword = watch('password');

  const onSubmit = async (data: RegisterFormData) => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { confirmPassword, terms, ...registerData } = data;
      await registerUser(registerData);
    } catch (error) {
      console.error('Register error:', error);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-slate-900 mb-2">
          Créer un compte
        </h2>
        <p className="text-slate-600">
          Commencez à épargner pour vos prochaines aventures
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Prénom"
            placeholder="Jean"
            leftIcon={<User className="w-4 h-4" />}
            error={errors.prenom?.message}
            {...register('prenom', {
              required: 'Le prénom est requis',
              minLength: {
                value: 2,
                message: 'Le prénom doit contenir au moins 2 caractères',
              },
            })}
          />

          <Input
            label="Nom"
            placeholder="Dupont"
            leftIcon={<User className="w-4 h-4" />}
            error={errors.nom?.message}
            {...register('nom', {
              required: 'Le nom est requis',
              minLength: {
                value: 2,
                message: 'Le nom doit contenir au moins 2 caractères',
              },
            })}
          />
        </div>

        <Input
          label="Email"
          type="email"
          placeholder="votre@email.com"
          leftIcon={<Mail className="w-4 h-4" />}
          error={errors.email?.message}
          {...register('email', {
            required: 'L\'email est requis',
            pattern: {
              value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
              message: 'Email invalide',
            },
          })}
        />

        <Input
          label="Mot de passe"
          type={showPassword ? 'text' : 'password'}
          placeholder="••••••••"
          leftIcon={<Lock className="w-4 h-4" />}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="text-slate-400 hover:text-slate-600 transition-colors"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          }
          error={errors.password?.message}
          helperText="Au moins 6 caractères"
          {...register('password', {
            required: 'Le mot de passe est requis',
            minLength: {
              value: 6,
              message: 'Le mot de passe doit contenir au moins 6 caractères',
            },
          })}
        />

        <Input
          label="Confirmer le mot de passe"
          type={showConfirmPassword ? 'text' : 'password'}
          placeholder="••••••••"
          leftIcon={<Lock className="w-4 h-4" />}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="text-slate-400 hover:text-slate-600 transition-colors"
            >
              {showConfirmPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          }
          error={errors.confirmPassword?.message}
          {...register('confirmPassword', {
            required: 'Veuillez confirmer votre mot de passe',
            validate: (value) =>
              value === watchPassword || 'Les mots de passe ne correspondent pas',
          })}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Salaire mensuel (€)"
            type="number"
            placeholder="3000"
            leftIcon={<DollarSign className="w-4 h-4" />}
            error={errors.profile?.salaire?.message}
            {...register('profile.salaire', {
              required: 'Le salaire est requis',
              min: {
                value: 0,
                message: 'Le salaire doit être positif',
              },
              valueAsNumber: true,
            })}
          />

          <Input
            label="Charges fixes (€)"
            type="number"
            placeholder="2000"
            leftIcon={<DollarSign className="w-4 h-4" />}
            error={errors.profile?.charges_fixes?.message}
            {...register('profile.charges_fixes', {
              required: 'Les charges sont requises',
              min: {
                value: 0,
                message: 'Les charges doivent être positives',
              },
              valueAsNumber: true,
            })}
          />
        </div>

        <Input
          label="Pourcentage d'épargne max (%)"
          type="number"
          placeholder="20"
          leftIcon={<DollarSign className="w-4 h-4" />}
          error={errors.profile?.pourcentage_epargne_max?.message}
          helperText="Recommandé : 10-20% de vos revenus"
          {...register('profile.pourcentage_epargne_max', {
            required: 'Le pourcentage d\'épargne est requis',
            min: {
              value: 1,
              message: 'Le pourcentage doit être au moins 1%',
            },
            max: {
              value: 50,
              message: 'Le pourcentage ne peut pas dépasser 50%',
            },
            valueAsNumber: true,
          })}
        />

        <div className="flex items-center">
          <input
            type="checkbox"
            className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-slate-300 rounded"
            {...register('terms', {
              required: 'Vous devez accepter les conditions',
            })}
          />
          <span className="ml-2 text-sm text-slate-600">
            J'accepte les{' '}
            <a href="#" className="text-primary-600 hover:text-primary-500">
              conditions d'utilisation
            </a>{' '}
            et la{' '}
            <a href="#" className="text-primary-600 hover:text-primary-500">
              politique de confidentialité
            </a>
          </span>
        </div>
        {errors.terms && (
          <p className="text-sm text-danger-600">{errors.terms.message}</p>
        )}

        <Button
          type="submit"
          loading={isLoading}
          fullWidth
          size="lg"
        >
          Créer mon compte
        </Button>
      </form>

      <div className="mt-8 text-center">
        <p className="text-slate-600">
          Déjà un compte ?{' '}
          <button
            onClick={onSwitchToLogin}
            className="text-primary-600 hover:text-primary-500 font-medium transition-colors"
          >
            Se connecter
          </button>
        </p>
      </div>
    </div>
  );
};

export default RegisterForm;