import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { getProfile } from "../controllers/user.controller";

const userRouter = Router();

userRouter.get("/me", authMiddleware, getProfile);

export default userRouter;