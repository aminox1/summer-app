import { Request, Response, NextFunction } from 'express';
import Joi from 'joi';
export declare const validate: (schema: Joi.ObjectSchema) => (req: Request, res: Response, next: NextFunction) => void;
export declare const registerValidation: Joi.ObjectSchema<any>;
export declare const loginValidation: Joi.ObjectSchema<any>;
export declare const travelGoalValidation: Joi.ObjectSchema<any>;
export declare const savingsUpdateValidation: Joi.ObjectSchema<any>;
export declare const updateProfileValidation: Joi.ObjectSchema<any>;
export declare const validateObjectId: (paramName?: string) => (req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=validation.d.ts.map