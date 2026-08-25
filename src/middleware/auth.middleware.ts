/** Route guards authenticate JWTs and optionally enforce administrator access. */
import { NextFunction, Response } from "express";
import AuthService from "../models/Auth.service";
import AppError, { HttpCode, Message } from "../libs/Errors";
import { ExtendedRequest } from "../libs/types/common";
import { MemberType } from "../libs/enums/member.enum";

const authService = new AuthService();

/**
 * SPA requests send the current local-session token in Authorization. Prefer it
 * over a possibly older browser cookie so switching accounts cannot attribute
 * an order to the previous member. Cookie-only clients remain supported.
 */
const requestToken = (req: ExtendedRequest) => {
  const headerToken = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.slice(7)
    : undefined;
  return headerToken || req.cookies?.accessToken;
};

/** Public product reads may identify a member without requiring authentication. */
export function optionalAuth(
  req: ExtendedRequest,
  _res: Response,
  next: NextFunction,
): void {
  const token = requestToken(req);
  if (token) {
    try { req.member = authService.checkAuth(token); } catch { /* Guests still receive public data. */ }
  }
  next();
}

export function verifyAuth(
  req: ExtendedRequest,
  _res: Response,
  next: NextFunction,
): void {
  try {
    const token = requestToken(req);
    if (!token)
      throw new AppError(
        HttpCode.UNAUTHORIZED,
        Message.AUTHENTICATION_REQUIRED,
      );
    req.member = authService.checkAuth(token);
    next();
  } catch {
    next(new AppError(HttpCode.UNAUTHORIZED, Message.INVALID_OR_EXPIRED_TOKEN));
  }
}

export function requireAdmin(
  req: ExtendedRequest,
  _res: Response,
  next: NextFunction,
): void {
  if (req.member?.memberType !== MemberType.ADMIN)
    return next(
      new AppError(HttpCode.FORBIDDEN, Message.ADMIN_ACCESS_REQUIRED),
    );
  next();
}
