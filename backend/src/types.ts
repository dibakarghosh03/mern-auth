import jwt from "jsonwebtoken";
import { IUser } from "./models/user.model";

export interface AuthPayload extends jwt.JwtPayload {
    id: string;
}

declare global {
    namespace Express {
        interface Request {
            user?: IUser; // or use `any` if you don't have a type yet
            sessionId?: string
        }
    }
}
