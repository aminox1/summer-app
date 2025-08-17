# 🏖️ SummerSaver - Frontend

Interface utilisateur moderne pour l'application SummerSaver, une solution d'épargne dédiée aux voyages.

## 🚀 Technologies

- **React 18** + TypeScript
- **Vite** - Build tool ultra-rapide
- **Tailwind CSS** - Framework CSS utility-first
- **React Router** - Navigation côté client
- **TanStack Query** - Gestion du cache et des requêtes
- **Axios** - Client HTTP
- **React Hook Form** - Gestion des formulaires
- **Recharts** - Graphiques et visualisations
- **Lucide React** - Icônes modernes

## 📦 Installation

```bash
# Cloner le projet
git clone <repo-url>
cd summersaver-frontend

# Installer les dépendances
npm install

# Copier les variables d'environnement
cp .env.example .env

# Lancer le serveur de développement
npm run dev
```

## 🏗️ Structure du projet

```
src/
├── components/          # Composants réutilisables
│   ├── auth/           # Authentification
│   ├── dashboard/      # Tableau de bord
│   ├── goals/          # Gestion des objectifs
│   ├── savings/        # Suivi des épargnes
│   ├── ui/             # Composants UI de base
│   └── charts/         # Graphiques
├── pages/              # Pages principales
├── services/           # Services API
├── hooks/              # Hooks personnalisés
├── context/            # Contexts React
├── types/              # Types TypeScript
├── utils/              # Utilitaires
└── App.tsx             # Composant principal
```

## 🎯 Fonctionnalités

- ✅ Authentification JWT
- ✅ Dashboard avec statistiques
- ✅ Gestion des objectifs voyage
- ✅ Suivi des épargnes
- ✅ Graphiques de progression
- ✅ Interface responsive
- ✅ Thème clair/sombre

## 🔧 Scripts disponibles

```bash
npm run dev      # Serveur de développement
npm run build    # Build de production
npm run preview  # Prévisualiser le build
npm run lint     # Linter le code
```

## 🌐 API Backend

Le frontend communique avec l'API backend sur `http://localhost:5000`

## 📱 Responsive Design

L'interface est optimisée pour :
- 📱 Mobile (320px+)
- 📱 Tablette (768px+)
- 💻 Desktop (1024px+)

## 🎨 Design System

Couleurs principales :
- **Primary** : Bleu (#3b82f6)
- **Success** : Vert (#22c55e) 
- **Warning** : Orange (#f59e0b)
- **Danger** : Rouge (#ef4444)

## 🔒 Sécurité

- Tokens JWT stockés de façon sécurisée
- Validation des formulaires
- Protection des routes
- Gestion des erreurs API

## 📈 Performance

- Code splitting automatique
- Lazy loading des composants
- Optimisation des images
- Cache intelligent des requêtes

---

Développé avec Moumeni Mohamed Amine pour l'épargne voyage