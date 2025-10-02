import { Router } from 'express';
import { 
    login, 
    logout, 
    refreshCSRF, 
    register, 
    renewAccessToken, 
    verifyOtp, 
    verifyUser,
} from '../controllers/auth.controller';
import { authMiddleware } from '../middlewares/auth.middleware';
import { verifyCSRFToken } from '../middlewares/csrf.middleware';

const authRouter = Router();

authRouter.post("/register", register);
authRouter.post("/verify/:token", verifyUser);
authRouter.post("/login", login);
authRouter.post("/verify-otp", verifyOtp);
authRouter.post("/renew-token", renewAccessToken);
authRouter.post("/logout", authMiddleware, verifyCSRFToken, logout);
authRouter.post("/refresh-csrf",authMiddleware, refreshCSRF);

export default authRouter;