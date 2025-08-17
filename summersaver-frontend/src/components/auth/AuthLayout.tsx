import React, { ReactNode } from 'react';
import { Plane, Palmtree, Camera } from 'lucide-react';

interface AuthLayoutProps {
  children: ReactNode;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-success-50 flex">
      {/* Section gauche - Informations sur l'app */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 to-primary-800 p-12 text-white relative overflow-hidden">
        {/* Motifs décoratifs */}
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-20 left-20 opacity-10">
            <Plane className="w-32 h-32 transform rotate-45" />
          </div>
          <div className="absolute bottom-40 right-20 opacity-10">
            <Palmtree className="w-24 h-24" />
          </div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 opacity-5">
            <Camera className="w-64 h-64" />
          </div>
        </div>

        <div className="relative z-10 flex flex-col justify-center">
          <div className="mb-8">
            <h1 className="text-4xl font-bold mb-4">
              🏖️ SummerSaver
            </h1>
            <p className="text-xl text-primary-100 mb-8">
              Réalisez vos rêves de voyage grâce à une épargne intelligente
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex items-start space-x-4">
              <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold">1</span>
              </div>
              <div>
                <h3 className="font-semibold mb-1">Définissez vos objectifs</h3>
                <p className="text-primary-100">
                  Créez vos projets voyage avec budget et destination
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold">2</span>
              </div>
              <div>
                <h3 className="font-semibold mb-1">Épargnez automatiquement</h3>
                <p className="text-primary-100">
                  Suivez votre progression et ajustez vos versements
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-4">
              <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-bold">3</span>
              </div>
              <div>
                <h3 className="font-semibold mb-1">Partez en voyage !</h3>
                <p className="text-primary-100">
                  Atteignez vos objectifs et profitez de vos vacances de rêve
                </p>
              </div>
            </div>
          </div>

          <div className="mt-12 p-6 bg-white/10 rounded-xl backdrop-blur-sm">
            <p className="text-sm text-primary-100 mb-2">💡 Le saviez-vous ?</p>
            <p className="text-primary-50">
              Les personnes qui épargnent avec un objectif précis sont 42% plus susceptibles d'atteindre leurs objectifs financiers.
            </p>
          </div>
        </div>
      </div>

      {/* Section droite - Formulaire */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;