import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { redis } from '../config/redis';
import { cookieOptions, CSRF_TOKEN_EXPIRATION } from '../config/cookieOptions';

export const generateCSRFToken = async (userId: string, res: Response) => {
    const csrfToken = crypto.randomBytes(32).toString('hex');

    const csrfKey = `csrf:${userId}`;

    await redis?.set(csrfKey, csrfToken, 'EX', CSRF_TOKEN_EXPIRATION); // 1 hour in seconds

    res.cookie('csrfToken', csrfToken, cookieOptions({ httpOnly: false, maxAge: CSRF_TOKEN_EXPIRATION * 1000 }));

    return csrfToken;
};

export const verifyCSRFToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if(req.method === 'GET') return next();

        const userId = req.user?._id as string;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const clientToken = req.headers['x-csrf-token'] || req.headers['x-xsrf-token'] || req.headers['csrf-token'];

        if(!clientToken) {
            return res.status(403).json({
                success: false,
                message: "CSRF Token missing",
                code: "CSRF_TOKEN_MISSING"
            });
        }

        const csrfKey = `csrf:${userId}`;

        const storedToken = await redis?.get(csrfKey);

        if(!storedToken) {
            return res.status(403).json({
                success: false,
                message: "CSRF Token expired",
                code: "CSRF_TOKEN_EXPIRED"
            });
        }

        if (storedToken !== clientToken) {
            return res.status(403).json({
                success: false,
                message: "CSRF Token mismatch",
                code: "CSRF_TOKEN_MISMATCH"
            });
        }

        next();
    } catch (error) {
        console.log("CSRF Verification error: ", error);
        return res.status(500).json({
            success: false,
            message: "CSRF Verification failed",
            code: "CSRF_VERIFICATION_ERROR"
        })
    }
};

export const revokeCSRFToken = async (userId: string) => {
    const csrfKey = `csrf:${userId}`;

    await redis?.del(csrfKey);
};

export const refreshCSRFToken = async (userId: string, res: Response) => {
    await revokeCSRFToken(userId);
    return await generateCSRFToken(userId, res);
};