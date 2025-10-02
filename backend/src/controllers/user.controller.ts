import { Request, Response } from "express";
import { redis } from "../config/redis";

export const getProfile = async (req: Request, res: Response) => {
    try {
        const sessionId = req.sessionId;
        const sessionData = await redis?.get(`session:${sessionId}`) as string;

        let sessionInfo = null;

        if (sessionData){
            const parsedSession = JSON.parse(sessionData);
            sessionInfo = {
                sessionId,
                loginTime: parsedSession.createdAt,
                lastActivity: parsedSession.lastActivity
            }
        }
        res.status(200).json({
            success: true,
            user: req.user,
            sessionInfo
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};