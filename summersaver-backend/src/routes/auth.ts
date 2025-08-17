import express, { Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { validate, registerValidation, loginValidation } from '../middleware/validation';
import { authenticateToken, generateToken, AuthRequest } from '../middleware/auth';
import User from '../models/User';
import { AppError } from '../middleware/errorHandler';

const router = express.Router();

// @route   POST /api/auth/register
// @desc    Inscription d'un nouvel utilisateur
// @access  Public
router.post('/register', validate(registerValidation), asyncHandler(async (req: Request, res: Response) => {
  const { email, nom, prenom, password, profile } = req.body;

  // Vérifier si l'utilisateur existe déjà
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw new AppError('Un utilisateur avec cet email existe déjà', 400);
  }

  // Validation métier : charges fixes < salaire
  if (profile.charges_fixes >= profile.salaire) {
    throw new AppError('Les charges fixes ne peuvent pas être supérieures ou égales au salaire', 400);
  }

  // Créer le nouvel utilisateur
  const user = new User({
    email: email.toLowerCase(),
    nom,
    prenom,
    hashedPassword: password, // Sera hashé automatiquement par le middleware pre-save
    profile,
    isEmailVerified: false // Dans une vraie app, on enverrait un email de vérification
  });

  await user.save();

  // Générer le token JWT
  const token = generateToken(user._id.toString(), user.email);

  // Retourner la réponse sans le mot de passe
  const publicProfile = user.getPublicProfile();

  res.status(201).json({
    success: true,
    message: 'Inscription réussie',
    data: {
      user: publicProfile,
      token
    }
  });
}));

// @route   POST /api/auth/login
// @desc    Connexion utilisateur
// @access  Public
router.post('/login', validate(loginValidation), asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  // Trouver l'utilisateur par email
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    throw new AppError('Email ou mot de passe incorrect', 401);
  }

  // Vérifier le mot de passe
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AppError('Email ou mot de passe incorrect', 401);
  }

  // Mettre à jour la dernière connexion
  user.lastLogin = new Date();
  await user.save();

  // Générer le token JWT
  const token = generateToken(user._id.toString(), user.email);

  // Retourner la réponse
  const publicProfile = user.getPublicProfile();

  res.json({
    success: true,
    message: 'Connexion réussie',
    data: {
      user: publicProfile,
      token
    }
  });
}));

// @route   GET /api/auth/me
// @desc    Obtenir le profil de l'utilisateur connecté
// @access  Private
router.get('/me', authenticateToken, asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  const publicProfile = req.user.getPublicProfile();

  res.json({
    success: true,
    data: {
      user: publicProfile
    }
  });
}));

// @route   POST /api/auth/refresh
// @desc    Rafraîchir le token JWT
// @access  Private
router.post('/refresh', authenticateToken, asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  // Générer un nouveau token
  const newToken = generateToken(req.user._id.toString(), req.user.email);

  res.json({
    success: true,
    message: 'Token rafraîchi',
    data: {
      token: newToken
    }
  });
}));

// @route   POST /api/auth/logout
// @desc    Déconnexion (côté client seulement, JWT stateless)
// @access  Private
router.post('/logout', authenticateToken, asyncHandler(async (req: AuthRequest, res: Response) => {
  // Dans une application JWT stateless, la déconnexion se fait côté client
  // en supprimant le token. On peut optionnellement log cette action.
  
  res.json({
    success: true,
    message: 'Déconnexion réussie'
  });
}));

// @route   POST /api/auth/change-password
// @desc    Changer le mot de passe
// @access  Private
router.post('/change-password', authenticateToken, asyncHandler(async (req: AuthRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new AppError('Mot de passe actuel et nouveau mot de passe requis', 400);
  }

  if (newPassword.length < 6) {
    throw new AppError('Le nouveau mot de passe doit contenir au moins 6 caractères', 400);
  }

  if (!req.user) {
    throw new AppError('Utilisateur non trouvé', 404);
  }

  // Vérifier le mot de passe actuel
  const isCurrentPasswordValid = await req.user.comparePassword(currentPassword);
  if (!isCurrentPasswordValid) {
    throw new AppError('Mot de passe actuel incorrect', 401);
  }

  // Mettre à jour le mot de passe
  req.user.hashedPassword = newPassword; // Sera hashé par le middleware pre-save
  await req.user.save();

  res.json({
    success: true,
    message: 'Mot de passe modifié avec succès'
  });
}));

export default router;