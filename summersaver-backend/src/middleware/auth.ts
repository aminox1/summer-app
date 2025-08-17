import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User, { IUser } from '../models/User';

// Interface pour étendre Request avec user
export interface AuthRequest extends Request {
  user?: IUser;
}

// Interface pour le payload JWT
interface JWTPayload {
  userId: string;
  email: string;
  iat: number;
  exp: number;
}

// Middleware d'authentification principal
export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Récupérer le token depuis l'header Authorization
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer TOKEN"

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Token d\'accès requis'
      });
      return;
    }

    // Vérifier le token JWT
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.error('JWT_SECRET non défini dans les variables d\'environnement');
      res.status(500).json({
        success: false,
        message: 'Erreur de configuration serveur'
      });
      return;
    }

    // Décoder et vérifier le token
    const decoded = jwt.verify(token, jwtSecret) as JWTPayload;

    // Récupérer l'utilisateur depuis la base de données
    const user = await User.findById(decoded.userId).select('-hashedPassword');
    
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
      return;
    }

    // Ajouter l'utilisateur à la requête
    req.user = user;
    next();

  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(403).json({
        success: false,
        message: 'Token invalide'
      });
      return;
    }

    if (error instanceof jwt.TokenExpiredError) {
      res.status(403).json({
        success: false,
        message: 'Token expiré'
      });
      return;
    }

    console.error('Erreur middleware auth:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur'
    });
  }
};

// Middleware optionnel (utilisateur peut être connecté ou non)
export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      // Pas de token, continuer sans utilisateur
      next();
      return;
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      next();
      return;
    }

    const decoded = jwt.verify(token, jwtSecret) as JWTPayload;
    const user = await User.findById(decoded.userId).select('-hashedPassword');
    
    if (user) {
      req.user = user;
    }

    next();
  } catch (error) {
    // En cas d'erreur, continuer sans utilisateur
    next();
  }
};

// Utilitaire pour générer un token JWT - VERSION SIMPLIFIÉE QUI MARCHE
export const generateToken = (userId: string, email: string): string => {
  const jwtSecret = process.env.JWT_SECRET!;
  
  // Version simplifiée sans types complexes
  return jwt.sign(
    { userId, email },
    jwtSecret,
    { expiresIn: '7d' as any } // Cast en 'any' pour éviter les problèmes de type
  );
};

// Utilitaire pour vérifier un token sans middleware
export const verifyToken = (token: string): JWTPayload | null => {
  try {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      return null;
    }

    return jwt.verify(token, jwtSecret) as JWTPayload;
  } catch (error) {
    return null;
  }
};

// Middleware pour vérifier les rôles (pour une extension future)
export const requireRole = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentification requise'
      });
      return;
    }

    // Pour l'instant, tous les utilisateurs ont le même rôle
    // Cette fonction peut être étendue plus tard
    next();
  };
};