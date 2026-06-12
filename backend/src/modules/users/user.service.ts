import bcrypt from "bcryptjs";
import type { Role } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { HttpError } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";

const ALL_MODULES = ["dashboard", "course", "player", "bank", "users", "analytics", "certificates"] as const;

function defaultModuleAccess(role: Role) {
  if (role === "admin") return [...ALL_MODULES];
  if (role === "instructor") return ["dashboard", "course", "player", "bank", "users", "analytics"];
  return ["dashboard", "course", "player", "certificates"];
}

function normalizeModuleAccess(value: Prisma.JsonValue | string[] | null | undefined, role: Role) {
  if (!Array.isArray(value)) return defaultModuleAccess(role);
  const allowed = new Set(ALL_MODULES);
  const modules = value.filter((item): item is string => typeof item === "string" && allowed.has(item as typeof ALL_MODULES[number]));
  return modules.length ? modules : defaultModuleAccess(role);
}

function toPublicUser(user: { id: string; name: string; email: string; role: Role; moduleAccess: Prisma.JsonValue | null; createdAt: Date }) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    moduleAccess: normalizeModuleAccess(user.moduleAccess, user.role),
    createdAt: user.createdAt
  };
}

export class UserService {
  async list(role?: Role) {
    const users = await prisma.user.findMany({
      where: {
        deletedAt: null,
        ...(role ? { role } : {})
      },
      orderBy: { name: "asc" }
    });
    return users.map(toPublicUser);
  }

  async create(input: { name: string; email: string; password?: string; role: Role; moduleAccess?: string[] }) {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing && !existing.deletedAt) throw new HttpError(409, "Email already registered");

    const password = input.password || "TrainingHub123!";
    const passwordHash = await bcrypt.hash(password, 12);
    const user = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            name: input.name,
            email: input.email,
            passwordHash,
            role: input.role,
            moduleAccess: normalizeModuleAccess(input.moduleAccess, input.role),
            deletedAt: null
          }
        })
      : await prisma.user.create({
          data: {
            name: input.name,
            email: input.email,
            passwordHash,
            role: input.role,
            moduleAccess: normalizeModuleAccess(input.moduleAccess, input.role)
          }
        });

    return { ...toPublicUser(user), temporaryPassword: password };
  }

  async update(id: string, input: { name?: string; email?: string; role?: Role; moduleAccess?: string[] }) {
    const existing = await prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new HttpError(404, "User not found");

    if (input.email && input.email !== existing.email) {
      const duplicate = await prisma.user.findUnique({ where: { email: input.email } });
      if (duplicate) throw new HttpError(409, "Email already registered");
    }

    const nextRole = input.role || existing.role;
    const user = await prisma.user.update({
      where: { id },
      data: {
        ...input,
        moduleAccess: input.moduleAccess ? normalizeModuleAccess(input.moduleAccess, nextRole) : undefined
      }
    });
    return toPublicUser(user);
  }
}
