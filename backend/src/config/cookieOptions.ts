import { CookieOptions } from "express";

export const ACCESS_TOKEN_EXPIRATION = 2 * 60;
export const REFRESH_TOKEN_EXPIRATION = 7 * 24 * 60 * 60;
export const CSRF_TOKEN_EXPIRATION = 60 * 60;

export function cookieOptions({
    maxAge,
    httpOnly = true,
    secure = true,
    sameSite = "none",
}: {
    maxAge: CookieOptions["maxAge"];
    httpOnly?: CookieOptions["httpOnly"];
    secure?: CookieOptions["secure"];
    sameSite?: CookieOptions["sameSite"];
}) : CookieOptions {
    return {
        httpOnly: httpOnly,
        secure: secure,
        sameSite: sameSite,
        maxAge: maxAge,
    };
}