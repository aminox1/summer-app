import mongoose, { Document } from 'mongoose';
interface IUserProfile {
    salaire: number;
    devise: string;
    charges_fixes: number;
    pourcentage_epargne_max: number;
}
interface IUserPreferences {
    notifications: boolean;
    langue: string;
    theme: 'light' | 'dark';
}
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
    comparePassword(candidatePassword: string): Promise<boolean>;
    getPublicProfile(): Partial<IUser>;
}
declare const _default: mongoose.Model<IUser, {}, {}, {}, mongoose.Document<unknown, {}, IUser, {}, {}> & IUser & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=User.d.ts.map