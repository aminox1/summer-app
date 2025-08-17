import mongoose, { Document, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';

// Interface pour le profil utilisateur
interface IUserProfile {
  salaire: number;
  devise: string;
  charges_fixes: number;
  pourcentage_epargne_max: number;
}

// Interface pour les préférences utilisateur
interface IUserPreferences {
  notifications: boolean;
  langue: string;
  theme: 'light' | 'dark';
}

// Interface pour le document utilisateur
export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  email: string;
  nom: string;
  prenom?: string;
  hashedPassword: string;
  profile: IUserProfile;
  preferences: IUserPreferences;
  isEmailVerified: boolean;
  lastLogin?: Date;
  created_at: Date;
  updated_at: Date;
  
  // Méthodes
  comparePassword(candidatePassword: string): Promise<boolean>;
  getPublicProfile(): Partial<IUser>;
}

// Schéma MongoDB
const UserSchema = new Schema<IUser>({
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

// Index pour optimiser les recherches
UserSchema.index({ email: 1 });
UserSchema.index({ created_at: -1 });

// Middleware pre-save pour hasher le password
UserSchema.pre<IUser>('save', async function(next) {
  // Ne hash que si le password a été modifié
  if (!this.isModified('hashedPassword')) {
    return next();
  }
  
  try {
    // Hash password avec bcrypt
    const salt = await bcrypt.genSalt(12);
    this.hashedPassword = await bcrypt.hash(this.hashedPassword, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Méthode pour comparer les mots de passe
UserSchema.methods.comparePassword = async function(candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.hashedPassword);
};

// Méthode pour retourner le profil public (sans mot de passe)
UserSchema.methods.getPublicProfile = function(): Partial<IUser> {
  const { hashedPassword, ...publicProfile } = this.toObject();
  return publicProfile;
};

// Middleware pour mettre à jour lastLogin
UserSchema.methods.updateLastLogin = function() {
  this.lastLogin = new Date();
  return this.save();
};

// Validation personnalisée pour vérifier que les charges fixes ne dépassent pas le salaire
UserSchema.pre<IUser>('save', function(next) {
  if (this.profile.charges_fixes >= this.profile.salaire) {
    return next(new Error('Les charges fixes ne peuvent pas être supérieures ou égales au salaire'));
  }
  next();
});

export default mongoose.model<IUser>('User', UserSchema);