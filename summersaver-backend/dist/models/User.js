"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const UserSchema = new mongoose_1.Schema({
    email: {
        type: String,
        required: [true, 'Email requis'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
            'Format email invalide'
        ]
    },
    nom: {
        type: String,
        required: [true, 'Nom requis'],
        trim: true,
        minlength: [2, 'Le nom doit contenir au moins 2 caractères'],
        maxlength: [50, 'Le nom ne peut pas dépasser 50 caractères']
    },
    prenom: {
        type: String,
        trim: true,
        maxlength: [50, 'Le prénom ne peut pas dépasser 50 caractères']
    },
    hashedPassword: {
        type: String,
        required: [true, 'Mot de passe requis'],
        minlength: [6, 'Le mot de passe doit contenir au moins 6 caractères']
    },
    profile: {
        salaire: {
            type: Number,
            required: [true, 'Salaire requis'],
            min: [0, 'Le salaire ne peut pas être négatif']
        },
        devise: {
            type: String,
            required: true,
            default: 'EUR',
            enum: ['EUR', 'USD', 'GBP', 'CHF', 'CAD', 'MAD'],
            uppercase: true
        },
        charges_fixes: {
            type: Number,
            required: [true, 'Charges fixes requises'],
            min: [0, 'Les charges fixes ne peuvent pas être négatives']
        },
        pourcentage_epargne_max: {
            type: Number,
            required: true,
            default: 20,
            min: [1, 'Le pourcentage minimum est de 1%'],
            max: [50, 'Le pourcentage maximum est de 50%']
        }
    },
    preferences: {
        notifications: {
            type: Boolean,
            default: true
        },
        langue: {
            type: String,
            default: 'fr',
            enum: ['fr', 'en', 'es', 'ar']
        },
        theme: {
            type: String,
            default: 'light',
            enum: ['light', 'dark']
        }
    },
    isEmailVerified: {
        type: Boolean,
        default: false
    },
    lastLogin: {
        type: Date
    }
}, {
    timestamps: {
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    }
});
UserSchema.index({ email: 1 });
UserSchema.index({ created_at: -1 });
UserSchema.pre('save', async function (next) {
    if (!this.isModified('hashedPassword')) {
        return next();
    }
    try {
        const salt = await bcryptjs_1.default.genSalt(12);
        this.hashedPassword = await bcryptjs_1.default.hash(this.hashedPassword, salt);
        next();
    }
    catch (error) {
        next(error);
    }
});
UserSchema.methods.comparePassword = async function (candidatePassword) {
    return bcryptjs_1.default.compare(candidatePassword, this.hashedPassword);
};
UserSchema.methods.getPublicProfile = function () {
    const { hashedPassword, ...publicProfile } = this.toObject();
    return publicProfile;
};
UserSchema.methods.updateLastLogin = function () {
    this.lastLogin = new Date();
    return this.save();
};
UserSchema.pre('save', function (next) {
    if (this.profile.charges_fixes >= this.profile.salaire) {
        return next(new Error('Les charges fixes ne peuvent pas être supérieures ou égales au salaire'));
    }
    next();
});
exports.default = mongoose_1.default.model('User', UserSchema);
//# sourceMappingURL=User.js.map