"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateObjectId = exports.updateProfileValidation = exports.savingsUpdateValidation = exports.travelGoalValidation = exports.loginValidation = exports.registerValidation = exports.validate = void 0;
const joi_1 = __importDefault(require("joi"));
const errorHandler_1 = require("./errorHandler");
const validate = (schema) => {
    return (req, res, next) => {
        const { error } = schema.validate(req.body, {
            abortEarly: false,
            allowUnknown: false,
            stripUnknown: true
        });
        if (error) {
            const errorMessage = error.details
                .map(detail => detail.message)
                .join(', ');
            next(new errorHandler_1.AppError(errorMessage, 400));
            return;
        }
        next();
    };
};
exports.validate = validate;
exports.registerValidation = joi_1.default.object({
    email: joi_1.default.string()
        .email()
        .required()
        .messages({
        'string.email': 'Email invalide',
        'any.required': 'Email requis'
    }),
    nom: joi_1.default.string()
        .min(2)
        .max(50)
        .required()
        .messages({
        'string.min': 'Le nom doit contenir au moins 2 caractères',
        'string.max': 'Le nom ne peut pas dépasser 50 caractères',
        'any.required': 'Nom requis'
    }),
    prenom: joi_1.default.string()
        .max(50)
        .optional()
        .messages({
        'string.max': 'Le prénom ne peut pas dépasser 50 caractères'
    }),
    password: joi_1.default.string()
        .min(6)
        .required()
        .messages({
        'string.min': 'Le mot de passe doit contenir au moins 6 caractères',
        'any.required': 'Mot de passe requis'
    }),
    profile: joi_1.default.object({
        salaire: joi_1.default.number()
            .min(0)
            .required()
            .messages({
            'number.min': 'Le salaire ne peut pas être négatif',
            'any.required': 'Salaire requis'
        }),
        devise: joi_1.default.string()
            .valid('EUR', 'USD', 'GBP', 'CHF', 'CAD', 'MAD')
            .default('EUR')
            .messages({
            'any.only': 'Devise non supportée'
        }),
        charges_fixes: joi_1.default.number()
            .min(0)
            .required()
            .messages({
            'number.min': 'Les charges fixes ne peuvent pas être négatives',
            'any.required': 'Charges fixes requises'
        }),
        pourcentage_epargne_max: joi_1.default.number()
            .min(1)
            .max(50)
            .default(20)
            .messages({
            'number.min': 'Le pourcentage minimum est de 1%',
            'number.max': 'Le pourcentage maximum est de 50%'
        })
    }).required()
});
exports.loginValidation = joi_1.default.object({
    email: joi_1.default.string()
        .email()
        .required()
        .messages({
        'string.email': 'Email invalide',
        'any.required': 'Email requis'
    }),
    password: joi_1.default.string()
        .required()
        .messages({
        'any.required': 'Mot de passe requis'
    })
});
exports.travelGoalValidation = joi_1.default.object({
    titre: joi_1.default.string()
        .min(3)
        .max(100)
        .required()
        .messages({
        'string.min': 'Le titre doit contenir au moins 3 caractères',
        'string.max': 'Le titre ne peut pas dépasser 100 caractères',
        'any.required': 'Titre requis'
    }),
    destination: joi_1.default.object({
        pays: joi_1.default.string()
            .required()
            .messages({
            'any.required': 'Pays requis'
        }),
        ville: joi_1.default.string().optional(),
        region: joi_1.default.string().optional(),
        type: joi_1.default.string()
            .valid('plage', 'montagne', 'ville', 'aventure', 'culturel', 'autre')
            .default('autre')
            .messages({
            'any.only': 'Type de destination invalide'
        })
    }).required(),
    budget: joi_1.default.object({
        target: joi_1.default.number()
            .min(50)
            .required()
            .messages({
            'number.min': 'Le budget minimum est de 50',
            'any.required': 'Budget cible requis'
        }),
        devise: joi_1.default.string()
            .valid('EUR', 'USD', 'GBP', 'CHF', 'CAD', 'MAD')
            .default('EUR'),
        repartition: joi_1.default.object({
            transport: joi_1.default.number().min(0).required(),
            hebergement: joi_1.default.number().min(0).required(),
            activites: joi_1.default.number().min(0).required(),
            nourriture: joi_1.default.number().min(0).required(),
            shopping: joi_1.default.number().min(0).default(0),
            autres: joi_1.default.number().min(0).default(0)
        }).required(),
        marge_securite: joi_1.default.number()
            .min(0)
            .max(50)
            .default(10)
    }).required(),
    periode: joi_1.default.object({
        debut: joi_1.default.date()
            .min('now')
            .required()
            .messages({
            'date.min': 'La date de début ne peut pas être dans le passé',
            'any.required': 'Date de début requise'
        }),
        fin: joi_1.default.date()
            .greater(joi_1.default.ref('debut'))
            .required()
            .messages({
            'date.greater': 'La date de fin doit être après la date de début',
            'any.required': 'Date de fin requise'
        }),
        flexible: joi_1.default.boolean().default(false)
    }).required(),
    plan_epargne: joi_1.default.object({
        duree_mois: joi_1.default.number()
            .min(1)
            .required()
            .messages({
            'number.min': 'La durée minimum est de 1 mois',
            'any.required': 'Durée en mois requise'
        })
    }).required()
});
exports.savingsUpdateValidation = joi_1.default.object({
    montant: joi_1.default.number()
        .min(0)
        .required()
        .messages({
        'number.min': 'Le montant ne peut pas être négatif',
        'any.required': 'Montant requis'
    }),
    date_versement: joi_1.default.date().optional(),
    methode_paiement: joi_1.default.string()
        .valid('virement', 'especes', 'carte', 'autre')
        .default('virement'),
    notes: joi_1.default.string()
        .max(300)
        .optional()
        .messages({
        'string.max': 'Les notes ne peuvent pas dépasser 300 caractères'
    })
});
exports.updateProfileValidation = joi_1.default.object({
    nom: joi_1.default.string()
        .min(2)
        .max(50)
        .optional(),
    prenom: joi_1.default.string()
        .max(50)
        .optional(),
    profile: joi_1.default.object({
        salaire: joi_1.default.number().min(0).optional(),
        charges_fixes: joi_1.default.number().min(0).optional(),
        pourcentage_epargne_max: joi_1.default.number().min(1).max(50).optional()
    }).optional(),
    preferences: joi_1.default.object({
        notifications: joi_1.default.boolean().optional(),
        langue: joi_1.default.string().valid('fr', 'en', 'es', 'ar').optional(),
        theme: joi_1.default.string().valid('light', 'dark').optional()
    }).optional()
});
const validateObjectId = (paramName = 'id') => {
    return (req, res, next) => {
        const id = req.params[paramName];
        if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
            next(new errorHandler_1.AppError('ID invalide', 400));
            return;
        }
        next();
    };
};
exports.validateObjectId = validateObjectId;
//# sourceMappingURL=validation.js.map