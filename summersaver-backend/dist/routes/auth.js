"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const errorHandler_1 = require("../middleware/errorHandler");
const validation_1 = require("../middleware/validation");
const auth_1 = require("../middleware/auth");
const User_1 = __importDefault(require("../models/User"));
const errorHandler_2 = require("../middleware/errorHandler");
const router = express_1.default.Router();
router.post('/register', (0, validation_1.validate)(validation_1.registerValidation), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { email, nom, prenom, password, profile } = req.body;
    const existingUser = await User_1.default.findOne({ email: email.toLowerCase() });
    if (existingUser) {
        throw new errorHandler_2.AppError('Un utilisateur avec cet email existe déjà', 400);
    }
    if (profile.charges_fixes >= profile.salaire) {
        throw new errorHandler_2.AppError('Les charges fixes ne peuvent pas être supérieures ou égales au salaire', 400);
    }
    const user = new User_1.default({
        email: email.toLowerCase(),
        nom,
        prenom,
        hashedPassword: password,
        profile,
        isEmailVerified: false
    });
    await user.save();
    const token = (0, auth_1.generateToken)(user._id.toString(), user.email);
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
router.post('/login', (0, validation_1.validate)(validation_1.loginValidation), (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { email, password } = req.body;
    const user = await User_1.default.findOne({ email: email.toLowerCase() });
    if (!user) {
        throw new errorHandler_2.AppError('Email ou mot de passe incorrect', 401);
    }
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
        throw new errorHandler_2.AppError('Email ou mot de passe incorrect', 401);
    }
    user.lastLogin = new Date();
    await user.save();
    const token = (0, auth_1.generateToken)(user._id.toString(), user.email);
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
router.get('/me', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const publicProfile = req.user.getPublicProfile();
    res.json({
        success: true,
        data: {
            user: publicProfile
        }
    });
}));
router.post('/refresh', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const newToken = (0, auth_1.generateToken)(req.user._id.toString(), req.user.email);
    res.json({
        success: true,
        message: 'Token rafraîchi',
        data: {
            token: newToken
        }
    });
}));
router.post('/logout', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    res.json({
        success: true,
        message: 'Déconnexion réussie'
    });
}));
router.post('/change-password', auth_1.authenticateToken, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
        throw new errorHandler_2.AppError('Mot de passe actuel et nouveau mot de passe requis', 400);
    }
    if (newPassword.length < 6) {
        throw new errorHandler_2.AppError('Le nouveau mot de passe doit contenir au moins 6 caractères', 400);
    }
    if (!req.user) {
        throw new errorHandler_2.AppError('Utilisateur non trouvé', 404);
    }
    const isCurrentPasswordValid = await req.user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
        throw new errorHandler_2.AppError('Mot de passe actuel incorrect', 401);
    }
    req.user.hashedPassword = newPassword;
    await req.user.save();
    res.json({
        success: true,
        message: 'Mot de passe modifié avec succès'
    });
}));
exports.default = router;
//# sourceMappingURL=auth.js.map