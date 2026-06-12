import jwt from "jsonwebtoken";
import type { NextFunction, Request, Response } from "express";
import type { Role } from "@prisma/client";
import { env } from "../../config/env.js";
import { HttpError } from "../../lib/http.js";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  moduleAccess?: string[];
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function requireAuth(request: Request, _response: Response, next: NextFunction) {
  const header = request.header("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return next(new HttpError(401, "Missing bearer token"));

  try {
    request.user = jwt.verify(token, env.JWT_SECRET) as AuthUser;
    return next();
  } catch {
    return next(new HttpError(401, "Invalid or expired token"));
  }
}

export function requireRole(...roles: Role[]) {
  return (request: Request, _response: Response, next: NextFunction) => {
    if (!request.user) return next(new HttpError(401, "Authentication required"));
    if (!roles.includes(request.user.role)) return next(new HttpError(403, "Insufficient permissions"));
    return next();
  };
}

export function requireModuleAccess(moduleId: string) {
  return (request: Request, _response: Response, next: NextFunction) => {
    if (!request.user) return next(new HttpError(401, "Authentication required"));
    if (request.user.role === "admin") return next();
    if (!Array.isArray(request.user.moduleAccess) || !request.user.moduleAccess.includes(moduleId)) {
      return next(new HttpError(403, "Module access denied"));
    }
    return next();
  };
}
