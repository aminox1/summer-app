import mongoose, { Document, Types } from 'mongoose';
interface IDestination {
    pays: string;
    ville?: string;
    region?: string;
    type: 'plage' | 'montagne' | 'ville' | 'aventure' | 'culturel' | 'autre';
}
interface IBudgetRepartition {
    transport: number;
    hebergement: number;
    activites: number;
    nourriture: number;
    shopping?: number;
    autres?: number;
}
interface IBudget {
    target: number;
    devise: string;
    repartition: IBudgetRepartition;
    marge_securite?: number;
}
interface IPeriode {
    debut: Date;
    fin: Date;
    flexible: boolean;
}
interface IPlanEpargne {
    montant_mensuel: number;
    duree_mois: number;
    date_debut: Date;
    date_fin_prevue: Date;
}
export interface ITravelGoal extends Document {
    user_id: Types.ObjectId;
    titre: string;
    destination: IDestination;
    budget: IBudget;
    periode: IPeriode;
    plan_epargne: IPlanEpargne;
    status: 'draft' | 'active' | 'completed' | 'cancelled' | 'paused';
    progression: {
        total_epargne: number;
        pourcentage: number;
        derniere_mise_a_jour: Date;
    };
    notes?: string;
    created_at: Date;
    updated_at: Date;
    calculerEpargneMensuelle(): number;
    updateProgression(nouveauMontant: number): Promise<ITravelGoal>;
    isObjectifAtteint(): boolean;
}
declare const _default: mongoose.Model<ITravelGoal, {}, {}, {}, mongoose.Document<unknown, {}, ITravelGoal, {}, {}> & ITravelGoal & Required<{
    _id: unknown;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=TravelGoal.d.ts.map