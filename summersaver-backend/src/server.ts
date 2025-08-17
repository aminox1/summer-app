import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

dotenv.config();

// Ajout temporaire pour debug
console.log('🔑 JWT_SECRET:', process.env.JWT_SECRET ? '✅ CHARGÉ' : '❌ MANQUANT');
console.log('📊 Variables .env chargées:', {
  PORT: process.env.PORT,
  NODE_ENV: process.env.NODE_ENV,
  JWT_SECRET: process.env.JWT_SECRET ? 'PRÉSENT' : 'ABSENT'
});

import { connectDB } from './config/database';
import { errorHandler } from './middleware/errorHandler';

// Import des routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import travelGoalRoutes from './routes/travelGoals';
import savingsRoutes from './routes/savings';
import dashboardRoutes from './routes/dashboard';

// Configuration des variables d'environnement
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
console.log('🔑 JWT_SECRET chargé:', process.env.JWT_SECRET ? 'OUI' : 'NON');
console.log('📊 PORT:', process.env.PORT);
// Connection à MongoDB
connectDB();

// Middleware de sécurité
app.use(helmet());

// CORS Configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// Rate Limiting
const limiter = rateLimit({
  windowMs: (parseInt(process.env.RATE_LIMIT_WINDOW || '15')) * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'), // limit each IP to 100 requests per windowMs
  message: {
    error: 'Trop de requêtes depuis cette IP, réessayez plus tard.'
  }
});

app.use(limiter);

// Middleware de parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('combined'));
}

// Route de santé
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'SummerSaver API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Routes principales
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/travel-goals', travelGoalRoutes);
app.use('/api/savings', savingsRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Route 404
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route non trouvée'
  });
});

// Middleware de gestion d'erreurs
app.use(errorHandler);

// Démarrage du serveur
const server = app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur le port ${PORT}`);
  console.log(`🌍 Environnement: ${process.env.NODE_ENV}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}/health`);
});

// Gestion propre de l'arrêt du serveur
process.on('SIGTERM', () => {
  console.log('SIGTERM reçu, arrêt du serveur...');
  server.close(() => {
    console.log('Serveur fermé proprement');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT reçu, arrêt du serveur...');
  server.close(() => {
    console.log('Serveur fermé proprement');
    process.exit(0);
  });
});

export default app;