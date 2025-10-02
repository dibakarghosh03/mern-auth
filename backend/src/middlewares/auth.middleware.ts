import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { redis } from "../config/redis";
import { AuthPayload } from "../types";
import { User } from "../models/user.model";
import { isSessionActive } from "../config/generateToken";
import { ACCESS_TOKEN_EXPIRATION, cookieOptions, CSRF_TOKEN_EXPIRATION, REFRESH_TOKEN_EXPIRATION } from "../config/cookieOptions";

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const token = req.cookies.accessToken;
    
        if (!token) {
            res.status(403).json({
                success: false,
                message: "Please log in",
            });
            return;
        }
    
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as AuthPayload;
    
        if (!decoded) {
            res.status(400).json({
                success: false,
                message: "token expired",
            });
            return;
        }

        const activeSession = await isSessionActive(decoded.id, decoded.sessionId);

        if (!activeSession) {
            res
              .clearCookie("accessToken", cookieOptions({ maxAge: ACCESS_TOKEN_EXPIRATION * 1000 }))
              .clearCookie("refreshToken", cookieOptions({ maxAge: REFRESH_TOKEN_EXPIRATION * 1000 }))
              .clearCookie("csrfToken", cookieOptions({ httpOnly: false, maxAge: CSRF_TOKEN_EXPIRATION * 1000 }));

            return res.status(401).json({
                success: false,
                message: "Session expired",
            });
        }

        const cachedUser = await redis?.get(`user:${decoded.id}`);

        if(cachedUser) {
            req.user = JSON.parse(cachedUser);
            req.sessionId = decoded.sessionId;
            return next();
        }

        const user = await User.findById(decoded.id).select("-password");

        if (!user) {
            res.status(404).json({
                success: false,
                message: "User not found",
            });
            return;
        }

        await redis?.set(`user:${decoded.id}`, JSON.stringify(user), "EX", 60 * 60);

        req.user = user;
        req.sessionId = decoded.sessionId;
        next();
    } catch (error: Error | any) {
        res.status(500).json({
            success: false,
            message: error.message,
        })
    }
};