"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.asyncHandler = exports.notFound = exports.errorHandler = exports.AppError = void 0;
class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
const errorHandler = (err, req, res, next) => {
    let error = { ...err };
    error.message = err.message;
    if (process.env.NODE_ENV === 'development') {
        console.error('🔥 Erreur détectée:', err);
    }
    if (err.name === 'ValidationError') {
        const message = Object.values(err.errors).map((val) => val.message).join(', ');
        error = new AppError(message, 400);
    }
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        const message = `${field} déjà existant`;
        error = new AppError(message, 400);
    }
    if (err.name === 'CastError') {
        const message = 'Ressource non trouvée';
        error = new AppError(message, 404);
    }
    if (err.name === 'JsonWebTokenError') {
        const message = 'Token invalide';
        error = new AppError(message, 401);
    }
    if (err.name === 'TokenExpiredError') {
        const message = 'Token expiré';
        error = new AppError(message, 401);
    }
    if (err.name === 'MongoNetworkError') {
        const message = 'Erreur de connexion à la base de données';
        error = new AppError(message, 500);
    }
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
exports.errorHandler = errorHandler;
const notFound = (req, res, next) => {
    const error = new AppError(`Route ${req.originalUrl} non trouvée`, 404);
    next(error);
};
exports.notFound = notFound;
const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};
exports.asyncHandler = asyncHandler;
//# sourceMappingURL=errorHandler.js.map