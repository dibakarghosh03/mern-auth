import { Request, Response } from "express";
import { loginSchema, registerSchema } from "../config/validation";
import { redis } from "../config/redis";
import { User } from "../models/user.model";
import bcrypt from "bcrypt";
import crypto from "crypto";
import sendMail from "../config/sendMail";
import { getOtpHtml, getVerifyEmailHtml } from "../config/html";
import { generateAccessToken, generateToken, verifyRefreshToken, revokeRefreshToken } from "../config/generateToken";
import { ACCESS_TOKEN_EXPIRATION, cookieOptions, CSRF_TOKEN_EXPIRATION, REFRESH_TOKEN_EXPIRATION } from "../config/cookieOptions";
import { generateCSRFToken } from "../middlewares/csrf.middleware";

function generateNumericOTP(length = 6) {
  const digits = '0123456789';
  let otp = '';
  for (let i = 0; i < length; i++) {
    // Securely generate a random index between 0-9
    const randomIndex = crypto.randomInt(0, digits.length);
    otp += digits[randomIndex];
  }
  return otp;
}

export const register = async (req: Request, res: Response) => {
    try {
        const data = registerSchema.safeParse(req.body);

        if(!data.success) {
            res.status(400).json({
                success: false,
                message: data.error.issues[0].message
            });
            return;
        }

        const {name, email, password} = data.data;

        const rateLimitKey = `register-rate-limit:${req.ip}:${email}`;

        if(await redis?.get(rateLimitKey)) {
            res.status(429).json({
                success: false,
                message: "Too many requests, please try again later",
            });
            return;
        }

        const existingUser = await User.findOne({email});

        if(existingUser) {
            res.status(400).json({
                success: false,
                message: "User already exists"
            });
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const verifyToken = crypto.randomBytes(32).toString("hex");

        const verifyKey = `verify:${verifyToken}`;

        const dataToStore = JSON.stringify({
            name,
            email,
            password: hashedPassword,
        });

        await redis?.set(verifyKey, dataToStore, "EX", 5 * 60);

        const subject = " Verify your email for account creation";
        const html = getVerifyEmailHtml({email, token: verifyToken});

        const emailSent = await sendMail({email, subject, html});

        if(!emailSent) {
            res.status(500).json({
                success: false,
                message: "Unable to send verification email"
            });
            return;
        }

        await redis?.set(rateLimitKey, "1", "EX", 60);

        res.json({
            success: true,
            message: "A verification link has been sent to your email",
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Something went wrong"
        })
    }
};

export const verifyUser = async (req: Request, res: Response) => {

    try {
        const { token } = req.params;  
    
        if(!token) {
            res.status(400).json({
                success: false,
                message: "Invalid token"
            });
            return;
        }
    
        const verifyKey = `verify:${token}`;
    
        const data = await redis?.get(verifyKey);
    
        if(!data) {
            res.status(400).json({
                success: false,
                message: "Verification link expired"
            });
            return;
        }
    
        await redis?.del(verifyKey);
    
        const userData = JSON.parse(data);

        const newUser = await User.create({
            name: userData.name,
            email: userData.email,
            password: userData.password,
        });

        res.status(201).json({
            success: true,
            message: "Account created successfully",
            user: {
                _id: newUser._id,
                name: newUser.name,
                email: newUser.email
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Something went wrong"
        })
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const data = loginSchema.safeParse(req.body);

        if (!data.success) {
            res.status(400).json({
                success: false,
                message: data.error.issues[0].message
            });
            return;
        }

        const { email, password } = data.data;

        const rateLimitKey = `login-rate-limit:${req.ip}:${email}`;

        if (await redis?.get(rateLimitKey)) {
            res.status(429).json({
                success: false,
                message: "Too many requests, please try again later",
            });
            return;
        }

        const user = await User.findOne({ email });

        if (!user) {
            res.status(401).json({
                success: false,
                message: "Invalid credentials"
            });
            return;
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            res.status(401).json({
                success: false,
                message: "Invalid credentials"
            });
            return;
        }

        const otp = generateNumericOTP(6);

        const otpKey = `otp:${email}`;

        await redis?.set(otpKey, otp, "EX", 5 * 60);

        const subject = "Verify your email for account creation";
        const html = getOtpHtml({email, otp});

        await sendMail({email, subject, html});

        await redis?.set(rateLimitKey, "1", "EX", 60);

        res.json({
            success: true,
            message: "OTP has been sent to your email",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Something went wrong"
        });
    }
};

export const verifyOtp = async (req: Request, res: Response) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            res.status(400).json({
                success: false,
                message: "Please provide email and otp"
            });
            return;
        }

        const otpKey = `otp:${email}`;

        const storedOtp = await redis?.get(otpKey);

        if (storedOtp !== otp) {
            res.status(400).json({
                success: false,
                message: "Invalid OTP"
            });
            return;
        }

        await redis?.del(otpKey);

        const user = await User.findOne({ email });

        if (!user) {
            res.status(404).json({
                success: false,
                message: "User not found"
            });
            return;
        }

        const tokenData = await generateToken(user._id as string, res);

        res.status(200).json({
            success: true,
            message: `Welcome ${user.name}`,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email
            },
            sessionInfo: {
                sessionId: tokenData.sessionId,
                loginTime: new Date().toISOString(),
                csrfToken: tokenData.csrfToken
            }
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Something went wrong"
        });
    }
};

export const renewAccessToken = async (req: Request, res: Response) => {
    try {
        const refreshToken = req.cookies.refreshToken;

        if (!refreshToken) {
            res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
            return;
        }

        const decoded = await verifyRefreshToken(refreshToken);

        if(!decoded) {
            return res.status(401)
              .clearCookie("accessToken", cookieOptions({ maxAge: ACCESS_TOKEN_EXPIRATION * 1000 }))
              .clearCookie("refreshToken", cookieOptions({ maxAge: REFRESH_TOKEN_EXPIRATION * 1000 }))
              .clearCookie("csrfToken", cookieOptions({ maxAge: CSRF_TOKEN_EXPIRATION * 1000 }))
              .json({
                  success: false,
                  message: "Unauthorized"
              });
        }

        generateAccessToken(decoded.id, decoded.sessionId, res);

        res.status(200).json({
            success: true,
            message: "Access token has been renewed"
        })
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Something went wrong"
        });
    }
};

export const logout = async (req: Request, res: Response) => {
    try {
        const userId = req.user?._id as string;

        if (!userId) {
            res.status(401)
              .clearCookie("refreshToken", cookieOptions({ maxAge: REFRESH_TOKEN_EXPIRATION * 1000 }))
              .clearCookie("accessToken", cookieOptions({ maxAge: ACCESS_TOKEN_EXPIRATION * 1000 }))
              .clearCookie("csrfToken", cookieOptions({ httpOnly: false, maxAge: CSRF_TOKEN_EXPIRATION * 1000 }))
              .json({
                  success: false,
                  message: "Unauthorized"
              });
            
            return;
        }

        await revokeRefreshToken(userId);
        res
          .clearCookie("refreshToken", cookieOptions({ maxAge: REFRESH_TOKEN_EXPIRATION * 1000 }))
          .clearCookie("accessToken", cookieOptions({ maxAge: ACCESS_TOKEN_EXPIRATION * 1000 }))
          .clearCookie("csrfToken", cookieOptions({ maxAge: CSRF_TOKEN_EXPIRATION * 1000 }));

        await redis?.del(`user:${userId}`);

        res.status(200).json({
            success: true,
            message: "Logout successful"
        })
    } catch (error) {
        
    }
};

export const refreshCSRF = async (req: Request, res: Response) => {
    try {
        const userId = req.user?._id as string;

        const newCSRFToken = await generateCSRFToken(userId, res);

        res.status(200).json({
            success: true,
            message: "CSRF token refreshed successfully",
            csrfToken: newCSRFToken
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Something went wrong"
        })
    }  
};