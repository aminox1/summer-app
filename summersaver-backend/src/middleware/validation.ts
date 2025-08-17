import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
import { AppError } from './errorHandler';

// Wrapper pour la validation Joi
export const validate = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const { error } = schema.validate(req.body, {
      abortEarly: false, // Retourner toutes les erreurs
      allowUnknown: false, // Ne pas autoriser les champs non définis
      stripUnknown: true // Supprimer les champs non définis
    });

    if (error) {
      const errorMessage = error.details
        .map(detail => detail.message)
        .join(', ');
      
      next(new AppError(errorMessage, 400));
      return;
    }

    next();
  };
};

// Schémas de validation

// Validation pour l'inscription
export const registerValidation = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Email invalide',
      'any.required': 'Email requis'
    }),
  
  nom: Joi.string()
    .min(2)
    .max(50)
    .required()
    .messages({
      'string.min': 'Le nom doit contenir au moins 2 caractères',
      'string.max': 'Le nom ne peut pas dépasser 50 caractères',
      'any.required': 'Nom requis'
    }),
  
  prenom: Joi.string()
    .max(50)
    .optional()
    .messages({
      'string.max': 'Le prénom ne peut pas dépasser 50 caractères'
    }),
  
  password: Joi.string()
    .min(6)
    .required()
    .messages({
      'string.min': 'Le mot de passe doit contenir au moins 6 caractères',
      'any.required': 'Mot de passe requis'
    }),
  
  profile: Joi.object({
    salaire: Joi.number()
      .min(0)
      .required()
      .messages({
        'number.min': 'Le salaire ne peut pas être négatif',
        'any.required': 'Salaire requis'
      }),
    
    devise: Joi.string()
      .valid('EUR', 'USD', 'GBP', 'CHF', 'CAD', 'MAD')
      .default('EUR')
      .messages({
        'any.only': 'Devise non supportée'
      }),
    
    charges_fixes: Joi.number()
      .min(0)
      .required()
      .messages({
        'number.min': 'Les charges fixes ne peuvent pas être négatives',
        'any.required': 'Charges fixes requises'
      }),
    
    pourcentage_epargne_max: Joi.number()
      .min(1)
      .max(50)
      .default(20)
      .messages({
        'number.min': 'Le pourcentage minimum est de 1%',
        'number.max': 'Le pourcentage maximum est de 50%'
      })
  }).required()
});

// Validation pour la connexion
export const loginValidation = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({
      'string.email': 'Email invalide',
      'any.required': 'Email requis'
    }),
  
  password: Joi.string()
    .required()
    .messages({
      'any.required': 'Mot de passe requis'
    })
});

// Validation pour la création d'un objectif voyage
export const travelGoalValidation = Joi.object({
  titre: Joi.string()
    .min(3)
    .max(100)
    .required()
    .messages({
      'string.min': 'Le titre doit contenir au moins 3 caractères',
      'string.max': 'Le titre ne peut pas dépasser 100 caractères',
      'any.required': 'Titre requis'
    }),
  
  destination: Joi.object({
    pays: Joi.string()
      .required()
      .messages({
        'any.required': 'Pays requis'
      }),
    
    ville: Joi.string().optional(),
    region: Joi.string().optional(),
    
    type: Joi.string()
      .valid('plage', 'montagne', 'ville', 'aventure', 'culturel', 'autre')
      .default('autre')
      .messages({
        'any.only': 'Type de destination invalide'
      })
  }).required(),
  
  budget: Joi.object({
    target: Joi.number()
      .min(50)
      .required()
      .messages({
        'number.min': 'Le budget minimum est de 50',
        'any.required': 'Budget cible requis'
      }),
    
    devise: Joi.string()
      .valid('EUR', 'USD', 'GBP', 'CHF', 'CAD', 'MAD')
      .default('EUR'),
    
    repartition: Joi.object({
      transport: Joi.number().min(0).required(),
      hebergement: Joi.number().min(0).required(),
      activites: Joi.number().min(0).required(),
      nourriture: Joi.number().min(0).required(),
      shopping: Joi.number().min(0).default(0),
      autres: Joi.number().min(0).default(0)
    }).required(),
    
    marge_securite: Joi.number()
      .min(0)
      .max(50)
      .default(10)
  }).required(),
  
  periode: Joi.object({
  debut: Joi.date()
    .min('2025-01-01')  // Changé: plus restrictif mais réaliste
    .required()
    .messages({
      'date.min': 'La date de début doit être en 2025 ou plus tard',
      'any.required': 'Date de début requise'
    }),
  
  fin: Joi.date()
    .greater(Joi.ref('debut'))
    .required()
    .messages({
      'date.greater': 'La date de fin doit être après la date de début',
      'any.required': 'Date de fin requise'
    }),
  
  flexible: Joi.boolean().default(false)
}).required(),
  
  plan_epargne: Joi.object({
    duree_mois: Joi.number()
      .min(1)
      .required()
      .messages({
        'number.min': 'La durée minimum est de 1 mois',
        'any.required': 'Durée en mois requise'
      })
  }).required()
});

// Validation pour la mise à jour d'épargne
export const savingsUpdateValidation = Joi.object({
  montant: Joi.number()
    .min(0)
    .required()
    .messages({
      'number.min': 'Le montant ne peut pas être négatif',
      'any.required': 'Montant requis'
    }),
  
  date_versement: Joi.date().optional(),
  
  methode_paiement: Joi.string()
    .valid('virement', 'especes', 'carte', 'autre')
    .default('virement'),
  
  notes: Joi.string()
    .max(300)
    .optional()
    .messages({
      'string.max': 'Les notes ne peuvent pas dépasser 300 caractères'
    })
});

// Validation pour la mise à jour du profil utilisateur
export const updateProfileValidation = Joi.object({
  nom: Joi.string()
    .min(2)
    .max(50)
    .optional(),
  
  prenom: Joi.string()
    .max(50)
    .optional(),
  
  profile: Joi.object({
    salaire: Joi.number().min(0).optional(),
    charges_fixes: Joi.number().min(0).optional(),
    pourcentage_epargne_max: Joi.number().min(1).max(50).optional()
  }).optional(),
  
  preferences: Joi.object({
    notifications: Joi.boolean().optional(),
    langue: Joi.string().valid('fr', 'en', 'es', 'ar').optional(),
    theme: Joi.string().valid('light', 'dark').optional()
  }).optional()
});

// Validation des paramètres d'URL
export const validateObjectId = (paramName: string = 'id') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const id = req.params[paramName];
    
    if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
      next(new AppError('ID invalide', 400));
      return;
    }
    
    next();
  };
};