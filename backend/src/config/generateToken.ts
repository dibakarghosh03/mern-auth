import jwt from "jsonwebtoken";
import { redis } from "./redis";
import { Response } from "express";
import { ACCESS_TOKEN_EXPIRATION, cookieOptions, REFRESH_TOKEN_EXPIRATION } from "./cookieOptions";
import { AuthPayload } from "../types";
import { generateCSRFToken, revokeCSRFToken } from "../middlewares/csrf.middleware";
import crypto from "crypto";

export const generateToken = async (id: string, res: Response) => {
    const sessionId = crypto.randomBytes(16).toString('hex');

    const accessToken = jwt.sign({ id, sessionId }, process.env.JWT_SECRET as string, {
        expiresIn: "2m",
    });

    const refreshToken = jwt.sign({ id, sessionId }, process.env.JWT_SECRET as string, {
        expiresIn: "7d",
    });

    const refreshTokenKey = `refresh_token:${id}`;
    const activeSessionKey = `active_session:${id}`;
    const sessionDataKey = `session:${sessionId}`;

    const existingSession = await redis?.get(activeSessionKey);
    if(existingSession) {
        await redis?.del(`session:${existingSession}`);
        await redis?.del(refreshToken);
    }

    const sessionData = {
        userId: id,
        sessionId,
        createdAt: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
    };

    await redis?.set(refreshTokenKey, refreshToken, "EX", REFRESH_TOKEN_EXPIRATION); // 7 days in seconds
    await redis?.set(sessionDataKey, JSON.stringify(sessionData), "EX", REFRESH_TOKEN_EXPIRATION);
    await redis?.set(activeSessionKey, sessionId, "EX", REFRESH_TOKEN_EXPIRATION);

    res.cookie("accessToken", accessToken, cookieOptions({ maxAge: ACCESS_TOKEN_EXPIRATION * 1000 }));

    res.cookie("refreshToken", refreshToken, cookieOptions({ maxAge: REFRESH_TOKEN_EXPIRATION * 1000 }));

    const csrfToken = await generateCSRFToken(id, res);

    return { accessToken, refreshToken, csrfToken, sessionId };
};

export const verifyRefreshToken = async (refreshToken: string) => {
    try {
        const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET as string) as AuthPayload;

        const storedToken = await redis?.get(`refresh_token:${decoded.id}`);

        if (storedToken !== refreshToken) return null;

        const activeSessionId = await redis?.get(`active_session:${decoded.id}`) as string;

        if (activeSessionId !== decoded.sessionId) return null;

        const sessionData = await redis?.get(`session:${activeSessionId}`) as string;

        if (!sessionData) return null;

        const parsedSessionData = JSON.parse(sessionData);
        parsedSessionData.lastActivity = new Date().toISOString();

        await redis?.set(`session:${activeSessionId}`, JSON.stringify(parsedSessionData), "EX", REFRESH_TOKEN_EXPIRATION);

        return decoded;
    } catch (error) {
        return null;
    }
};

export const generateAccessToken = (id: string, sessionId: string, res: Response) => {
    try {
        const accessToken = jwt.sign({ id, sessionId }, process.env.JWT_SECRET as string, {
            expiresIn: "2m",
        });
        
        res.cookie("accessToken", accessToken, cookieOptions({ maxAge: ACCESS_TOKEN_EXPIRATION * 1000 }));
    } catch (error) {
        console.error("Error generating access token:", error);
    }
};

export const revokeRefreshToken = async (userId: string) => {
    try {
        const activeSessionId = await redis?.get(`active_session:${userId}`) as string;
        if(activeSessionId) await redis?.del(`session:${activeSessionId}`);

        await redis?.del(`active_session:${userId}`);
        await redis?.del(`refresh_token:${userId}`);

        await revokeCSRFToken(userId);
    } catch (error) {
        console.log("Error revoking refresh token: ", error);
    }
};

export const isSessionActive = async (userId: string, sessionId: string) => {
    const activeSessionId = await redis?.get(`active_session:${userId}`) as string;

    return activeSessionId === sessionId;
};