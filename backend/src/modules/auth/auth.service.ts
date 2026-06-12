import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Role, User } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { env } from "../../config/env.js";
import { HttpError } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";

const ALL_MODULES = ["dashboard", "course", "player", "bank", "users", "analytics", "certificates"] as const;

type PublicUser = Pick<User, "id" | "name" | "email" | "role"> & { moduleAccess: string[] };

function defaultModuleAccess(role: Role) {
  if (role === "admin") return [...ALL_MODULES];
  if (role === "instructor") return ["dashboard", "course", "player", "bank", "users", "analytics"];
  return ["dashboard", "course", "player", "certificates"];
}

function normalizeModuleAccess(value: Prisma.JsonValue | null | undefined, role: Role) {
  if (!Array.isArray(value)) return defaultModuleAccess(role);
  const allowed = new Set(ALL_MODULES);
  const modules = value.filter((item): item is string => typeof item === "string" && allowed.has(item as typeof ALL_MODULES[number]));
  return modules.length ? modules : defaultModuleAccess(role);
}

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    moduleAccess: normalizeModuleAccess(user.moduleAccess, user.role)
  };
}

export class AuthService {
  async register(input: { name: string; email: string; password: string; role: Role }) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw new HttpError(409, "Email already registered");

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        role: input.role,
        moduleAccess: defaultModuleAccess(input.role)
      }
    });

    return this.issueSession(user);
  }

  async login(input: { email: string; password: string }) {
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    if (!user) throw new HttpError(401, "Invalid credentials");

    const isValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isValid) throw new HttpError(401, "Invalid credentials");

    return this.issueSession(user);
  }

  issueSession(user: User) {
    const publicUser = toPublicUser(user);
    const accessToken = jwt.sign(publicUser, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"]
    });
    return { user: publicUser, accessToken };
  }
}
