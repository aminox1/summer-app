import mongoose, { Document, Types } from 'mongoose';
interface IEpargneMensuelle {
    prevu: number;
    realise: number;
    date_versement?: Date;
    methode_paiement?: 'virement' | 'especes' | 'carte' | 'autre';
}
export interface ISavingsTracking extends Document {
    user_id: Types.ObjectId;
    goal_id: Types.ObjectId;
    annee: number;
    mois: number;
    periode_label: string;
    epargne: IEpargneMensuelle;
    ecart: number;
    ecart_cumule: number;
    total_cumule: number;
    pourcentage_objectif: number;
    statut: 'en_attente' | 'complete' | 'partiel' | 'manque';
    notes?: string;
    rappel_envoye?: Date;
    created_at: Date;
    updated_at: Date;
    calculerEcart(): number;
    updateStatut(): void;
    isRetard(): boolean;
}
declare const _default: mongoose.Model<ISavingsTracking, {}, {}, {}, mongoose.Document<unknown, {}, ISavingsTracking, {}, {}> & ISavingsTracking & Required<{
    _id: unknown;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=SavingsTracking.d.ts.map