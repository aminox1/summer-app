import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';

// Interface pour les erreurs personnalisées
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// Gestionnaire d'erreurs principal
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let error = { ...err };
  error.message = err.message;

  // Log de l'erreur pour le débogage
  if (process.env.NODE_ENV === 'development') {
    console.error('🔥 Erreur détectée:', err);
  }

  // Erreur de validation Mongoose
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((val: any) => val.message).join(', ');
    error = new AppError(message, 400);
  }

  // Erreur de duplication MongoDB (E11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `${field} déjà existant`;
    error = new AppError(message, 400);
  }

  // Erreur ObjectId invalide
  if (err.name === 'CastError') {
    const message = 'Ressource non trouvée';
    error = new AppError(message, 404);
  }

  // Erreur JWT
  if (err.name === 'JsonWebTokenError') {
    const message = 'Token invalide';
    error = new AppError(message, 401);
  }

  // Token expiré
  if (err.name === 'TokenExpiredError') {
    const message = 'Token expiré';
    error = new AppError(message, 401);
  }

  // Erreur de connexion MongoDB
  if (err.name === 'MongoNetworkError') {
    const message = 'Erreur de connexion à la base de données';
    error = new AppError(message, 500);
  }

  // Erreur de validation personnalisée
  if (err.name === 'ValidatorError') {
    const message = err.message;
    error = new AppError(message, 400);
  }

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || 'Erreur interne du serveur',
    ...(process.env.NODE_ENV === 'development' && {
      error: err,
      stack: err.stack
    })
  });
};

// Gestionnaire pour les routes non trouvées
export const notFound = (req: Request, res: Response, next: NextFunction): void => {
  const error = new AppError(`Route ${req.originalUrl} non trouvée`, 404);
  next(error);
};

// Wrapper pour les fonctions async (évite les try-catch répétitifs)
export const asyncHandler = (fn: Function) => (req: Request, res: Response, next: NextFunction) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};